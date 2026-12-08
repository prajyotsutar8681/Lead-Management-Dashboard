import { useState } from 'react';
import axios from 'axios';
import { CheckSquare, Loader2, X } from 'lucide-react';
import { API_BASE_URL as API_ROOT } from '../config/api';
import { getTaskProgress } from '../utils/websiteTasks';

const API_BASE_URL = `${API_ROOT}/api/leads`;

function WebsiteChecklistModal({ lead, onClose, onLeadUpdated }) {
  const [tasks, setTasks] = useState(() =>
    Array.isArray(lead?.tasks) ? lead.tasks.map((t) => ({ ...t })) : []
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  if (!lead) return null;

  const { total, completed, percentage, remainingTitles } =
    getTaskProgress(tasks);

  const handleToggle = (index) => {
    setTasks((prev) =>
      prev.map((task, idx) =>
        idx === index ? { ...task, completed: !task.completed } : task
      )
    );
  };

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      const response = await axios.put(`${API_BASE_URL}/${lead._id}`, {
        tasks,
      });
      if (onLeadUpdated && response.data) {
        onLeadUpdated(response.data);
      }
      onClose();
    } catch (err) {
      setError(
        err.response?.data?.message || 'Failed to update delivery checklist.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="checklist-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <CheckSquare className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="checklist-modal-title"
                className="text-base font-semibold text-slate-900"
              >
                {lead.projectType === 'Mobile Application'
                  ? 'Mobile App Delivery Checklist'
                  : 'Website Delivery Checklist'}
              </h2>
              <p className="text-xs text-slate-500">
                {lead.fullName}
                {lead.company ? ` · ${lead.company}` : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close checklist modal"
            className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 px-6 py-5">
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700"
            >
              {error}
            </div>
          )}

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
              <span>
                {completed}/{total} steps completed
              </span>
              <span className="text-emerald-700">{percentage}% done</span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                style={{ width: `${percentage}%` }}
              />
            </div>
            <p className="mt-2 text-xs text-slate-500">
              {remainingTitles.length === 0
                ? 'All 5 steps completed'
                : `${remainingTitles.length} remaining: ${remainingTitles.join(', ')}`}
            </p>
          </div>

          <div className="space-y-2">
            {tasks.map((task, index) => (
              <label
                key={task.title}
                className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm transition ${
                  task.completed
                    ? 'border-emerald-200 bg-emerald-50/50 text-slate-500'
                    : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300'
                }`}
              >
                <input
                  type="checkbox"
                  checked={Boolean(task.completed)}
                  onChange={() => handleToggle(index)}
                  className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                />
                <span className={task.completed ? 'line-through' : 'font-medium'}>
                  {task.title}
                </span>
              </label>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-slate-100 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
          >
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Saving...</span>
              </>
            ) : (
              <span>Save Progress</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

export default WebsiteChecklistModal;
