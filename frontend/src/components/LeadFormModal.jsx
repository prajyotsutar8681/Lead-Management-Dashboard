import { useState } from 'react';
import axios from 'axios';
import { Loader2, X } from 'lucide-react';
import { toDateInputValue } from '../utils/dateUtils';
import {
  PROJECT_TYPE_OPTIONS,
  buildDefaultTasks,
  getTaskProgress,
} from '../utils/websiteTasks';
import { API_BASE_URL as API_ROOT } from '../config/api';

const API_BASE_URL = `${API_ROOT}/api/leads`;
const SOURCE_OPTIONS = ['Website', 'LinkedIn', 'Referral', 'Cold Call', 'Other'];
const STATUS_OPTIONS = ['New', 'Contacted', 'Qualified', 'Converted', 'Lost'];
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function buildInitialForm(lead) {
  if (!lead) {
    return {
      fullName: '',
      company: '',
      email: '',
      phone: '',
      source: 'Website',
      status: 'New',
      projectType: 'Website',
      notes: '',
      nextFollowUp: '',
      tasks: [],
    };
  }

  return {
    fullName: lead.fullName || '',
    company: lead.company || '',
    email: lead.email || '',
    phone: lead.phone || '',
    source: lead.source || 'Website',
    status: lead.status || 'New',
    projectType: lead.projectType || 'Website',
    notes: lead.notes || '',
    nextFollowUp: toDateInputValue(lead.nextFollowUp),
    tasks: Array.isArray(lead.tasks) ? lead.tasks.map((t) => ({ ...t })) : [],
  };
}

function LeadFormModal({
  lead,
  masterTemplates = [],
  onClose,
  onLeadSaved,
}) {
  const isEditing = Boolean(lead?._id);
  const [formData, setFormData] = useState(() => buildInitialForm(lead));
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const projectTypeOptions = Array.from(
    new Set([
      ...masterTemplates.map((t) => t.projectType),
      ...PROJECT_TYPE_OPTIONS,
    ])
  );

  const getTemplateTasks = (pType) => {
    if (!pType || pType === 'None') return [];
    const matched = masterTemplates.find((t) => t.projectType === pType);
    if (matched && Array.isArray(matched.stages) && matched.stages.length > 0) {
      return matched.stages.map((s) => ({ title: s.title, completed: false }));
    }
    return buildDefaultTasks(pType);
  };

  const handleChange = (field, value) => {
    setFormData((prev) => {
      const next = { ...prev, [field]: value };

      if (field === 'projectType') {
        if (value === 'None') {
          next.tasks = [];
        } else if (next.status === 'Converted') {
          next.tasks = getTemplateTasks(value);
        }
      } else if (
        next.status === 'Converted' &&
        next.projectType !== 'None' &&
        (!Array.isArray(next.tasks) || next.tasks.length === 0)
      ) {
        next.tasks = getTemplateTasks(next.projectType);
      }

      return next;
    });
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleToggleTask = (index) => {
    setFormData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((task, idx) =>
        idx === index ? { ...task, completed: !task.completed } : task
      ),
    }));
  };

  const validate = () => {
    const nextErrors = {};
    if (!formData.fullName.trim()) {
      nextErrors.fullName = 'Full Name is required.';
    }
    if (!formData.email.trim()) {
      nextErrors.email = 'Email is required.';
    } else if (!EMAIL_REGEX.test(formData.email.trim())) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    setSubmitError(null);

    let formattedFollowUp = null;
    if (formData.nextFollowUp) {
      const [year, month, day] = formData.nextFollowUp.split('-').map(Number);
      formattedFollowUp = new Date(year, month - 1, day, 12, 0, 0).toISOString();
    }

    const payload = {
      fullName: formData.fullName.trim(),
      company: formData.company.trim(),
      email: formData.email.trim(),
      phone: formData.phone.trim(),
      source: formData.source,
      status: formData.status,
      projectType: formData.projectType,
      notes: formData.notes,
      nextFollowUp: formattedFollowUp,
      tasks: formData.tasks,
    };

    try {
      const response = isEditing
        ? await axios.put(`${API_BASE_URL}/${lead._id}`, payload)
        : await axios.post(API_BASE_URL, payload);

      if (onLeadSaved && response.data) {
        onLeadSaved(response.data, isEditing);
      }
      onClose();
    } catch (err) {
      setSubmitError(
        err.response?.data?.message || 'Failed to save lead. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lead-modal-title"
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <h3
            id="lead-modal-title"
            className="text-lg font-semibold text-slate-900"
          >
            {isEditing ? 'Edit Lead' : 'Add New Lead'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close modal"
            className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
          {submitError && (
            <div
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700"
            >
              {submitError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="lead-fullName"
                className="mb-1 block text-xs font-semibold text-slate-700"
              >
                Full Name <span className="text-rose-500">*</span>
              </label>
              <input
                id="lead-fullName"
                type="text"
                value={formData.fullName}
                onChange={(e) => handleChange('fullName', e.target.value)}
                placeholder="Jane Doe"
                className={`w-full rounded-lg border px-3 py-2 text-sm text-slate-900 transition focus:ring-2 focus:outline-none ${
                  errors.fullName
                    ? 'border-rose-400 bg-rose-50/40 focus:ring-rose-500/20'
                    : 'border-slate-200 bg-white focus:border-indigo-500 focus:ring-indigo-500/20'
                }`}
              />
              {errors.fullName && (
                <p className="mt-1 text-xs font-medium text-rose-600">
                  {errors.fullName}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="lead-company"
                className="mb-1 block text-xs font-semibold text-slate-700"
              >
                Company
              </label>
              <input
                id="lead-company"
                type="text"
                value={formData.company}
                onChange={(e) => handleChange('company', e.target.value)}
                placeholder="Acme Corp"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="lead-email"
                className="mb-1 block text-xs font-semibold text-slate-700"
              >
                Email <span className="text-rose-500">*</span>
              </label>
              <input
                id="lead-email"
                type="email"
                value={formData.email}
                onChange={(e) => handleChange('email', e.target.value)}
                placeholder="jane@acme.com"
                className={`w-full rounded-lg border px-3 py-2 text-sm text-slate-900 transition focus:ring-2 focus:outline-none ${
                  errors.email
                    ? 'border-rose-400 bg-rose-50/40 focus:ring-rose-500/20'
                    : 'border-slate-200 bg-white focus:border-indigo-500 focus:ring-indigo-500/20'
                }`}
              />
              {errors.email && (
                <p className="mt-1 text-xs font-medium text-rose-600">
                  {errors.email}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="lead-phone"
                className="mb-1 block text-xs font-semibold text-slate-700"
              >
                Phone
              </label>
              <input
                id="lead-phone"
                type="text"
                value={formData.phone}
                onChange={(e) => handleChange('phone', e.target.value)}
                placeholder="+1 555 0199"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="lead-source"
                className="mb-1 block text-xs font-semibold text-slate-700"
              >
                Lead Source
              </label>
              <select
                id="lead-source"
                value={formData.source}
                onChange={(e) => handleChange('source', e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
              >
                {SOURCE_OPTIONS.map((source) => (
                  <option key={source} value={source}>
                    {source}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="lead-status"
                className="mb-1 block text-xs font-semibold text-slate-700"
              >
                Status
              </label>
              <select
                id="lead-status"
                value={formData.status}
                onChange={(e) => handleChange('status', e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
              >
                {STATUS_OPTIONS.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="lead-projectType"
                className="mb-1 block text-xs font-semibold text-slate-700"
              >
                Project Type
              </label>
              <select
                id="lead-projectType"
                value={formData.projectType}
                onChange={(e) => handleChange('projectType', e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
              >
                {projectTypeOptions.map((typeOption) => (
                  <option key={typeOption} value={typeOption}>
                    {typeOption}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="lead-nextFollowUp"
                className="mb-1 block text-xs font-semibold text-slate-700"
              >
                Next Follow-up Date
              </label>
              <input
                id="lead-nextFollowUp"
                type="date"
                value={formData.nextFollowUp}
                onChange={(e) => handleChange('nextFollowUp', e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="lead-notes"
              className="mb-1 block text-xs font-semibold text-slate-700"
            >
              Notes
            </label>
            <textarea
              id="lead-notes"
              rows={3}
              value={formData.notes}
              onChange={(e) => handleChange('notes', e.target.value)}
              placeholder="Add context, call notes, or next steps..."
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
            />
          </div>

          {Array.isArray(formData.tasks) && formData.tasks.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              {(() => {
                const { total, completed, percentage, remainingTitles } =
                  getTaskProgress(formData.tasks);
                return (
                  <>
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold tracking-wide text-slate-700 uppercase">
                        {formData.projectType} Delivery Checklist
                      </span>
                      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                        {percentage}% done ({remainingTitles.length} left)
                      </span>
                    </div>
                    <div className="mb-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                      <div
                        className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                    <div className="space-y-1.5">
                      {formData.tasks.map((task, index) => (
                        <label
                          key={task.title}
                          className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 hover:border-slate-300"
                        >
                          <input
                            type="checkbox"
                            checked={Boolean(task.completed)}
                            onChange={() => handleToggleTask(index)}
                            className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                          />
                          <span
                            className={
                              task.completed
                                ? 'text-slate-400 line-through'
                                : 'font-medium'
                            }
                          >
                            {task.title}
                          </span>
                        </label>
                      ))}
                    </div>
                    <p className="mt-2 text-[11px] text-slate-500">
                      {completed}/{total} steps completed
                    </p>
                  </>
                );
              })()}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : isEditing ? (
                'Save Changes'
              ) : (
                'Create Lead'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default LeadFormModal;
