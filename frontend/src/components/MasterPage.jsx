import { useState } from 'react';
import axios from 'axios';
import {
  CheckCircle2,
  Layers,
  Loader2,
  Pencil,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { API_BASE_URL } from '../config/api';
import { useTheme } from '../context/ThemeContext';

const MASTER_API_URL = `${API_BASE_URL}/api/master`;

function MasterPage({
  templates = [],
  onTemplatesChanged,
  canEdit = true,
  canDelete = false,
}) {
  const { theme } = useTheme();
  const [editingId, setEditingId] = useState(null);
  const [projectType, setProjectType] = useState('');
  const [description, setDescription] = useState('');
  const [stages, setStages] = useState(['']);
  const [isCreating, setIsCreating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const startCreate = () => {
    setIsCreating(true);
    setEditingId(null);
    setProjectType('');
    setDescription('');
    setStages(['Requirement Gathering', 'Design & Planning', 'Implementation', 'QA & Testing', 'Final Delivery']);
    setError(null);
  };

  const startEdit = (tmpl) => {
    setIsCreating(false);
    setEditingId(tmpl._id);
    setProjectType(tmpl.projectType || '');
    setDescription(tmpl.description || '');
    setStages(
      Array.isArray(tmpl.stages) && tmpl.stages.length > 0
        ? tmpl.stages.map((s) => s.title)
        : ['']
    );
    setError(null);
  };

  const cancelForm = () => {
    setIsCreating(false);
    setEditingId(null);
    setError(null);
  };

  const handleStageChange = (index, value) => {
    setStages((prev) => prev.map((s, i) => (i === index ? value : s)));
  };

  const handleAddStage = () => {
    setStages((prev) => [...prev, '']);
  };

  const handleRemoveStage = (index) => {
    setStages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const cleanedStages = stages.map((s) => s.trim()).filter(Boolean);
    if (!projectType.trim()) {
      setError('Project type name is required.');
      return;
    }
    if (cleanedStages.length === 0) {
      setError('Add at least one predefined progress stage.');
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const payload = {
        projectType: projectType.trim(),
        description: description.trim(),
        stages: cleanedStages.map((title) => ({ title })),
      };

      if (isCreating) {
        await axios.post(MASTER_API_URL, payload);
      } else {
        await axios.put(`${MASTER_API_URL}/${editingId}`, payload);
      }

      await onTemplatesChanged?.();
      cancelForm();
    } catch (err) {
      setError(
        err.response?.data?.message || 'Failed to save master template.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (tmpl) => {
    setError(null);
    try {
      await axios.delete(`${MASTER_API_URL}/${tmpl._id}`);
      await onTemplatesChanged?.();
    } catch (err) {
      setError(
        err.response?.data?.message || 'Failed to delete master template.'
      );
    }
  };

  return (
    <div className="space-y-6">
      <div
        className={`rounded-2xl bg-gradient-to-r ${theme.heroGradient} p-6 text-white shadow-sm sm:p-7`}
      >
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="mb-1.5 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
              <Layers className="h-3.5 w-3.5" />
              <span>Stage Templates</span>
            </div>
            <h2 className="text-2xl font-bold tracking-tight">
              Project Stages — Delivery Workflows
            </h2>
            <p className="mt-1 text-sm text-white/85">
              Define predefined progress stages for client projects (e.g.,
              Website, Mobile Application). Newly converted clients automatically
              receive these stages.
            </p>
          </div>
          {canEdit && !isCreating && !editingId && (
            <button
              type="button"
              onClick={startCreate}
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 shadow-xs transition hover:bg-slate-100"
            >
              <Plus className="h-4 w-4" />
              <span>New Project Template</span>
            </button>
          )}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
        >
          {error}
        </div>
      )}

      {(isCreating || editingId) && (
        <form
          onSubmit={handleSave}
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
        >
          <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-lg font-semibold text-slate-900">
              {isCreating ? 'Create Project Stage Template' : 'Edit Project Stage Template'}
            </h3>
            <button
              type="button"
              onClick={cancelForm}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Project Type Name *
              </label>
              <input
                type="text"
                value={projectType}
                onChange={(e) => setProjectType(e.target.value)}
                placeholder="e.g., E-Commerce Website"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Description
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Short description of this delivery workflow"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-5">
            <div className="mb-2 flex items-center justify-between">
              <label className="text-xs font-semibold tracking-wide text-slate-700 uppercase">
                Predefined Progress Stages ({stages.length})
              </label>
              <button
                type="button"
                onClick={handleAddStage}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Stage
              </button>
            </div>

            <div className="space-y-2">
              {stages.map((stageTitle, index) => (
                <div key={index} className="flex items-center gap-2">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-bold text-slate-600">
                    {index + 1}
                  </span>
                  <input
                    type="text"
                    value={stageTitle}
                    onChange={(e) => handleStageChange(index, e.target.value)}
                    placeholder={`Stage ${index + 1} title`}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 focus:outline-none"
                  />
                  {stages.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveStage(index)}
                      aria-label={`Remove stage ${index + 1}`}
                      className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6 flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={cancelForm}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold disabled:opacity-60 ${theme.primaryBtn}`}
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  Save Template
                </>
              )}
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {templates.map((tmpl) => (
          <div
            key={tmpl._id}
            className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="inline-flex items-center rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-semibold text-sky-700">
                    {tmpl.stages?.length || 0} Stages
                  </span>
                  <h3 className="mt-2 text-lg font-bold text-slate-900">
                    {tmpl.projectType}
                  </h3>
                  {tmpl.description && (
                    <p className="mt-0.5 text-sm text-slate-500">
                      {tmpl.description}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-1">
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => startEdit(tmpl)}
                      title="Edit template stages"
                      className="rounded-lg p-1.5 text-slate-500 transition hover:bg-sky-50 hover:text-sky-600"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                  )}
                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => handleDelete(tmpl)}
                      title="Delete template"
                      className="rounded-lg p-1.5 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>

              <ol className="mt-4 space-y-2">
                {(tmpl.stages || []).map((stage, idx) => (
                  <li
                    key={stage._id || `${tmpl._id}-${idx}`}
                    className="flex items-center gap-2.5 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2 text-sm text-slate-700"
                  >
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                    <span className="font-medium">
                      {idx + 1}. {stage.title}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default MasterPage;
