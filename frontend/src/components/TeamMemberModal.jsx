import { useState } from 'react';
import axios from 'axios';
import { Eye, EyeOff, Loader2, X } from 'lucide-react';
import { API_BASE_URL } from '../config/api';

const TEAM_API_URL = `${API_BASE_URL}/api/team`;

const DEPARTMENT_OPTIONS = [
  'Sales',
  'Development',
  'Design',
  'Manager',
  'HR',
  'Marketing',
  'IT',
  'Management',
];

const ROLE_OPTIONS = ['Employee', 'Manager', 'Owner'];

const PAGE_GROUPS = [
  {
    group: 'CORE WORKSPACE',
    items: [
      { id: 'overview', label: 'Overview' },
      { id: 'leads', label: 'Leads' },
      { id: 'clients', label: 'Clients' },
      { id: 'followups', label: 'Follow-Ups' },
    ],
  },
  {
    group: 'INSIGHTS & ADMIN',
    items: [
      { id: 'analytics', label: 'Analytics' },
      { id: 'master', label: 'Project Stages' },
      { id: 'team', label: 'Team Management' },
    ],
  },
];

const ALL_PAGE_IDS = PAGE_GROUPS.flatMap((g) => g.items.map((i) => i.id));

function buildInitialState(member, masterTemplates) {
  if (!member) {
    const defaultStages = {};
    masterTemplates.forEach((tmpl) => {
      defaultStages[tmpl.projectType] = (tmpl.stages || []).map((s) => s.title);
    });
    return {
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      password: '',
      status: 'Active',
      employeeId: '',
      role: 'Employee',
      designation: 'Sales Executive',
      department: 'Sales',
      pagePermissions: ['overview', 'leads', 'clients', 'followups'],
      stagePermissions: defaultStages,
    };
  }

  return {
    firstName: member.firstName || member.name?.split(' ')[0] || '',
    lastName:
      member.lastName || member.name?.split(' ').slice(1).join(' ') || '',
    email: member.email || '',
    phone: member.phone || '',
    password: '',
    status: member.status || 'Active',
    employeeId: member.employeeId || '',
    role: member.role || 'Employee',
    designation: member.designation || member.role || 'Team Member',
    department: member.department || 'Sales',
    pagePermissions: Array.isArray(member.pagePermissions)
      ? member.pagePermissions
      : ['overview', 'leads', 'clients', 'followups'],
    stagePermissions:
      member.stagePermissions && typeof member.stagePermissions === 'object'
        ? member.stagePermissions
        : {},
  };
}

function TeamMemberModal({
  member,
  masterTemplates = [],
  canChangeRole = false,
  onClose,
  onSaved,
}) {
  const isEditing = Boolean(member?._id || member?.id);
  const memberId = member?._id || member?.id;

  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState(() =>
    buildInitialState(member, masterTemplates)
  );
  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleField = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (error) setError('');
  };

  const togglePagePerm = (pageId) => {
    setFormData((prev) => {
      const exists = prev.pagePermissions.includes(pageId);
      return {
        ...prev,
        pagePermissions: exists
          ? prev.pagePermissions.filter((id) => id !== pageId)
          : [...prev.pagePermissions, pageId],
      };
    });
  };

  const togglePageGroup = (items) => {
    const ids = items.map((i) => i.id);
    setFormData((prev) => {
      const allSelected = ids.every((id) => prev.pagePermissions.includes(id));
      if (allSelected) {
        return {
          ...prev,
          pagePermissions: prev.pagePermissions.filter((id) => !ids.includes(id)),
        };
      }
      return {
        ...prev,
        pagePermissions: Array.from(new Set([...prev.pagePermissions, ...ids])),
      };
    });
  };

  const toggleStagePerm = (projectType, stageTitle) => {
    setFormData((prev) => {
      const current = prev.stagePermissions[projectType] || [];
      const exists = current.includes(stageTitle);
      return {
        ...prev,
        stagePermissions: {
          ...prev.stagePermissions,
          [projectType]: exists
            ? current.filter((t) => t !== stageTitle)
            : [...current, stageTitle],
        },
      };
    });
  };

  const toggleStageGroup = (projectType, stages) => {
    const allTitles = (stages || []).map((s) => s.title);
    setFormData((prev) => {
      const current = prev.stagePermissions[projectType] || [];
      const allSelected = allTitles.every((t) => current.includes(t));
      return {
        ...prev,
        stagePermissions: {
          ...prev.stagePermissions,
          [projectType]: allSelected ? [] : allTitles,
        },
      };
    });
  };

  const handleSelectAllPermissions = () => {
    const allStages = {};
    masterTemplates.forEach((tmpl) => {
      allStages[tmpl.projectType] = (tmpl.stages || []).map((s) => s.title);
    });
    setFormData((prev) => ({
      ...prev,
      pagePermissions: [...ALL_PAGE_IDS],
      stagePermissions: allStages,
    }));
  };

  const handleClearAllPermissions = () => {
    setFormData((prev) => ({
      ...prev,
      pagePermissions: [],
      stagePermissions: {},
    }));
  };

  const validateStep1 = () => {
    if (!formData.firstName.trim()) {
      setError('First Name is required.');
      return false;
    }
    if (!formData.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      setError('A valid Email is required.');
      return false;
    }
    if (!isEditing && formData.password.length < 6) {
      setError('Password must be at least 6 characters for a new member.');
      return false;
    }
    if (isEditing && formData.password && formData.password.length < 6) {
      setError('New password must be at least 6 characters.');
      return false;
    }
    return true;
  };

  const handleNext = () => {
    if (step === 1 && !validateStep1()) return;
    setError('');
    setStep((prev) => Math.min(3, prev + 1));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateStep1()) {
      setStep(1);
      return;
    }

    setSaving(true);
    setError('');

    const payload = {
      employeeId: formData.employeeId.trim(),
      firstName: formData.firstName.trim(),
      lastName: formData.lastName.trim(),
      name: `${formData.firstName.trim()} ${formData.lastName.trim()}`.trim(),
      email: formData.email.trim(),
      phone: formData.phone.trim(),
      role: formData.role,
      designation: formData.designation.trim(),
      department: formData.department,
      status: formData.status,
      pagePermissions: formData.pagePermissions,
      stagePermissions: formData.stagePermissions,
    };

    if (formData.password.trim()) {
      payload.password = formData.password;
    }

    try {
      const response = isEditing
        ? await axios.put(`${TEAM_API_URL}/${memberId}`, payload)
        : await axios.post(TEAM_API_URL, payload);

      await onSaved?.(response.data, isEditing);
      onClose();
    } catch (err) {
      setError(
        err.response?.data?.message || 'Failed to save team member.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="team-modal-title"
    >
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 id="team-modal-title" className="text-lg font-bold text-slate-900">
            {isEditing ? 'Edit Team Member' : 'Add Team Member'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* 3-Step Tabs */}
        <div className="grid grid-cols-3 border-b border-slate-200 bg-slate-50/70 text-xs font-semibold">
          {[
            { num: 1, label: 'Account Information' },
            { num: 2, label: 'Designation' },
            { num: 3, label: 'Permissions' },
          ].map((tab) => {
            const isActive = step === tab.num;
            return (
              <button
                key={tab.num}
                type="button"
                onClick={() => {
                  if (tab.num > 1 && !validateStep1()) return;
                  setError('');
                  setStep(tab.num);
                }}
                className={`flex items-center justify-center gap-2 border-b-2 px-3 py-3 transition ${
                  isActive
                    ? 'border-slate-900 bg-white text-slate-900'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <span
                  className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold ${
                    isActive
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {tab.num}
                </span>
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto px-6 py-5">
            {error && (
              <div
                role="alert"
                className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
              >
                {error}
              </div>
            )}

            {step === 1 && (
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-slate-900">
                  Account Information
                </h3>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold tracking-wide text-slate-600 uppercase">
                      First Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={formData.firstName}
                      onChange={(e) => handleField('firstName', e.target.value)}
                      placeholder="e.g., Navin"
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold tracking-wide text-slate-600 uppercase">
                      Last Name
                    </label>
                    <input
                      type="text"
                      value={formData.lastName}
                      onChange={(e) => handleField('lastName', e.target.value)}
                      placeholder="e.g., Sharma"
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold tracking-wide text-slate-600 uppercase">
                      Email <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="email"
                      value={formData.email}
                      onChange={(e) => handleField('email', e.target.value)}
                      placeholder="name@company.com"
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold tracking-wide text-slate-600 uppercase">
                      Phone
                    </label>
                    <input
                      type="text"
                      value={formData.phone}
                      onChange={(e) => handleField('phone', e.target.value)}
                      placeholder="9876543210"
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold tracking-wide text-slate-600 uppercase">
                    Password {!isEditing && <span className="text-rose-500">*</span>}
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={formData.password}
                      onChange={(e) => handleField('password', e.target.value)}
                      placeholder={
                        isEditing
                          ? 'Leave blank to keep current'
                          : 'Enter password (min 6 characters)'
                      }
                      className="w-full rounded-lg border border-slate-200 py-2 pr-10 pl-3 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-600"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-400">
                    {isEditing
                      ? 'Leave blank to keep current; otherwise min 6 characters'
                      : 'Minimum 6 characters required'}
                  </p>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold tracking-wide text-slate-600 uppercase">
                    Account Status
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) => handleField('status', e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none sm:w-48"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-slate-900">
                  Designation &amp; Department
                </h3>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold tracking-wide text-slate-600 uppercase">
                      Employee ID
                    </label>
                    <input
                      type="text"
                      value={formData.employeeId}
                      onChange={(e) => handleField('employeeId', e.target.value)}
                      placeholder="Auto-generated if blank (e.g. EMP-104)"
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                    />
                  </div>
                  {canChangeRole && (
                    <div>
                      <label className="mb-1 block text-xs font-semibold tracking-wide text-slate-600 uppercase">
                        Access Role
                      </label>
                      <select
                        value={formData.role}
                        onChange={(e) => handleField('role', e.target.value)}
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                      >
                        {(isEditing && formData.role === 'Owner'
                          ? ['Owner', ...ROLE_OPTIONS.filter((r) => r !== 'Owner')]
                          : ROLE_OPTIONS.filter((r) => r !== 'Owner')
                        ).map((r) => (
                          <option key={r} value={r}>
                            {r === 'Owner' ? 'Owner / Admin (Full Access)' : r}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold tracking-wide text-slate-600 uppercase">
                      Designation
                    </label>
                    <input
                      type="text"
                      value={formData.designation}
                      onChange={(e) => handleField('designation', e.target.value)}
                      placeholder="e.g., Web Developer, Sales Head"
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold tracking-wide text-slate-600 uppercase">
                      Department
                    </label>
                    <select
                      value={formData.department}
                      onChange={(e) => handleField('department', e.target.value)}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                    >
                      {DEPARTMENT_OPTIONS.map((dept) => (
                        <option key={dept} value={dept}>
                          {dept}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Page &amp; Delivery Stage Permissions
                    </h3>
                    <p className="text-xs text-slate-500">
                      Select which pages and project delivery stages (Website,
                      Mobile Application, etc.) this member can access and update.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleSelectAllPermissions}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Select All
                    </button>
                    <button
                      type="button"
                      onClick={handleClearAllPermissions}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Clear All
                    </button>
                  </div>
                </div>

                {/* Page Permissions */}
                {PAGE_GROUPS.map((grp) => {
                  const allChecked = grp.items.every((item) =>
                    formData.pagePermissions.includes(item.id)
                  );
                  return (
                    <div key={grp.group} className="space-y-2">
                      <label className="flex cursor-pointer items-center gap-2 text-xs font-bold tracking-wider text-slate-600 uppercase">
                        <input
                          type="checkbox"
                          checked={allChecked}
                          onChange={() => togglePageGroup(grp.items)}
                          className="h-4 w-4 rounded border-slate-300 text-slate-900"
                        />
                        <span>{grp.group}</span>
                      </label>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {grp.items.map((item) => {
                          const checked = formData.pagePermissions.includes(
                            item.id
                          );
                          return (
                            <label
                              key={item.id}
                              className={`flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-xs font-medium transition ${
                                checked
                                  ? 'border-slate-300 bg-slate-100/80 text-slate-900'
                                  : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => togglePagePerm(item.id)}
                                className="h-4 w-4 rounded border-slate-300 text-slate-900"
                              />
                              <span>{item.label}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}

                {/* Project Stage Permissions (Dynamic per Master Template: Website, Mobile App, etc.) */}
                <div className="border-t border-slate-200 pt-4">
                  <p className="mb-3 text-xs font-bold tracking-wider text-slate-500 uppercase">
                    Project Stage Permissions (by Lead / Client Project Type)
                  </p>
                  <div className="space-y-4">
                    {masterTemplates.map((tmpl) => {
                      const stages = tmpl.stages || [];
                      const selectedStages =
                        formData.stagePermissions[tmpl.projectType] || [];
                      const allChecked =
                        stages.length > 0 &&
                        stages.every((s) => selectedStages.includes(s.title));

                      return (
                        <div key={tmpl._id || tmpl.projectType} className="space-y-2">
                          <label className="flex cursor-pointer items-center gap-2 text-xs font-bold tracking-wider text-slate-700 uppercase">
                            <input
                              type="checkbox"
                              checked={allChecked}
                              onChange={() =>
                                toggleStageGroup(tmpl.projectType, stages)
                              }
                              className="h-4 w-4 rounded border-slate-300 text-slate-900"
                            />
                            <span>{tmpl.projectType} Stages</span>
                          </label>
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            {stages.map((stage, idx) => {
                              const checked = selectedStages.includes(
                                stage.title
                              );
                              return (
                                <label
                                  key={`${tmpl.projectType}-${idx}`}
                                  className={`flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-xs font-medium transition ${
                                    checked
                                      ? 'border-emerald-300 bg-emerald-50/70 text-slate-900'
                                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                                  }`}
                                >
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={() =>
                                      toggleStagePerm(
                                        tmpl.projectType,
                                        stage.title
                                      )
                                    }
                                    className="h-4 w-4 rounded border-slate-300 text-emerald-600"
                                  />
                                  <span>{stage.title}</span>
                                </label>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50/60 px-6 py-4">
            <div>
              {step > 1 && (
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setStep((prev) => prev - 1);
                  }}
                  className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  &larr; Back
                </button>
              )}
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                disabled={saving}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>

              {step < 3 ? (
                <button
                  type="button"
                  onClick={handleNext}
                  className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
                >
                  Next &rarr;
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
                >
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>{saving ? 'Saving...' : 'Save Member'}</span>
                </button>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

export default TeamMemberModal;
