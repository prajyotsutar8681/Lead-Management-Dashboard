import { useCallback, useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Loader2,
  Plus,
  PlusCircle,
  RefreshCw,
  Send,
  Trash2,
  User,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { API_BASE_URL } from '../config/api';
import { useTheme } from '../context/ThemeContext';
import { normalizeRole } from '../utils/rbac';

const TASKS_API_URL = `${API_BASE_URL}/api/tasks`;

const getTodayInput = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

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

const isTaskOverdue = (task) => {
  if (!task?.deadline || task.status === 'Completed') return false;
  const deadlineDate = new Date(task.deadline);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  deadlineDate.setHours(0, 0, 0, 0);
  return deadlineDate < today;
};

const STATUS_BADGE = {
  Pending: 'border-slate-200 bg-slate-100 text-slate-700',
  'In Progress': 'border-amber-200 bg-amber-50 text-amber-700',
  Completed: 'border-emerald-200 bg-emerald-50 text-emerald-700',
};

const STATUS_FILTERS = ['ALL', 'PENDING', 'IN PROGRESS', 'OVERDUE'];

function TaskDetailModal({
  task,
  linkedClient = null,
  isAssignee,
  canDelete,
  onClose,
  onSubmitted,
  onDelete,
}) {
  const { theme } = useTheme();
  const [progress, setProgress] = useState(task?.progress ?? 0);
  const [employeeNote, setEmployeeNote] = useState(task?.employeeNote || '');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);

  if (!task) return null;

  const handleSubmitProgress = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setSavedNotice(false);
    try {
      const response = await axios.put(`${TASKS_API_URL}/${task._id}/progress`, {
        progress,
        employeeNote,
      });
      onSubmitted?.(response.data);
      setSavedNotice(true);
    } catch (err) {
      setError(
        err.response?.data?.message || 'Failed to submit task progress.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-detail-modal-title"
    >
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              {task.projectName && (
                <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-semibold text-sky-700">
                  {task.projectName}
                </span>
              )}
              <span
                className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                  STATUS_BADGE[task.status] || STATUS_BADGE.Pending
                }`}
              >
                {task.status}
              </span>
            </div>
            <h3
              id="task-detail-modal-title"
              className="mt-2 text-xl font-bold text-slate-900"
            >
              {task.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close task details"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Metadata */}
        <div className="mt-4 divide-y divide-slate-100 rounded-xl border border-slate-100 bg-slate-50/70 px-4 text-xs">
          <div className="flex items-center justify-between py-2.5">
            <span className="font-medium text-slate-500">FROM</span>
            <span className="font-semibold text-slate-900">
              {task.assignedBy?.name || 'Admin'}
            </span>
          </div>
          <div className="flex items-center justify-between py-2.5">
            <span className="font-medium text-slate-500">TO</span>
            <span className="font-semibold text-slate-900">
              {task.assignedTo?.name || 'Employee'}
              {task.assignedTo?.employeeId
                ? ` (${task.assignedTo.employeeId})`
                : ''}
            </span>
          </div>
          <div className="flex items-center justify-between py-2.5">
            <span className="font-medium text-slate-500">GIVEN DATE</span>
            <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
              <Calendar className="h-3.5 w-3.5 text-slate-400" />
              {formatDateDisplay(task.givenDate)}
            </span>
          </div>
          <div className="flex items-center justify-between py-2.5">
            <span className="font-medium text-slate-500">DEADLINE</span>
            <span className="inline-flex items-center gap-1 font-semibold text-rose-600">
              <Clock className="h-3.5 w-3.5" />
              {formatDateDisplay(task.deadline)}
            </span>
          </div>
        </div>

        {task.adminNote && (
          <div className="mt-3 rounded-xl border border-slate-100 bg-slate-50 p-3.5 text-xs text-slate-700">
            <p className="mb-1 font-semibold text-slate-500 uppercase">
              Description / Admin Note
            </p>
            <p>{task.adminNote}</p>
          </div>
        )}

        {linkedClient && (
          <div className="mt-3 rounded-xl border border-sky-100 bg-sky-50/50 p-3.5 text-xs text-slate-700">
            <p className="mb-1.5 font-semibold text-sky-800 uppercase">
              Related Client Information
            </p>
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              <p>
                <span className="font-semibold text-slate-900">Client ID:</span>{' '}
                {linkedClient.clientCode ||
                  `CL-${String(linkedClient._id).slice(-4).toUpperCase()}`}
              </p>
              <p>
                <span className="font-semibold text-slate-900">Name:</span>{' '}
                {linkedClient.fullName}
              </p>
              <p>
                <span className="font-semibold text-slate-900">Company:</span>{' '}
                {linkedClient.company || '—'}
              </p>
              <p>
                <span className="font-semibold text-slate-900">Email:</span>{' '}
                {linkedClient.email}
              </p>
              <p>
                <span className="font-semibold text-slate-900">Phone:</span>{' '}
                {linkedClient.phone || '—'}
              </p>
              <p>
                <span className="font-semibold text-slate-900">Project Type:</span>{' '}
                {linkedClient.projectType || 'Website'}
              </p>
            </div>
          </div>
        )}

        {/* Current Progress */}
        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="text-slate-700">Task Progress</span>
            <span className="text-emerald-700">
              {task.progress ?? 0}% completed
            </span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all duration-300"
              style={{ width: `${task.progress ?? 0}%` }}
            />
          </div>
        </div>

        {/* Employee Submission Details */}
        <div className="mt-3 rounded-xl border border-emerald-100 bg-emerald-50/40 p-3.5 text-xs">
          <p className="font-semibold text-slate-800">
            Employee Submission Details
          </p>
          {task.submittedAt ? (
            <>
              <p className="mt-1 text-slate-700">
                <span className="font-medium">Note: </span>
                {task.employeeNote || 'No note provided.'}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                Submitted on: {new Date(task.submittedAt).toLocaleString()}
              </p>
            </>
          ) : (
            <p className="mt-1 text-slate-500">
              Waiting for employee progress submission.
            </p>
          )}
        </div>

        {/* Interactive Progress Form if assigned to current user */}
        {isAssignee && (
          <form
            onSubmit={handleSubmitProgress}
            className="mt-4 space-y-3 border-t border-slate-100 pt-4"
          >
            {error && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                {error}
              </div>
            )}
            {savedNotice && (
              <div className="flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">
                <CheckCircle2 className="h-4 w-4" />
                <span>Task progress submitted!</span>
              </div>
            )}

            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs font-semibold text-slate-700">
                <span>Update Progress ({progress}%)</span>
                <div className="flex items-center gap-1.5">
                  {[25, 50, 75, 100].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => setProgress(pct)}
                      className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold transition ${
                        progress === pct
                          ? 'border-emerald-600 bg-emerald-600 text-white'
                          : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {pct}%
                    </button>
                  ))}
                </div>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                step="5"
                value={progress}
                onChange={(e) => setProgress(Number(e.target.value))}
                className="w-full accent-emerald-600"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Your Note / Work Summary
              </label>
              <textarea
                rows={2}
                value={employeeNote}
                onChange={(e) => setEmployeeNote(e.target.value)}
                placeholder="Describe what you completed or any blockers..."
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold transition disabled:opacity-60 ${theme.primaryBtn}`}
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                <span>{submitting ? 'Submitting...' : 'Submit Task'}</span>
              </button>
            </div>
          </form>
        )}

        <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
          {canDelete ? (
            <button
              type="button"
              onClick={() => {
                onDelete?.(task._id);
                onClose();
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-100"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Delete Task</span>
            </button>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

function TasksPage({
  user,
  leads = [],
  highlightedTaskId = null,
  onTasksChanged,
}) {
  const { theme } = useTheme();
  const role = normalizeRole(user?.role);
  const isOwner = role === 'Owner';
  const currentUserId = String(user?.id || user?._id || '');

  const [activeTab, setActiveTab] = useState(isOwner ? 'assigned' : 'mytasks');
  const [tasks, setTasks] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedTaskId, setSelectedTaskId] = useState(
    () => highlightedTaskId || null
  );

  // Create Task Popup Modal state
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [assignedTo, setAssignedTo] = useState('');
  const [selectedLeadId, setSelectedLeadId] = useState('');
  const [projectName, setProjectName] = useState('');
  const [title, setTitle] = useState('');
  const [givenDate, setGivenDate] = useState(getTodayInput);
  const [deadline, setDeadline] = useState('');
  const [adminNote, setAdminNote] = useState('');
  const [creating, setCreating] = useState(false);
  const [modalError, setModalError] = useState('');

  // Filters for Task Assigned tab
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [employeeFilter, setEmployeeFilter] = useState('All');

  useEffect(() => {
    if (highlightedTaskId) {
      setSelectedTaskId(highlightedTaskId);
    }
  }, [highlightedTaskId]);

  // ONLY existing Converted Clients (not New/Contacted/Qualified/Lost leads)
  const clientOptions = useMemo(
    () => leads.filter((lead) => lead.status === 'Converted'),
    [leads]
  );

  const fetchTasksData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [tasksRes, empRes] = await Promise.all([
        axios.get(TASKS_API_URL),
        axios.get(`${TASKS_API_URL}/employees`),
      ]);
      const data = Array.isArray(tasksRes.data) ? tasksRes.data : [];
      setTasks(data);
      onTasksChanged?.(data);
      setEmployees(Array.isArray(empRes.data) ? empRes.data : []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load tasks.');
    } finally {
      setLoading(false);
    }
  }, [onTasksChanged]);

  useEffect(() => {
    fetchTasksData();
  }, [fetchTasksData]);

  const myTasks = useMemo(
    () =>
      tasks.filter(
        (t) =>
          String(t.assignedTo?._id || t.assignedTo) === currentUserId &&
          t.status !== 'Completed'
      ),
    [tasks, currentUserId]
  );

  const assignedTasks = useMemo(() => {
    const scoped = isOwner
      ? tasks
      : tasks.filter(
          (t) => String(t.assignedBy?._id || t.assignedBy) === currentUserId
        );
    return scoped.filter((t) => t.status !== 'Completed');
  }, [tasks, isOwner, currentUserId]);

  const completedTasks = useMemo(
    () => tasks.filter((t) => t.status === 'Completed'),
    [tasks]
  );

  const filteredAssignedTasks = useMemo(() => {
    return assignedTasks.filter((t) => {
      if (statusFilter === 'PENDING' && t.status !== 'Pending') return false;
      if (statusFilter === 'IN PROGRESS' && t.status !== 'In Progress')
        return false;
      if (statusFilter === 'OVERDUE' && !isTaskOverdue(t)) return false;

      if (
        employeeFilter !== 'All' &&
        String(t.assignedTo?._id || t.assignedTo) !== employeeFilter
      ) {
        return false;
      }
      return true;
    });
  }, [assignedTasks, statusFilter, employeeFilter]);

  const selectedTask = useMemo(
    () => tasks.find((t) => t._id === selectedTaskId) || null,
    [tasks, selectedTaskId]
  );

  const minDeadline = useMemo(() => {
    const today = getTodayInput();
    if (givenDate && givenDate > today) return givenDate;
    return today;
  }, [givenDate]);

  const handleOpenCreateModal = () => {
    setModalError('');
    setGivenDate(getTodayInput());
    setIsCreateModalOpen(true);
  };

  const handleCloseCreateModal = () => {
    if (creating) return;
    setIsCreateModalOpen(false);
    setModalError('');
  };

  const handleProjectLeadSelect = (leadId) => {
    setSelectedLeadId(leadId);
    const matched = clientOptions.find((c) => c._id === leadId);
    if (matched) {
      const label = `${matched.company || matched.fullName} (${
        matched.projectType || 'Website'
      })`;
      setProjectName(label);
    }
  };

  const handleAssignTask = async (e) => {
    e.preventDefault();
    setModalError('');

    if (!assignedTo) {
      setModalError('Please select an existing employee.');
      return;
    }
    if (!title.trim()) {
      setModalError('Task title is required.');
      return;
    }
    if (!givenDate || !deadline) {
      setModalError('Given date and task deadline are required.');
      return;
    }

    const todayStr = getTodayInput();
    if (deadline < todayStr) {
      setModalError('Task deadline cannot be in the past.');
      return;
    }
    if (deadline < givenDate) {
      setModalError('Task deadline cannot be earlier than the Given Date.');
      return;
    }

    setCreating(true);
    try {
      const response = await axios.post(TASKS_API_URL, {
        assignedTo,
        clientLead: selectedLeadId || null,
        projectName: projectName.trim(),
        title: title.trim(),
        givenDate,
        deadline,
        adminNote: adminNote.trim(),
      });
      setTasks((prev) => {
        const next = [response.data, ...prev];
        onTasksChanged?.(next);
        return next;
      });
      setAssignedTo('');
      setTitle('');
      setDeadline('');
      setAdminNote('');
      setSelectedLeadId('');
      setProjectName('');
      setIsCreateModalOpen(false);
      setActiveTab('assigned');
    } catch (err) {
      setModalError(err.response?.data?.message || 'Failed to assign task.');
    } finally {
      setCreating(false);
    }
  };

  const handleTaskUpdated = (updatedTask) => {
    setTasks((prev) => {
      const next = prev.map((t) =>
        t._id === updatedTask._id ? updatedTask : t
      );
      onTasksChanged?.(next);
      return next;
    });
  };

  const handleDeleteTask = async (taskId) => {
    try {
      await axios.delete(`${TASKS_API_URL}/${taskId}`);
      setTasks((prev) => {
        const next = prev.filter((t) => t._id !== taskId);
        onTasksChanged?.(next);
        return next;
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete task.');
    }
  };

  const displayedList =
    activeTab === 'mytasks'
      ? myTasks
      : activeTab === 'completed'
        ? completedTasks
        : filteredAssignedTasks;

  return (
    <div className="space-y-5">
      {/* My Tasks | Task Assigned | Task Completed Tabs + Side Refresh */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-2 shadow-xs lg:flex-row lg:items-center lg:justify-between">
        <div className="grid flex-1 grid-cols-1 gap-1.5 sm:grid-cols-3">
          <button
            type="button"
            onClick={() => setActiveTab('mytasks')}
            className={`flex items-center gap-2.5 rounded-lg px-4 py-2.5 text-left transition ${
              activeTab === 'mytasks'
                ? 'border-b-2 border-indigo-600 bg-indigo-50/70 text-slate-900'
                : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
            }`}
          >
            <UserCheck className="h-4 w-4 shrink-0 text-indigo-600" />
            <div>
              <p className="text-sm font-bold">My Tasks ({myTasks.length})</p>
              <p className="text-[11px] text-slate-500">
                Tasks assigned to you
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('assigned')}
            className={`flex items-center gap-2.5 rounded-lg px-4 py-2.5 text-left transition ${
              activeTab === 'assigned'
                ? 'border-b-2 border-indigo-600 bg-indigo-50/70 text-slate-900'
                : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
            }`}
          >
            <UserPlus className="h-4 w-4 shrink-0 text-indigo-600" />
            <div>
              <p className="text-sm font-bold">
                Task Assigned ({assignedTasks.length})
              </p>
              <p className="text-[11px] text-slate-500">
                Create and assign tasks
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('completed')}
            className={`flex items-center gap-2.5 rounded-lg px-4 py-2.5 text-left transition ${
              activeTab === 'completed'
                ? 'border-b-2 border-emerald-600 bg-emerald-50/70 text-slate-900'
                : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
            }`}
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <div>
              <p className="text-sm font-bold">
                Task Completed ({completedTasks.length})
              </p>
              <p className="text-[11px] text-slate-500">
                Completed task list
              </p>
            </div>
          </button>
        </div>

        <button
          type="button"
          onClick={fetchTasksData}
          disabled={loading}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Tasks</span>
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
        >
          {error}
        </div>
      )}

      {/* Filter Bar + Create Task CTA (on Task Assigned tab) */}
      {activeTab === 'assigned' && (
        <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs lg:flex-row lg:items-center">
          <div className="flex flex-wrap items-center gap-1.5">
            {STATUS_FILTERS.map((filterKey) => {
              const isActive = statusFilter === filterKey;
              return (
                <button
                  key={filterKey}
                  type="button"
                  onClick={() => setStatusFilter(filterKey)}
                  className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                    isActive
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {filterKey}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleOpenCreateModal}
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold transition ${theme.primaryBtn}`}
            >
              <Plus className="h-4 w-4" />
              <span>Create Task</span>
            </button>

            <select
              value={employeeFilter}
              onChange={(e) => setEmployeeFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:outline-none"
            >
              <option value="All">All People</option>
              {employees.map((emp) => (
                <option key={emp._id} value={emp._id}>
                  {emp.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* Tasks List View (Click any row to open full Information modal) */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50/90 text-[11px] font-bold tracking-wider text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3.5">Task Title</th>
                <th className="px-4 py-3.5">Client / Project</th>
                <th className="px-4 py-3.5">
                  {activeTab === 'mytasks' ? 'Assigned By' : 'Assigned To'}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {loading ? (
                <tr>
                  <td
                    colSpan={3}
                    className="px-4 py-12 text-center text-sm text-slate-500"
                  >
                    Loading tasks...
                  </td>
                </tr>
              ) : displayedList.length === 0 ? (
                <tr>
                  <td
                    colSpan={3}
                    className="px-4 py-12 text-center text-sm text-slate-500"
                  >
                    {activeTab === 'mytasks'
                      ? 'No pending tasks assigned to you.'
                      : activeTab === 'completed'
                        ? 'No completed tasks yet.'
                        : 'No active tasks match the current filter.'}
                  </td>
                </tr>
              ) : (
                displayedList.map((task) => {
                  return (
                    <tr
                      key={task._id}
                      onClick={() => setSelectedTaskId(task._id)}
                      className="cursor-pointer transition-colors hover:bg-indigo-50/40"
                    >
                      <td className="px-4 py-3.5 font-semibold text-slate-900">
                        {task.title}
                      </td>
                      <td className="px-4 py-3.5 text-slate-600">
                        {task.projectName ? (
                          <span className="inline-flex rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-semibold text-sky-700">
                            {task.projectName}
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap text-slate-700">
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium">
                          <User className="h-3.5 w-3.5 text-slate-400" />
                          {activeTab === 'mytasks'
                            ? task.assignedBy?.name || 'Admin'
                            : task.assignedTo?.name || 'Employee'}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Task Detail Modal (on clicking a row) */}
      {selectedTask && (
        <TaskDetailModal
          key={selectedTask._id}
          task={selectedTask}
          linkedClient={
            leads.find(
              (l) =>
                String(l._id) ===
                String(selectedTask.clientLead?._id || selectedTask.clientLead)
            ) || null
          }
          isAssignee={
            String(selectedTask.assignedTo?._id || selectedTask.assignedTo) ===
            currentUserId
          }
          canDelete={
            isOwner ||
            String(selectedTask.assignedBy?._id || selectedTask.assignedBy) ===
              currentUserId
          }
          onClose={() => setSelectedTaskId(null)}
          onSubmitted={handleTaskUpdated}
          onDelete={handleDeleteTask}
        />
      )}

      {/* CREATE TASK POPUP MODAL */}
      {isCreateModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-task-modal-title"
        >
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <h3
                id="create-task-modal-title"
                className="text-lg font-bold text-slate-900"
              >
                Assign Project Task to Employee
              </h3>
              <button
                type="button"
                onClick={handleCloseCreateModal}
                disabled={creating}
                aria-label="Close modal"
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {modalError && (
              <div
                role="alert"
                className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
              >
                {modalError}
              </div>
            )}

            <form onSubmit={handleAssignTask}>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Select Existing Employee *
                  </label>
                  <select
                    value={assignedTo}
                    onChange={(e) => setAssignedTo(e.target.value)}
                    required
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
                  >
                    <option value="">-- Choose an employee --</option>
                    {employees.map((emp) => (
                      <option key={emp._id} value={emp._id}>
                        {emp.name}
                        {emp.employeeId ? ` (${emp.employeeId})` : ''} —{' '}
                        {emp.designation || emp.role}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Link Existing Client Project
                  </label>
                  <select
                    value={selectedLeadId}
                    onChange={(e) => handleProjectLeadSelect(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
                  >
                    <option value="">-- Optional: Pick an active client --</option>
                    {clientOptions.map((client) => (
                      <option key={client._id} value={client._id}>
                        {client.company || client.fullName} —{' '}
                        {client.projectType || 'Website'}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Project Name
                  </label>
                  <input
                    type="text"
                    value={projectName}
                    onChange={(e) => setProjectName(e.target.value)}
                    placeholder="e.g., Zenith FinTech (Website)"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Task Title *
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                    placeholder="e.g., Complete UI/UX Design & Client Review"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Given Date *
                  </label>
                  <input
                    type="date"
                    value={givenDate}
                    min={getTodayInput()}
                    onChange={(e) => setGivenDate(e.target.value)}
                    required
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Task Deadline *
                  </label>
                  <input
                    type="date"
                    value={deadline}
                    min={minDeadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    required
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="mt-4">
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Task Note / Instructions
                </label>
                <textarea
                  rows={3}
                  value={adminNote}
                  onChange={(e) => setAdminNote(e.target.value)}
                  placeholder="Add project deliverables, requirements, or notes for the employee..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
                />
              </div>

              <div className="mt-5 flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={handleCloseCreateModal}
                  disabled={creating}
                  className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className={`inline-flex items-center gap-2 rounded-xl px-5 py-2 text-sm font-semibold disabled:opacity-60 ${theme.primaryBtn}`}
                >
                  {creating ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <PlusCircle className="h-4 w-4" />
                  )}
                  <span>{creating ? 'Assigning...' : 'Assign Task'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default TasksPage;
