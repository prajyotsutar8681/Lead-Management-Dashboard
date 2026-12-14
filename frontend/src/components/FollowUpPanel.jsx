import { useState } from 'react';
import axios from 'axios';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import {
  formatFollowUpDate,
  getDaysOverdue,
  isDueToday,
  isOverdue,
} from '../utils/dateUtils';
import { API_BASE_URL as API_ROOT } from '../config/api';

const API_BASE_URL = `${API_ROOT}/api/leads`;

const STATUS_BADGE_CLASSES = {
  New: 'bg-blue-50 text-blue-700 border-blue-200',
  Contacted: 'bg-amber-50 text-amber-700 border-amber-200',
  Qualified: 'bg-violet-50 text-violet-700 border-violet-200',
  Converted: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Lost: 'bg-rose-50 text-rose-700 border-rose-200',
};

function FollowUpPanel({ leads = [], onLeadUpdated }) {
  const [activeTab, setActiveTab] = useState('overdue');
  const [updatingId, setUpdatingId] = useState(null);
  const [actionError, setActionError] = useState(null);

  const overdueLeads = leads.filter((lead) =>
    isOverdue(lead.nextFollowUp, lead.status)
  );
  const todayLeads = leads.filter((lead) =>
    isDueToday(lead.nextFollowUp, lead.status)
  );

  const handleMarkContacted = async (leadId) => {
    setUpdatingId(leadId);
    setActionError(null);
    try {
      const response = await axios.put(`${API_BASE_URL}/${leadId}`, {
        status: 'Contacted',
        nextFollowUp: null,
      });
      if (onLeadUpdated && response.data) {
        onLeadUpdated(response.data);
      }
    } catch (err) {
      setActionError(
        err.response?.data?.message || 'Failed to update lead status.'
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const displayedLeads = activeTab === 'overdue' ? overdueLeads : todayLeads;
  const isOverdueTab = activeTab === 'overdue';

  return (
    <section
      aria-label="Follow-up reminders"
      className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
    >
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Follow-Up Queue
          </h2>
          <p className="text-sm text-slate-500">
            Active leads requiring attention today or overdue
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="mb-4 grid grid-cols-2 gap-2 rounded-lg bg-slate-100 p-1">
        <button
          type="button"
          onClick={() => setActiveTab('overdue')}
          className={`flex items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition ${
            isOverdueTab
              ? 'bg-white text-rose-700 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <AlertTriangle className="h-4 w-4 text-rose-500" />
          <span>Overdue</span>
          <span
            className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
              overdueLeads.length > 0
                ? 'bg-rose-100 text-rose-700'
                : 'bg-slate-200 text-slate-600'
            }`}
          >
            {overdueLeads.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('today')}
          className={`flex items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition ${
            !isOverdueTab
              ? 'bg-white text-blue-700 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <CalendarClock className="h-4 w-4 text-blue-500" />
          <span>Today</span>
          <span
            className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
              todayLeads.length > 0
                ? 'bg-blue-100 text-blue-700'
                : 'bg-slate-200 text-slate-600'
            }`}
          >
            {todayLeads.length}
          </span>
        </button>
      </div>

      {actionError && (
        <div
          role="alert"
          className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700"
        >
          {actionError}
        </div>
      )}

      {/* List */}
      {displayedLeads.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/60 px-4 py-10 text-center">
          <CheckCircle2 className="mb-2 h-8 w-8 text-emerald-500" />
          <p className="text-sm font-medium text-slate-700">
            {isOverdueTab
              ? 'No overdue follow-ups'
              : 'No follow-ups scheduled for today'}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {isOverdueTab
              ? 'All active leads are up to date.'
              : 'Check back tomorrow or review upcoming leads.'}
          </p>
        </div>
      ) : (
        <div className="max-h-72 space-y-2.5 overflow-y-auto pr-1">
          {displayedLeads.map((lead) => {
            const daysLate = isOverdueTab ? getDaysOverdue(lead.nextFollowUp) : 0;
            const isUpdating = updatingId === lead._id;
            const statusClasses =
              STATUS_BADGE_CLASSES[lead.status] ||
              'bg-slate-100 text-slate-700 border-slate-200';

            return (
              <div
                key={lead._id}
                className={`flex flex-col justify-between gap-3 rounded-lg border p-3.5 transition sm:flex-row sm:items-center ${
                  isOverdueTab
                    ? 'border-rose-200/80 bg-rose-50/40'
                    : 'border-blue-200/80 bg-blue-50/40'
                }`}
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="truncate font-semibold text-slate-900">
                      {lead.fullName}
                    </span>
                    <span
                      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${statusClasses}`}
                    >
                      {lead.status}
                    </span>
                    {isOverdueTab && (
                      <span className="inline-flex items-center rounded-full bg-rose-100 px-2 py-0.5 text-xs font-semibold text-rose-700">
                        {daysLate} {daysLate === 1 ? 'day' : 'days'} overdue
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                    {lead.company && <span>{lead.company}</span>}
                    <span className="text-slate-400">•</span>
                    <span>
                      Follow-up: {formatFollowUpDate(lead.nextFollowUp)}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleMarkContacted(lead._id)}
                  disabled={isUpdating}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs transition hover:border-amber-300 hover:bg-amber-50 hover:text-amber-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isUpdating ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Updating...
                    </>
                  ) : (
                    'Mark Contacted'
                  )}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default FollowUpPanel;
