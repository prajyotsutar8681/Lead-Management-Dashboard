import { useState } from 'react';
import axios from 'axios';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Trash2,
  UserCheck,
} from 'lucide-react';
import {
  formatFollowUpDate,
  isDueToday,
  isOverdue,
} from '../utils/dateUtils';
import { API_BASE_URL as API_ROOT } from '../config/api';
import { getTaskProgress } from '../utils/websiteTasks';
import WebsiteChecklistModal from './WebsiteChecklistModal';

const API_BASE_URL = `${API_ROOT}/api/leads`;
const STATUS_OPTIONS = ['New', 'Contacted', 'Qualified', 'Converted', 'Lost'];
const PAGE_SIZE = 6;

const STATUS_SELECT_STYLES = {
  New: 'border-blue-200 bg-blue-50 text-blue-700',
  Contacted: 'border-amber-200 bg-amber-50 text-amber-700',
  Qualified: 'border-violet-200 bg-violet-50 text-violet-700',
  Converted: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  Lost: 'border-rose-200 bg-rose-50 text-rose-700',
};

function FollowUpBadge({ nextFollowUp, status }) {
  if (!nextFollowUp) {
    return <span className="text-sm text-slate-400">—</span>;
  }

  const overdue = isOverdue(nextFollowUp, status);
  const dueToday = isDueToday(nextFollowUp, status);

  let badgeClass = 'border-slate-200 bg-slate-100 text-slate-700';
  if (overdue) {
    badgeClass = 'border-rose-200 bg-rose-50 text-rose-700';
  } else if (dueToday) {
    badgeClass = 'border-amber-200 bg-amber-50 text-amber-700';
  }

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${badgeClass}`}
    >
      {formatFollowUpDate(nextFollowUp)}
    </span>
  );
}

function LeadsTable({
  leads = [],
  currentPage = 1,
  onPageChange,
  onEditLead,
  onDeleteLead,
  onLeadUpdated,
  onGoToClient,
  canDelete = true,
}) {
  const [updatingId, setUpdatingId] = useState(null);
  const [convertingId, setConvertingId] = useState(null);
  const [statusError, setStatusError] = useState(null);
  const [checklistLead, setChecklistLead] = useState(null);

  const totalPages = Math.max(1, Math.ceil(leads.length / PAGE_SIZE));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const startIndex = (safePage - 1) * PAGE_SIZE;
  const paginatedLeads = leads.slice(startIndex, startIndex + PAGE_SIZE);

  const handleStatusChange = async (leadId, newStatus) => {
    setUpdatingId(leadId);
    setStatusError(null);
    try {
      const response = await axios.put(`${API_BASE_URL}/${leadId}`, {
        status: newStatus,
      });
      if (onLeadUpdated && response.data) {
        onLeadUpdated(response.data);
      }
    } catch (err) {
      setStatusError(
        err.response?.data?.message || 'Failed to update lead status.'
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const handleConvertAndTrack = async (lead) => {
    if (lead.status === 'Converted') {
      onGoToClient?.(lead._id);
      return;
    }

    setConvertingId(lead._id);
    setStatusError(null);
    try {
      const response = await axios.put(`${API_BASE_URL}/${lead._id}`, {
        status: 'Converted',
        projectType: lead.projectType || 'Website',
      });
      if (onLeadUpdated && response.data) {
        onLeadUpdated(response.data);
        onGoToClient?.(response.data._id);
      }
    } catch (err) {
      setStatusError(
        err.response?.data?.message || 'Failed to convert lead to client.'
      );
    } finally {
      setConvertingId(null);
    }
  };

  const pageNumbers = Array.from({ length: totalPages }, (_, idx) => idx + 1);

  return (
    <section
      aria-label="Leads directory"
      className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs"
    >
      {statusError && (
        <div
          role="alert"
          className="border-b border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700"
        >
          {statusError}
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
          <thead className="bg-slate-50 text-xs font-semibold tracking-wider text-slate-500 uppercase">
            <tr>
              <th scope="col" className="px-4 py-3.5">Name</th>
              <th scope="col" className="px-4 py-3.5">Company</th>
              <th scope="col" className="px-4 py-3.5">Email</th>
              <th scope="col" className="px-4 py-3.5">Phone</th>
              <th scope="col" className="px-4 py-3.5">Source</th>
              <th scope="col" className="px-4 py-3.5">Status</th>
              <th scope="col" className="px-4 py-3.5">Progress</th>
              <th scope="col" className="px-4 py-3.5">Next Follow-up</th>
              <th scope="col" className="px-4 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {paginatedLeads.length === 0 ? (
              <tr>
                <td
                  colSpan={9}
                  className="px-4 py-12 text-center text-sm text-slate-500"
                >
                  No leads match your current search or filter criteria.
                </td>
              </tr>
            ) : (
              paginatedLeads.map((lead) => {
                const statusStyle =
                  STATUS_SELECT_STYLES[lead.status] ||
                  'border-slate-200 bg-slate-50 text-slate-700';

                return (
                  <tr
                    key={lead._id}
                    className="transition-colors hover:bg-slate-50/75"
                  >
                    <td className="px-4 py-3.5 font-medium whitespace-nowrap text-slate-900">
                      {lead.fullName}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap text-slate-600">
                      {lead.company || '—'}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap text-slate-600">
                      {lead.email}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap text-slate-600">
                      {lead.phone || '—'}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap text-slate-600">
                      <span className="inline-flex rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                        {lead.source}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <select
                        value={lead.status}
                        disabled={updatingId === lead._id}
                        onChange={(e) =>
                          handleStatusChange(lead._id, e.target.value)
                        }
                        aria-label={`Change status for ${lead.fullName}`}
                        className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition focus:ring-2 focus:ring-indigo-500/20 focus:outline-none disabled:opacity-60 ${statusStyle}`}
                      >
                        {STATUS_OPTIONS.map((status) => (
                          <option key={status} value={status}>
                            {status}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3.5 min-w-[210px]">
                      {Array.isArray(lead.tasks) && lead.tasks.length > 0 ? (
                        (() => {
                          const { total, completed, percentage, remainingTitles } =
                            getTaskProgress(lead.tasks);
                          return (
                            <button
                              type="button"
                              onClick={() => setChecklistLead(lead)}
                              title="Click to update Delivery Checklist"
                              className="w-full cursor-pointer rounded-lg border border-slate-200/80 bg-slate-50/70 p-2 text-left transition hover:border-emerald-300 hover:bg-emerald-50/40"
                            >
                              <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                                <span className="text-slate-700">
                                  {completed}/{total} ({percentage}% done)
                                </span>
                                <span className="rounded bg-slate-200/70 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                                  {lead.projectType === 'Mobile Application'
                                    ? 'Mobile App'
                                    : 'Website'}
                                </span>
                              </div>
                              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                                <div
                                  className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                                  style={{ width: `${percentage}%` }}
                                />
                              </div>
                              <p className="mt-1 truncate text-[11px] text-slate-500">
                                {remainingTitles.length === 0
                                  ? 'All 5 steps completed'
                                  : `Left: ${remainingTitles.join(', ')}`}
                              </p>
                            </button>
                          );
                        })()
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <FollowUpBadge
                        nextFollowUp={lead.nextFollowUp}
                        status={lead.status}
                      />
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          disabled={convertingId === lead._id}
                          onClick={() => handleConvertAndTrack(lead)}
                          title={
                            lead.status === 'Converted'
                              ? 'Track client progress on Client page'
                              : 'Convert to Client and track progress'
                          }
                          className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold transition disabled:opacity-60 ${
                            lead.status === 'Converted'
                              ? 'border-sky-200 bg-sky-50 text-sky-700 hover:bg-sky-100'
                              : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          }`}
                        >
                          {lead.status === 'Converted' ? (
                            <>
                              <span>Track Client</span>
                              <ArrowRight className="h-3.5 w-3.5" />
                            </>
                          ) : (
                            <>
                              <UserCheck className="h-3.5 w-3.5" />
                              <span>
                                {convertingId === lead._id
                                  ? 'Converting...'
                                  : 'Convert to Client'}
                              </span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => onEditLead(lead)}
                          title="Edit lead"
                          aria-label={`Edit ${lead.fullName}`}
                          className="rounded-lg p-1.5 text-slate-500 transition hover:bg-indigo-50 hover:text-indigo-600"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => onDeleteLead(lead)}
                            title="Delete lead"
                            aria-label={`Delete ${lead.fullName}`}
                            className="rounded-lg p-1.5 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      {leads.length > 0 && (
        <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-200 bg-slate-50/50 px-4 py-3 sm:flex-row">
          <p className="text-xs text-slate-600">
            Showing <span className="font-semibold text-slate-900">{startIndex + 1}</span> to{' '}
            <span className="font-semibold text-slate-900">
              {Math.min(startIndex + PAGE_SIZE, leads.length)}
            </span>{' '}
            of <span className="font-semibold text-slate-900">{leads.length}</span> leads
          </p>

          <nav
            aria-label="Leads pagination"
            className="inline-flex items-center gap-1"
          >
            <button
              type="button"
              onClick={() => onPageChange(safePage - 1)}
              disabled={safePage === 1}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Previous
            </button>

            {pageNumbers.map((page) => (
              <button
                key={page}
                type="button"
                onClick={() => onPageChange(page)}
                aria-current={page === safePage ? 'page' : undefined}
                className={`min-w-[30px] rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                  page === safePage
                    ? 'border-indigo-600 bg-indigo-600 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {page}
              </button>
            ))}

            <button
              type="button"
              onClick={() => onPageChange(safePage + 1)}
              disabled={safePage === totalPages}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </nav>
        </div>
      )}
      {checklistLead && (
        <WebsiteChecklistModal
          lead={checklistLead}
          onClose={() => setChecklistLead(null)}
          onLeadUpdated={onLeadUpdated}
        />
      )}
    </section>
  );
}

export default LeadsTable;
