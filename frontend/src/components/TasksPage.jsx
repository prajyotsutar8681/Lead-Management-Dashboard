import { useCallback, useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import {
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  Loader2,
  PlusCircle,
  RefreshCw,
  Send,
  Trash2,
  User,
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

const STATUS_BADGE = {
  Pending: 'border-slate-200 bg-slate-100 text-slate-700',
  'In Progress': 'border-amber-200 bg-amber-50 text-amber-700',
  Completed: 'border-emerald-200 bg-emerald-50 text-emerald-700',
};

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
          <span className="font-semibold text-slate-900">Admin Note: </span>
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
          <span>Task progress submitted to Admin!</span>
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

function TasksPage({ user, leads = [] }) {
  const { theme } = useTheme();
  const role = normalizeRole(user?.role);
  const isAdminOrManager = role === 'Owner';

  const [activeTab, setActiveTab] = useState(
    isAdminOrManager ? 'assign' : 'mytasks'
  );
  const [tasks, setTasks] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Assign Task Form state
  const [assignedTo, setAssignedTo] = useState('');
  const [selectedLeadId, setSelectedLeadId] = useState('');
  const [projectName, setProjectName] = useState('');
  const [title, setTitle] = useState('');
  const [givenDate, setGivenDate] = useState(getTodayInput);
  const [deadline, setDeadline] = useState('');
  const [adminNote, setAdminNote] = useState('');
  const [creating, setCreating] = useState(false);

  // Check Progress filters
  const [statusFilter, setStatusFilter] = useState('All');
  const [employeeFilter, setEmployeeFilter] = useState('All');

  const projectOptions = useMemo(() => {
    const convertedFirst = [...leads].sort((a, b) =>
      a.status === 'Converted' && b.status !== 'Converted' ? -1 : 1
    );
    return convertedFirst;
  }, [leads]);

  const fetchTasksData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [tasksRes, empRes] = await Promise.all([
        axios.get(TASKS_API_URL),
        isAdminOrManager
          ? axios.get(`${TASKS_API_URL}/employees`)
          : Promise.resolve({ data: [] }),
      ]);
      setTasks(Array.isArray(tasksRes.data) ? tasksRes.data : []);
      if (isAdminOrManager) {
        setEmployees(Array.isArray(empRes.data) ? empRes.data : []);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load tasks.');
    } finally {
      setLoading(false);
    }
  }, [isAdminOrManager]);

  useEffect(() => {
    fetchTasksData();
  }, [fetchTasksData]);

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
    setError('');
    setSuccessMsg('');

    if (!assignedTo) {
      setError('Please select an existing employee.');
      return;
    }
    if (!title.trim()) {
      setError('Task title is required.');
      return;
    }
    if (!givenDate || !deadline) {
      setError('Given date and task deadline are required.');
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
      setTasks((prev) => [response.data, ...prev]);
      setTitle('');
      setDeadline('');
      setAdminNote('');
      setSelectedLeadId('');
      setProjectName('');
      setSuccessMsg('Task assigned successfully! View it under Check Progress.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to assign task.');
    } finally {
      setCreating(false);
    }
  };

  const handleTaskUpdated = (updatedTask) => {
    setTasks((prev) =>
      prev.map((t) => (t._id === updatedTask._id ? updatedTask : t))
    );
  };

  const handleDeleteTask = async (taskId) => {
    try {
      await axios.delete(`${TASKS_API_URL}/${taskId}`);
      setTasks((prev) => prev.filter((t) => t._id !== taskId));
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete task.');
    }
  };

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (statusFilter !== 'All' && t.status !== statusFilter) return false;
      if (
        employeeFilter !== 'All' &&
        String(t.assignedTo?._id || t.assignedTo) !== employeeFilter
      ) {
        return false;
      }
      return true;
    });
  }, [tasks, statusFilter, employeeFilter]);

  const progressStats = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter((t) => t.status === 'Completed').length;
    const inProgress = tasks.filter((t) => t.status === 'In Progress').length;
    const pending = tasks.filter((t) => t.status === 'Pending').length;
    return { total, completed, inProgress, pending };
  }, [tasks]);

  return (
    <div className="space-y-6">
      <div
        className={`rounded-2xl bg-gradient-to-r ${theme.heroGradient} p-6 text-white shadow-sm sm:p-7`}
      >
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="mb-1.5 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
              <ClipboardList className="h-3.5 w-3.5" />
              <span>{isAdminOrManager ? 'Task Management' : 'My Assigned Tasks'}</span>
            </div>
            <h2 className="text-2xl font-bold tracking-tight">Tasks</h2>
            <p className="mt-1 text-sm text-white/85">
              {isAdminOrManager
                ? 'Assign project tasks to existing employees and track their submitted progress.'
                : 'View tasks assigned to you by Admin, update your progress, and submit notes.'}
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

      {/* Mode Tabs */}
      <div className="flex flex-wrap gap-2">
        {isAdminOrManager ? (
          <>
            <button
              type="button"
              onClick={() => {
                setActiveTab('assign');
                setError('');
              }}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                activeTab === 'assign'
                  ? theme.primaryBtn
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <PlusCircle className="h-4 w-4" />
              <span>Assign Task</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('progress');
                setError('');
              }}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                activeTab === 'progress'
                  ? theme.primaryBtn
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>Check Progress ({tasks.length})</span>
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => setActiveTab('mytasks')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold ${theme.primaryBtn}`}
          >
            <ClipboardList className="h-4 w-4" />
            <span>My Tasks ({tasks.length})</span>
          </button>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
        >
          {error}
        </div>
      )}

      {successMsg && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
          <span>{successMsg}</span>
          <button
            type="button"
            onClick={() => {
              setSuccessMsg('');
              setActiveTab('progress');
            }}
            className="rounded-lg bg-emerald-600 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-700"
          >
            View Progress
          </button>
        </div>
      )}

      {/* ADMIN TAB 1: ASSIGN TASK */}
      {isAdminOrManager && activeTab === 'assign' && (
        <form
          onSubmit={handleAssignTask}
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
        >
          <h3 className="mb-4 text-lg font-bold text-slate-900">
            Assign Project Task to Employee
          </h3>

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

          <div className="mt-5 flex justify-end">
            <button
              type="submit"
              disabled={creating}
              className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold disabled:opacity-60 ${theme.primaryBtn}`}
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
      )}

      {/* ADMIN TAB 2: CHECK PROGRESS */}
      {isAdminOrManager && activeTab === 'progress' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
              <p className="text-xs font-medium text-slate-500 uppercase">Total Tasks</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {progressStats.total}
              </p>
            </div>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 shadow-xs">
              <p className="text-xs font-medium text-emerald-700 uppercase">Completed</p>
              <p className="mt-1 text-2xl font-bold text-emerald-900">
                {progressStats.completed}
              </p>
            </div>
            <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 shadow-xs">
              <p className="text-xs font-medium text-amber-700 uppercase">In Progress</p>
              <p className="mt-1 text-2xl font-bold text-amber-900">
                {progressStats.inProgress}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 shadow-xs">
              <p className="text-xs font-medium text-slate-600 uppercase">Pending</p>
              <p className="mt-1 text-2xl font-bold text-slate-800">
                {progressStats.pending}
              </p>
            </div>
          </div>

          {/* Filters */}
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <select
              value={employeeFilter}
              onChange={(e) => setEmployeeFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:outline-none"
            >
              <option value="All">All Employees</option>
              {employees.map((emp) => (
                <option key={emp._id} value={emp._id}>
                  {emp.name}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:outline-none"
            >
              <option value="All">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option>
            </select>
          </div>

          {filteredTasks.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
              No assigned tasks found yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {filteredTasks.map((task) => (
                <div
                  key={task._id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                          {task.assignedTo?.name || 'Employee'}
                          {task.assignedTo?.employeeId
                            ? ` (${task.assignedTo.employeeId})`
                            : ''}
                        </span>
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
                      <h4 className="mt-2 text-base font-bold text-slate-900">
                        {task.title}
                      </h4>
                    </div>

                    {role === 'Owner' && (
                      <button
                        type="button"
                        onClick={() => handleDeleteTask(task._id)}
                        title="Delete task"
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  <div className="mt-2 flex flex-wrap gap-4 text-xs text-slate-500">
                    <span>Given: {formatDateDisplay(task.givenDate)}</span>
                    <span className="font-medium text-rose-600">
                      Deadline: {formatDateDisplay(task.deadline)}
                    </span>
                  </div>

                  {task.adminNote && (
                    <p className="mt-2.5 text-xs text-slate-600">
                      <span className="font-semibold text-slate-800">
                        Admin Note:{' '}
                      </span>
                      {task.adminNote}
                    </p>
                  )}

                  {/* Progress Bar */}
                  <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50 p-3">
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
              ))}
            </div>
          )}
        </div>
      )}

      {/* EMPLOYEE VIEW: MY TASKS */}
      {!isAdminOrManager && (
        <div className="space-y-4">
          {loading ? (
            <div className="flex h-40 items-center justify-center rounded-2xl border border-slate-200 bg-white text-sm text-slate-500">
              Loading your tasks...
            </div>
          ) : tasks.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
              No tasks have been assigned to you yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              {tasks.map((task) => (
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
    </div>
  );
}

export default TasksPage;
