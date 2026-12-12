import { useCallback, useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import {
  Calendar,
  CheckCircle2,
  ClipboardList,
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

const STATUS_FILTERS = ['ALL', 'PENDING', 'IN PROGRESS', 'COMPLETED', 'OVERDUE'];

function EmployeeTaskCard({ task, onSubmitted }) {
  const { theme } = useTheme();
  const [progress, setProgress] = useState(task.progress ?? 0);
  const [employeeNote, setEmployeeNote] = useState(task.employeeNote || '');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSubmit = async (e) => {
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
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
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
          <h3 className="mt-2 text-lg font-bold text-slate-900">
            {task.title}
          </h3>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" />
              Given: {formatDateDisplay(task.givenDate)}
            </span>
            <span className="inline-flex items-center gap-1 font-medium text-rose-600">
              <Clock className="h-3.5 w-3.5" />
              Deadline: {formatDateDisplay(task.deadline)}
            </span>
            {task.assignedBy?.name && (
              <span className="inline-flex items-center gap-1">
                <User className="h-3.5 w-3.5" />
                By: {task.assignedBy.name}
              </span>
            )}
          </div>
        </div>
        <span className="text-lg font-extrabold text-emerald-600">
          {progress}%
        </span>
      </div>

      {task.adminNote && (
        <div className="mt-3 rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700">
          <span className="font-semibold text-slate-900">Task Note: </span>
          {task.adminNote}
        </div>
      )}

      {error && (
        <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
          {error}
        </div>
      )}

      {savedNotice && (
        <div className="mt-3 flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">
          <CheckCircle2 className="h-4 w-4" />
          <span>Task progress submitted!</span>
        </div>
      )}

      <div className="mt-4 space-y-3 border-t border-slate-100 pt-4">
        <div>
          <div className="mb-1.5 flex items-center justify-between text-xs font-semibold text-slate-700">
            <span>Mark Progress</span>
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
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 focus:outline-none"
          />
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="text-[11px] text-slate-400">
            {task.submittedAt
              ? `Last submitted: ${new Date(task.submittedAt).toLocaleString()}`
              : 'Not submitted yet'}
          </span>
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
      </div>
    </form>
  );
}

function TasksPage({ user, leads = [], onTasksChanged }) {
  const { theme } = useTheme();
  const role = normalizeRole(user?.role);
  const isOwner = role === 'Owner';
  const currentUserId = String(user?.id || user?._id || '');

  const [activeTab, setActiveTab] = useState(isOwner ? 'assigned' : 'mytasks');
  const [tasks, setTasks] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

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

  const projectOptions = useMemo(() => {
    return [...leads].sort((a, b) =>
      a.status === 'Converted' && b.status !== 'Converted' ? -1 : 1
    );
  }, [leads]);

  const fetchTasksData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [tasksRes, empRes] = await Promise.all([
        axios.get(TASKS_API_URL),
        axios.get(`${TASKS_API_URL}/employees`),
      ]);
      setTasks(Array.isArray(tasksRes.data) ? tasksRes.data : []);
      onTasksChanged?.(Array.isArray(tasksRes.data) ? tasksRes.data : []);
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
        (t) => String(t.assignedTo?._id || t.assignedTo) === currentUserId
      ),
    [tasks, currentUserId]
  );

  const assignedTasks = useMemo(() => {
    if (isOwner) return tasks;
    return tasks.filter(
      (t) => String(t.assignedBy?._id || t.assignedBy) === currentUserId
    );
  }, [tasks, isOwner, currentUserId]);

  const filteredAssignedTasks = useMemo(() => {
    return assignedTasks.filter((t) => {
      if (statusFilter === 'PENDING' && t.status !== 'Pending') return false;
      if (statusFilter === 'IN PROGRESS' && t.status !== 'In Progress')
        return false;
      if (statusFilter === 'COMPLETED' && t.status !== 'Completed')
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
    const matched = leads.find((l) => l._id === leadId);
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

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div
        className={`rounded-2xl bg-gradient-to-r ${theme.heroGradient} p-6 text-white shadow-sm sm:p-7`}
      >
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="mb-1.5 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
              <ClipboardList className="h-3.5 w-3.5" />
              <span>Task Workspace</span>
            </div>
            <h2 className="text-2xl font-bold tracking-tight">Tasks</h2>
            <p className="mt-1 text-sm text-white/85">
              View tasks assigned to you, or create and assign project tasks to
              team members.
            </p>
          </div>
          <button
            type="button"
            onClick={fetchTasksData}
            disabled={loading}
            className="inline-flex shrink-0 items-center gap-2 self-start rounded-xl bg-white/15 px-4 py-2 text-sm font-semibold text-white backdrop-blur-xs transition hover:bg-white/25 sm:self-auto"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* My Tasks | Task Assigned Tabs (Available in BOTH Admin and Employee login) */}
      <div className="grid grid-cols-2 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xs">
        <button
          type="button"
          onClick={() => setActiveTab('mytasks')}
          className={`flex items-center gap-3 rounded-xl px-4 py-3 text-left transition ${
            activeTab === 'mytasks'
              ? 'border-b-2 border-sky-600 bg-sky-50/70 text-slate-900'
              : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
          }`}
        >
          <UserCheck className="h-5 w-5 shrink-0 text-sky-600" />
          <div>
            <p className="text-sm font-bold">
              My Tasks ({myTasks.length})
            </p>
            <p className="text-xs text-slate-500">Tasks assigned to you</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('assigned')}
          className={`flex items-center gap-3 rounded-xl px-4 py-3 text-left transition ${
            activeTab === 'assigned'
              ? 'border-b-2 border-sky-600 bg-sky-50/70 text-slate-900'
              : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
          }`}
        >
          <UserPlus className="h-5 w-5 shrink-0 text-sky-600" />
          <div>
            <p className="text-sm font-bold">
              Task Assigned ({assignedTasks.length})
            </p>
            <p className="text-xs text-slate-500">Create and assign tasks</p>
          </div>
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

      {/* TAB 1: MY TASKS */}
      {activeTab === 'mytasks' && (
        <div className="space-y-4">
          {loading ? (
            <div className="flex h-40 items-center justify-center rounded-2xl border border-slate-200 bg-white text-sm text-slate-500">
              Loading your tasks...
            </div>
          ) : myTasks.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
              No tasks have been assigned to you yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              {myTasks.map((task) => (
                <EmployeeTaskCard
                  key={task._id}
                  task={task}
                  onSubmitted={handleTaskUpdated}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: TASK ASSIGNED */}
      {activeTab === 'assigned' && (
        <div className="space-y-5">
          {/* Filter Bar + Create Task CTA */}
          <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs lg:flex-row lg:items-center">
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
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold transition ${theme.primaryBtn}`}
              >
                <Plus className="h-4 w-4" />
                <span>Create Task</span>
              </button>

              <select
                value={employeeFilter}
                onChange={(e) => setEmployeeFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:outline-none"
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

          {loading ? (
            <div className="flex h-40 items-center justify-center rounded-2xl border border-slate-200 bg-white text-sm text-slate-500">
              Loading assigned tasks...
            </div>
          ) : filteredAssignedTasks.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
              <p className="text-sm text-slate-500">
                No tasks match the current filter.
              </p>
              <button
                type="button"
                onClick={handleOpenCreateModal}
                className={`mt-4 inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold ${theme.primaryBtn}`}
              >
                <Plus className="h-4 w-4" />
                <span>Create Task</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {filteredAssignedTasks.map((task) => {
                const canDelete =
                  isOwner ||
                  String(task.assignedBy?._id || task.assignedBy) ===
                    currentUserId;
                return (
                  <div
                    key={task._id}
                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h4 className="text-base font-bold text-slate-900">
                          {task.title}
                        </h4>
                        <div className="mt-1.5 flex flex-wrap items-center gap-2">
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
                      </div>

                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => handleDeleteTask(task._id)}
                          title="Delete Task"
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Delete</span>
                        </button>
                      )}
                    </div>

                    <div className="mt-4 divide-y divide-slate-100 text-xs">
                      <div className="flex items-center justify-between py-2">
                        <span className="font-medium text-slate-500">FROM</span>
                        <span className="font-semibold text-slate-900">
                          {task.assignedBy?.name || 'Admin'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between py-2">
                        <span className="font-medium text-slate-500">TO</span>
                        <span className="font-semibold text-slate-900">
                          {task.assignedTo?.name || 'Employee'}
                          {task.assignedTo?.employeeId
                            ? ` (${task.assignedTo.employeeId})`
                            : ''}
                        </span>
                      </div>
                      <div className="flex items-center justify-between py-2">
                        <span className="font-medium text-slate-500">
                          GIVEN DATE
                        </span>
                        <span className="font-semibold text-slate-700">
                          {formatDateDisplay(task.givenDate)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between py-2">
                        <span className="font-medium text-slate-500">
                          DEADLINE
                        </span>
                        <span className="font-semibold text-rose-600">
                          {formatDateDisplay(task.deadline)}
                        </span>
                      </div>
                    </div>

                    {task.adminNote && (
                      <div className="mt-3 rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs text-slate-700">
                        <p className="mb-1 font-semibold text-slate-500 uppercase">
                          Description / Note
                        </p>
                        <p>{task.adminNote}</p>
                      </div>
                    )}

                    {/* Progress Bar */}
                    <div className="mt-3 rounded-xl border border-slate-100 bg-slate-50 p-3">
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span className="text-slate-700">Task Progress</span>
                        <span className="text-emerald-700">
                          {task.progress ?? 0}% completed
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                        <div
                          className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                          style={{ width: `${task.progress ?? 0}%` }}
                        />
                      </div>
                    </div>

                    {/* Employee Submission Details */}
                    <div className="mt-3 rounded-xl border border-emerald-100 bg-emerald-50/40 p-3 text-xs">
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
                            Submitted on:{' '}
                            {new Date(task.submittedAt).toLocaleString()}
                          </p>
                        </>
                      ) : (
                        <p className="mt-1 text-slate-500">
                          Waiting for employee progress submission.
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* CREATE TASK POPUP MODAL (existing Assign Project Task to Employee form) */}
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
                    Link Existing Client / Lead Project
                  </label>
                  <select
                    value={selectedLeadId}
                    onChange={(e) => handleProjectLeadSelect(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
                  >
                    <option value="">-- Optional: Pick a project --</option>
                    {projectOptions.map((lead) => (
                      <option key={lead._id} value={lead._id}>
                        {lead.company || lead.fullName} —{' '}
                        {lead.projectType || 'Website'} ({lead.status})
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
