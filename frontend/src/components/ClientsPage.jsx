import { useMemo, useState } from 'react';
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
  UserCheck,
} from 'lucide-react';
import { API_BASE_URL } from '../config/api';
import { useTheme } from '../context/ThemeContext';
import { canToggleStage } from '../utils/rbac';
import { buildDefaultTasks, getTaskProgress } from '../utils/websiteTasks';

const LEADS_API_URL = `${API_BASE_URL}/api/leads`;

function ClientsPage({
  leads = [],
  templates = [],
  currentUser = null,
  highlightedClientId = null,
  onLeadUpdated,
  onGoToLeads,
}) {
  const { theme } = useTheme();
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [updatingKey, setUpdatingKey] = useState(null);
  const [error, setError] = useState(null);

  const clients = useMemo(
    () => leads.filter((lead) => lead.status === 'Converted'),
    [leads]
  );

  const projectTypes = useMemo(() => {
    const set = new Set(
      clients.map((c) => c.projectType || 'Website').filter((t) => t !== 'None')
    );
    templates.forEach((t) => set.add(t.projectType));
    return ['All', ...Array.from(set)];
  }, [clients, templates]);

  const filteredClients = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return clients.filter((client) => {
      if (typeFilter !== 'All' && (client.projectType || 'Website') !== typeFilter) {
        return false;
      }
      if (query) {
        return [client.fullName, client.company, client.email, client.phone].some(
          (val) => (val || '').toLowerCase().includes(query)
        );
      }
      return true;
    });
  }, [clients, searchQuery, typeFilter]);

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
          ? matchingTemplate.stages.map((s) => ({ title: s.title, completed: false }))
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
        err.response?.data?.message || 'Failed to load stages from Master.'
      );
    } finally {
      setUpdatingKey(null);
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
              <UserCheck className="h-3.5 w-3.5" />
              <span>Lead-to-Client Delivery</span>
            </div>
            <h2 className="text-2xl font-bold tracking-tight">
              Client Progress Tracker
            </h2>
            <p className="mt-1 text-sm text-white/85">
              Track every converted client through their predefined project
              delivery stages.
            </p>
          </div>
          {onGoToLeads && (
            <button
              type="button"
              onClick={onGoToLeads}
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 shadow-xs transition hover:bg-slate-100"
            >
              <span>Convert More Leads</span>
            </button>
          )}
        </div>
      </div>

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

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search clients by name, company, or email..."
            className="w-full rounded-lg border border-slate-200 py-2 pr-3 pl-9 text-sm text-slate-900 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 focus:outline-none"
          />
        </div>
        <div className="flex items-center gap-2">
          <label htmlFor="client-type-filter" className="text-xs font-semibold text-slate-500">
            Project Type:
          </label>
          <select
            id="client-type-filter"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-sky-500 focus:outline-none"
          >
            {projectTypes.map((typeOption) => (
              <option key={typeOption} value={typeOption}>
                {typeOption}
              </option>
            ))}
          </select>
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

      {filteredClients.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <p className="text-sm font-medium text-slate-600">
            No converted clients match your filter yet.
          </p>
          {onGoToLeads && (
            <button
              type="button"
              onClick={onGoToLeads}
              className={`mt-4 inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold ${theme.primaryBtn}`}
            >
              Go to Leads to Convert One
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {filteredClients.map((client) => {
            const { total, completed, percentage, remainingTitles } =
              getTaskProgress(client.tasks);
            const isHighlighted = client._id === highlightedClientId;

            return (
              <div
                key={client._id}
                className={`rounded-2xl border bg-white p-5 shadow-xs transition-all ${
                  isHighlighted
                    ? 'border-emerald-500 ring-2 ring-emerald-500/30 shadow-md'
                    : 'border-slate-200'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-lg font-bold text-slate-900">
                        {client.fullName}
                      </h3>
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                        Client
                      </span>
                      <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-semibold text-sky-700">
                        {client.projectType || 'Website'}
                      </span>
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                      {client.company && (
                        <span className="inline-flex items-center gap-1">
                          <Briefcase className="h-3.5 w-3.5" />
                          {client.company}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1">
                        <Mail className="h-3.5 w-3.5" />
                        {client.email}
                      </span>
                      {client.phone && (
                        <span className="inline-flex items-center gap-1">
                          <Phone className="h-3.5 w-3.5" />
                          {client.phone}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50/80 p-3.5">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-slate-700">
                      {completed}/{total} stages completed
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
                    {total === 0
                      ? 'No stages assigned yet.'
                      : remainingTitles.length === 0
                        ? 'All stages completed!'
                        : `Remaining: ${remainingTitles.join(', ')}`}
                  </p>
                </div>

                {/* Stage Checklist */}
                {total > 0 ? (
                  <div className="mt-4 space-y-2">
                    {client.tasks.map((task, idx) => {
                      const isBusy = updatingKey === `${client._id}-${idx}`;
                      const allowed = canToggleStage(
                        currentUser,
                        client.projectType || 'Website',
                        task.title
                      );
                      return (
                        <button
                          key={`${client._id}-${task.title}-${idx}`}
                          type="button"
                          disabled={Boolean(updatingKey) || !allowed}
                          title={
                            allowed
                              ? 'Click to toggle stage status'
                              : 'You do not have permission to update this stage'
                          }
                          onClick={() => handleToggleStage(client, idx)}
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
                                task.completed ? 'line-through' : 'font-medium'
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
                      disabled={updatingKey === `${client._id}-sync`}
                      onClick={() => handleLoadMasterStages(client)}
                      className="inline-flex items-center gap-2 rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-semibold text-sky-700 hover:bg-sky-100"
                    >
                      {updatingKey === `${client._id}-sync`
                        ? 'Loading stages...'
                        : 'Load Predefined Project Stages'}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default ClientsPage;
