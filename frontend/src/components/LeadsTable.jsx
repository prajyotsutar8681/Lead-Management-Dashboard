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
import { API_BASE_URL as API_ROOT } from '../config/api';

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
      className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs"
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
          <thead className="bg-slate-50/90 text-[11px] font-bold tracking-wider text-slate-500 uppercase">
            <tr>
              <th scope="col" className="px-4 py-3.5">Name</th>
              <th scope="col" className="px-4 py-3.5">Company</th>
              <th scope="col" className="px-4 py-3.5">Source</th>
              <th scope="col" className="px-4 py-3.5">Status</th>
              <th scope="col" className="px-4 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {paginatedLeads.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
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
                    className="transition-colors hover:bg-indigo-50/35"
                  >
                    <td className="px-4 py-3.5 font-medium whitespace-nowrap text-slate-900">
                      {lead.fullName}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap text-slate-600">
                      {lead.company || '—'}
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
    </section>
  );
}

export default LeadsTable;
