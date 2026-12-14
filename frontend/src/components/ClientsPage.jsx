import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import {
  Briefcase,
  CheckCircle2,
  Loader2,
  Mail,
  Phone,
  Search,
  Sparkles,
  Trophy,
  User,
  UserCheck,
  X,
} from 'lucide-react';
import { API_BASE_URL } from '../config/api';
import { useTheme } from '../context/ThemeContext';
import { canToggleStage } from '../utils/rbac';
import { buildDefaultTasks, getTaskProgress } from '../utils/websiteTasks';

const LEADS_API_URL = `${API_BASE_URL}/api/leads`;

function getClientUniqueId(client, index) {
  if (client.clientCode) return client.clientCode;
  if (client._id) return `CL-${String(client._id).slice(-4).toUpperCase()}`;
  return `CL-${101 + index}`;
}

function ClientsPage({
  leads = [],
  tasksList = [],
  templates = [],
  currentUser = null,
  highlightedClientId = null,
  onLeadUpdated,
  onGoToLeads,
}) {
  const { theme } = useTheme();
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [selectedClientId, setSelectedClientId] = useState(
    () => highlightedClientId || null
  );
  const [updatingKey, setUpdatingKey] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (highlightedClientId) {
      setSelectedClientId(highlightedClientId);
    }
  }, [highlightedClientId]);

  const clients = useMemo(
    () => leads.filter((lead) => lead.status === 'Converted'),
    [leads]
  );

  // Map client._id -> assigned employee (from client.assignedTo or linked Task)
  const getAssignedEmployee = (client) => {
    if (client.assignedTo?.name) {
      return {
        name: client.assignedTo.name,
        employeeId: client.assignedTo.employeeId || '',
      };
    }
    const linkedTask = tasksList.find(
      (t) => String(t.clientLead?._id || t.clientLead) === String(client._id)
    );
    if (linkedTask?.assignedTo?.name) {
      return {
        name: linkedTask.assignedTo.name,
        employeeId: linkedTask.assignedTo.employeeId || '',
      };
    }
    return null;
  };

  const projectTypes = useMemo(() => {
    const set = new Set(
      clients.map((c) => c.projectType || 'Website').filter((t) => t !== 'None')
    );
    templates.forEach((t) => set.add(t.projectType));
    return ['All', ...Array.from(set)];
  }, [clients, templates]);

  const filteredClients = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return clients.filter((client, idx) => {
      if (
        typeFilter !== 'All' &&
        (client.projectType || 'Website') !== typeFilter
      ) {
        return false;
      }
      if (query) {
        const code = getClientUniqueId(client, idx);
        const emp = getAssignedEmployee(client);
        return [
          code,
          client.fullName,
          client.company,
          client.email,
          client.phone,
          emp?.name || 'Not assigned Yet',
        ].some((val) => (val || '').toLowerCase().includes(query));
      }
      return true;
    });
  }, [clients, searchQuery, typeFilter, tasksList]);

  const stats = useMemo(() => {
    if (clients.length === 0) {
      return { total: 0, avgProgress: 0, completedCount: 0 };
    }
    let pctSum = 0;
    let completedCount = 0;
    clients.forEach((client) => {
      const { percentage, total } = getTaskProgress(client.tasks);
      pctSum += percentage;
      if (total > 0 && percentage === 100) completedCount += 1;
    });
    return {
      total: clients.length,
      avgProgress: Math.round(pctSum / clients.length),
      completedCount,
    };
  }, [clients]);

  const selectedClient = useMemo(
    () => clients.find((c) => c._id === selectedClientId) || null,
    [clients, selectedClientId]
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
        err.response?.data?.message || 'Failed to load stages from Project Stages.'
      );
    } finally {
      setUpdatingKey(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 uppercase">
            <span>Active Clients</span>
            <UserCheck className="h-4 w-4 text-sky-600" />
          </div>
          <p className="mt-2 text-3xl font-bold text-slate-900">{stats.total}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 uppercase">
            <span>Average Completion</span>
            <Sparkles className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 text-3xl font-bold text-slate-900">
            {stats.avgProgress}%
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 uppercase">
            <span>100% Delivered</span>
            <Trophy className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-3xl font-bold text-emerald-700">
            {stats.completedCount}
          </p>
        </div>
      </div>

      {/* Filters & Side Action Button */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by Client ID, name, company, or assigned employee..."
            className="w-full rounded-lg border border-slate-200 py-2 pr-3 pl-9 text-sm text-slate-900 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            id="client-type-filter"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            aria-label="Filter by project type"
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-sky-500 focus:outline-none"
          >
            {projectTypes.map((typeOption) => (
              <option key={typeOption} value={typeOption}>
                {typeOption === 'All' ? 'Project: All' : typeOption}
              </option>
            ))}
          </select>

          {onGoToLeads && (
            <button
              type="button"
              onClick={onGoToLeads}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${theme.primaryBtn}`}
            >
              <span>Convert More Leads</span>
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

      {/* Client List View */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50/90 text-[11px] font-bold tracking-wider text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3.5">Client ID</th>
                <th className="px-4 py-3.5">Client Name</th>
                <th className="px-4 py-3.5">Company</th>
                <th className="px-4 py-3.5">Project Type</th>
                <th className="px-4 py-3.5">Assigned Employee</th>
                <th className="px-4 py-3.5">Progress</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {filteredClients.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-12 text-center text-sm text-slate-500"
                  >
                    No converted clients match your filter yet.
                  </td>
                </tr>
              ) : (
                filteredClients.map((client, idx) => {
                  const uniqueId = getClientUniqueId(client, idx);
                  const assignedEmp = getAssignedEmployee(client);
                  const { total, completed, percentage } = getTaskProgress(
                    client.tasks
                  );
                  const isHighlighted = client._id === highlightedClientId;

                  return (
                    <tr
                      key={client._id}
                      onClick={() => setSelectedClientId(client._id)}
                      className={`cursor-pointer transition-colors hover:bg-indigo-50/40 ${
                        isHighlighted ? 'bg-emerald-50/50' : ''
                      }`}
                    >
                      <td className="px-4 py-3.5 font-mono text-xs font-bold whitespace-nowrap text-sky-700">
                        <span className="rounded-md bg-sky-50 px-2 py-1">
                          {uniqueId}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-semibold whitespace-nowrap text-slate-900">
                        {client.fullName}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap text-slate-600">
                        {client.company || '—'}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                          {client.projectType || 'Website'}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        {assignedEmp ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                            <User className="h-3 w-3" />
                            {assignedEmp.name}
                          </span>
                        ) : (
                          <span className="inline-flex rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
                            Not assigned Yet
                          </span>
                        )}
                      </td>
                      <td className="min-w-[170px] px-4 py-3.5">
                        <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                          <span>
                            {completed}/{total}
                          </span>
                          <span className="text-emerald-700">{percentage}%</span>
                        </div>
                        <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                          <div
                            className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Client Detail Modal (on clicking a row) */}
      {selectedClient && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="client-detail-modal-title"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            {(() => {
              const uniqueId = getClientUniqueId(
                selectedClient,
                clients.findIndex((c) => c._id === selectedClient._id)
              );
              const assignedEmp = getAssignedEmployee(selectedClient);
              const currentUserId = String(
                currentUser?.id || currentUser?._id || ''
              );
              const isAssignedToCurrentUser =
                Boolean(
                  selectedClient.assignedTo &&
                    String(
                      selectedClient.assignedTo._id || selectedClient.assignedTo
                    ) === currentUserId
                ) ||
                tasksList.some(
                  (t) =>
                    String(t.clientLead?._id || t.clientLead) ===
                      String(selectedClient._id) &&
                    String(t.assignedTo?._id || t.assignedTo) === currentUserId
                );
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
                        id="client-detail-modal-title"
                        className="mt-2 text-xl font-bold text-slate-900"
                      >
                        {selectedClient.fullName}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedClientId(null)}
                      aria-label="Close client details"
                      className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>

                  {/* Client Information Grid */}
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
                        {assignedEmp ? (
                          <span className="font-semibold text-indigo-700">
                            {assignedEmp.name}
                            {assignedEmp.employeeId
                              ? ` (${assignedEmp.employeeId})`
                              : ''}
                          </span>
                        ) : (
                          <span className="font-semibold text-amber-700">
                            Not assigned Yet
                          </span>
                        )}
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

                  {/* Interactive Stage Checklist */}
                  {total > 0 ? (
                    <div className="mt-4 space-y-2">
                      {selectedClient.tasks.map((task, idx) => {
                        const isBusy =
                          updatingKey === `${selectedClient._id}-${idx}`;
                        const allowed = canToggleStage(
                          currentUser,
                          selectedClient.projectType || 'Website',
                          task.title,
                          isAssignedToCurrentUser
                        );
                        return (
                          <button
                            key={`${selectedClient._id}-${task.title}-${idx}`}
                            type="button"
                            disabled={Boolean(updatingKey) || !allowed}
                            title={
                              allowed
                                ? 'Click to toggle stage status'
                                : 'You do not have permission to update this stage'
                            }
                            onClick={() => handleToggleStage(selectedClient, idx)}
                            className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-sm transition ${
                              !allowed
                                ? 'cursor-not-allowed border-slate-100 bg-slate-50 text-slate-400 opacity-75'
                                : task.completed
                                  ? 'cursor-pointer border-emerald-200 bg-emerald-50/60 text-slate-500'
                                  : 'cursor-pointer border-slate-200 bg-white text-slate-800 hover:border-slate-300'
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
                            <span className="text-[11px] font-semibold">
                              {!allowed
                                ? 'Restricted'
                                : task.completed
                                  ? 'Done'
                                  : 'Pending'}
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

export default ClientsPage;
