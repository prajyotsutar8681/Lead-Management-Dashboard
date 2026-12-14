import { useMemo, useState } from 'react';
import axios from 'axios';
import {
  Briefcase,
  CheckCircle2,
  Loader2,
  Mail,
  Phone,
  Search,
  User,
  X,
} from 'lucide-react';
import { API_BASE_URL } from '../config/api';
import { normalizeRole } from '../utils/rbac';
import { buildDefaultTasks, getTaskProgress } from '../utils/websiteTasks';

const LEADS_API_URL = `${API_BASE_URL}/api/leads`;

const formatDateDisplay = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

const STATUS_BADGE = {
  Pending: 'border-slate-200 bg-slate-100 text-slate-700',
  'In Progress': 'border-amber-200 bg-amber-50 text-amber-700',
  Completed: 'border-emerald-200 bg-emerald-50 text-emerald-700',
};

function TaskManagementPage({
  user,
  leads = [],
  tasksList = [],
  templates = [],
  onLeadUpdated,
}) {
  const role = normalizeRole(user?.role);
  const isOwner = role === 'Owner';
  const currentUserId = String(user?.id || user?._id || '');

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedClientId, setSelectedClientId] = useState(null);
  const [updatingKey, setUpdatingKey] = useState(null);
  const [error, setError] = useState(null);

  const visibleTasks = useMemo(() => {
    const base = isOwner
      ? tasksList
      : tasksList.filter(
          (t) => String(t.assignedTo?._id || t.assignedTo) === currentUserId
        );
    const q = searchQuery.trim().toLowerCase();
    if (!q) return base;
    return base.filter((t) => {
      const linkedClient = leads.find(
        (l) => String(l._id) === String(t.clientLead?._id || t.clientLead)
      );
      return [
        t.title,
        t.projectName,
        linkedClient?.fullName,
        linkedClient?.company,
        linkedClient?.clientCode,
      ].some((val) => (val || '').toLowerCase().includes(q));
    });
  }, [tasksList, leads, isOwner, currentUserId, searchQuery]);

  const findLinkedClient = (task) => {
    if (task.clientLead) {
      const id = String(task.clientLead?._id || task.clientLead);
      const byId = leads.find((l) => String(l._id) === id);
      if (byId) return byId;
    }
    if (task.projectName) {
      const lowerProj = task.projectName.toLowerCase();
      return (
        leads.find(
          (l) =>
            l.status === 'Converted' &&
            ((l.company && lowerProj.includes(l.company.toLowerCase())) ||
              (l.fullName && lowerProj.includes(l.fullName.toLowerCase())))
        ) || null
      );
    }
    return null;
  };

  const selectedClient = useMemo(
    () => leads.find((l) => String(l._id) === String(selectedClientId)) || null,
    [leads, selectedClientId]
  );

  const handleToggleStage = async (client, stageIndex) => {
    const key = `${client._id}-${stageIndex}`;
    setUpdatingKey(key);
    setError(null);
    try {
      const nextTasks = (client.tasks || []).map((task, idx) =>
        idx === stageIndex ? { ...task, completed: !task.completed } : task
      );
      const response = await axios.put(`${LEADS_API_URL}/${client._id}`, {
        tasks: nextTasks,
      });
      if (onLeadUpdated && response.data) {
        onLeadUpdated(response.data);
      }
    } catch (err) {
      setError(
        err.response?.data?.message || 'Failed to update client stage progress.'
      );
    } finally {
      setUpdatingKey(null);
    }
  };

  const handleLoadMasterStages = async (client) => {
    setUpdatingKey(`${client._id}-sync`);
    setError(null);
    try {
      const pType =
        client.projectType && client.projectType !== 'None'
          ? client.projectType
          : 'Website';
      const matchingTemplate = templates.find((t) => t.projectType === pType);
      const nextTasks =
        matchingTemplate && matchingTemplate.stages?.length > 0
          ? matchingTemplate.stages.map((s) => ({
              title: s.title,
              completed: false,
            }))
          : buildDefaultTasks(pType);

      const response = await axios.put(`${LEADS_API_URL}/${client._id}`, {
        projectType: pType,
        tasks: nextTasks,
      });
      if (onLeadUpdated && response.data) {
        onLeadUpdated(response.data);
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Failed to load predefined project stages.'
      );
    } finally {
      setUpdatingKey(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Search Bar */}
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by client name, company, or task..."
            className="w-full rounded-lg border border-slate-200 py-2 pr-3 pl-9 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
          />
        </div>
        <span className="text-xs font-semibold text-slate-500">
          {visibleTasks.length} Assigned Client Task
          {visibleTasks.length === 1 ? '' : 's'}
        </span>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
        >
          {error}
        </div>
      )}

      {/* Task Management Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50/90 text-[11px] font-bold tracking-wider text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3.5">Client Name</th>
                <th className="px-4 py-3.5">Project</th>
                <th className="px-4 py-3.5">Assigned Task</th>
                <th className="px-4 py-3.5">Deadline</th>
                <th className="px-4 py-3.5">Task Status</th>
                <th className="px-4 py-3.5 text-right">Client Stages</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {visibleTasks.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-12 text-center text-sm text-slate-500"
                  >
                    No client tasks assigned to you yet.
                  </td>
                </tr>
              ) : (
                visibleTasks.map((task) => {
                  const linkedClient = findLinkedClient(task);
                  const clientCode = linkedClient
                    ? linkedClient.clientCode ||
                      `CL-${String(linkedClient._id).slice(-4).toUpperCase()}`
                    : null;
                  const clientProgress = linkedClient
                    ? getTaskProgress(linkedClient.tasks)
                    : null;

                  return (
                    <tr
                      key={task._id}
                      className="transition-colors hover:bg-indigo-50/35"
                    >
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        {linkedClient ? (
                          <button
                            type="button"
                            onClick={() => setSelectedClientId(linkedClient._id)}
                            className="cursor-pointer text-left group"
                          >
                            <div className="flex items-center gap-2">
                              <span className="rounded bg-sky-50 px-1.5 py-0.5 font-mono text-[11px] font-bold text-sky-700">
                                {clientCode}
                              </span>
                              <span className="font-semibold text-indigo-700 group-hover:underline">
                                {linkedClient.fullName}
                              </span>
                            </div>
                            {linkedClient.company && (
                              <p className="mt-0.5 text-xs text-slate-500">
                                {linkedClient.company}
                              </p>
                            )}
                          </button>
                        ) : (
                          <span className="text-xs text-slate-500">
                            {task.projectName || 'General Task'}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span className="inline-flex rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-semibold text-sky-700">
                          {linkedClient?.projectType ||
                            task.projectName ||
                            'Website'}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-medium text-slate-900">
                        {task.title}
                      </td>
                      <td className="px-4 py-3.5 text-xs font-semibold whitespace-nowrap text-slate-600">
                        {formatDateDisplay(task.deadline)}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                            STATUS_BADGE[task.status] || STATUS_BADGE.Pending
                          }`}
                        >
                          {task.status}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        {linkedClient ? (
                          <button
                            type="button"
                            onClick={() => setSelectedClientId(linkedClient._id)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
                          >
                            <span>
                              Update Stages ({clientProgress?.percentage ?? 0}%)
                            </span>
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400">
                            No linked client
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Client Progress & Delivery Stages Modal (Unlocked for Assigned Member) */}
      {selectedClient && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="tm-client-modal-title"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            {(() => {
              const uniqueId =
                selectedClient.clientCode ||
                `CL-${String(selectedClient._id).slice(-4).toUpperCase()}`;
              const { total, completed, percentage, remainingTitles } =
                getTaskProgress(selectedClient.tasks);

              return (
                <>
                  <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-sky-50 px-2.5 py-0.5 font-mono text-xs font-bold text-sky-700">
                          {uniqueId}
                        </span>
                        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                          Client
                        </span>
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                          {selectedClient.projectType || 'Website'}
                        </span>
                      </div>
                      <h3
                        id="tm-client-modal-title"
                        className="mt-2 text-xl font-bold text-slate-900"
                      >
                        {selectedClient.fullName}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedClientId(null)}
                      aria-label="Close client modal"
                      className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>

                  {/* Client Information */}
                  <div className="mt-4 grid grid-cols-1 gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-4 text-xs sm:grid-cols-2">
                    <div className="flex items-center gap-2 text-slate-700">
                      <Briefcase className="h-4 w-4 text-slate-400" />
                      <span>
                        <strong className="text-slate-900">Company:</strong>{' '}
                        {selectedClient.company || '—'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-slate-700">
                      <Mail className="h-4 w-4 text-slate-400" />
                      <span>
                        <strong className="text-slate-900">Email:</strong>{' '}
                        {selectedClient.email}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-slate-700">
                      <Phone className="h-4 w-4 text-slate-400" />
                      <span>
                        <strong className="text-slate-900">Phone:</strong>{' '}
                        {selectedClient.phone || '—'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-slate-700">
                      <User className="h-4 w-4 text-slate-400" />
                      <span>
                        <strong className="text-slate-900">Assigned To:</strong>{' '}
                        <span className="font-semibold text-indigo-700">
                          {user?.name}
                        </span>
                      </span>
                    </div>
                  </div>

                  {selectedClient.notes && (
                    <div className="mt-3 rounded-xl border border-slate-100 bg-slate-50 px-4 py-2.5 text-xs text-slate-700">
                      <strong className="text-slate-900">Notes: </strong>
                      {selectedClient.notes}
                    </div>
                  )}

                  {/* Progress Summary */}
                  <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/80 p-3.5">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="text-slate-700">
                        {completed}/{total} stages completed
                      </span>
                      <span className="text-emerald-700">
                        {percentage}% done
                      </span>
                    </div>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                      <div
                        className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                    <p className="mt-2 text-xs text-slate-500">
                      {total === 0
                        ? 'No stages assigned yet.'
                        : remainingTitles.length === 0
                          ? 'All stages completed!'
                          : `Remaining: ${remainingTitles.join(', ')}`}
                    </p>
                  </div>

                  {/* Interactive Stage Checklist (Full Access for Assigned Member) */}
                  {total > 0 ? (
                    <div className="mt-4 space-y-2">
                      {selectedClient.tasks.map((task, idx) => {
                        const isBusy =
                          updatingKey === `${selectedClient._id}-${idx}`;
                        return (
                          <button
                            key={`${selectedClient._id}-${task.title}-${idx}`}
                            type="button"
                            disabled={Boolean(updatingKey)}
                            onClick={() =>
                              handleToggleStage(selectedClient, idx)
                            }
                            className={`flex w-full cursor-pointer items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-sm transition ${
                              task.completed
                                ? 'border-emerald-200 bg-emerald-50/60 text-slate-500'
                                : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300'
                            }`}
                          >
                            <div className="flex items-center gap-2.5">
                              {isBusy ? (
                                <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
                              ) : (
                                <CheckCircle2
                                  className={`h-4 w-4 shrink-0 ${
                                    task.completed
                                      ? 'text-emerald-600'
                                      : 'text-slate-300'
                                  }`}
                                />
                              )}
                              <span
                                className={
                                  task.completed
                                    ? 'line-through'
                                    : 'font-medium'
                                }
                              >
                                {task.title}
                              </span>
                            </div>
                            <span className="text-[11px] font-semibold text-slate-600">
                              {task.completed ? 'Done' : 'Pending'}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="mt-4">
                      <button
                        type="button"
                        disabled={updatingKey === `${selectedClient._id}-sync`}
                        onClick={() => handleLoadMasterStages(selectedClient)}
                        className="inline-flex items-center gap-2 rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-semibold text-sky-700 hover:bg-sky-100"
                      >
                        {updatingKey === `${selectedClient._id}-sync`
                          ? 'Loading stages...'
                          : 'Load Predefined Project Stages'}
                      </button>
                    </div>
                  )}

                  <div className="mt-5 flex justify-end border-t border-slate-100 pt-4">
                    <button
                      type="button"
                      onClick={() => setSelectedClientId(null)}
                      className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Close
                    </button>
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
}

export default TaskManagementPage;
