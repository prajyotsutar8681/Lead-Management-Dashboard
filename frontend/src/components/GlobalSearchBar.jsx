import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarClock,
  ClipboardList,
  Search,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { isDueToday, isOverdue } from '../utils/dateUtils';
import { canAccessPage } from '../utils/rbac';

function GlobalSearchBar({
  user,
  leads = [],
  tasksList = [],
  onSelectResult,
}) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    const handleOutside = (event) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return { groups: [], items: [] };

    const items = [];
    const countsByPage = {
      Clients: 0,
      Leads: 0,
      Tasks: 0,
      'Follow-Ups': 0,
    };

    // 1. Clients (Converted leads)
    if (canAccessPage(user, 'clients')) {
      leads
        .filter((l) => l.status === 'Converted')
        .forEach((client) => {
          const code =
            client.clientCode ||
            `CL-${String(client._id || '').slice(-4).toUpperCase()}`;
          const matched = [
            code,
            client.fullName,
            client.company,
            client.email,
            client.projectType,
          ].some((v) => (v || '').toLowerCase().includes(q));
          if (matched) {
            countsByPage.Clients += 1;
            items.push({
              id: `client-${client._id}`,
              page: 'Clients',
              path: '/clients',
              targetId: client._id,
              targetType: 'client',
              title: client.fullName,
              subtitle: `${code} · ${client.company || 'No company'} · ${
                client.projectType || 'Website'
              }`,
            });
          }
        });
    }

    // 2. Leads (all leads)
    if (canAccessPage(user, 'leads')) {
      leads.forEach((lead) => {
        const matched = [
          lead.fullName,
          lead.company,
          lead.email,
          lead.phone,
          lead.source,
          lead.status,
        ].some((v) => (v || '').toLowerCase().includes(q));
        if (matched) {
          countsByPage.Leads += 1;
          items.push({
            id: `lead-${lead._id}`,
            page: 'Leads',
            path: '/leads',
            targetId: lead._id,
            targetType: 'lead',
            searchValue: lead.fullName,
            title: lead.fullName,
            subtitle: `${lead.company || 'No company'} · ${lead.source} · ${
              lead.status
            }`,
          });
        }
      });
    }

    // 3. Tasks
    tasksList.forEach((task) => {
      const matched = [
        task.title,
        task.projectName,
        task.assignedTo?.name,
        task.assignedBy?.name,
        task.adminNote,
      ].some((v) => (v || '').toLowerCase().includes(q));
      if (matched) {
        countsByPage.Tasks += 1;
        items.push({
          id: `task-${task._id}`,
          page: 'Tasks',
          path: '/tasks',
          targetId: task._id,
          targetType: 'task',
          title: task.title,
          subtitle: `${task.projectName || 'General'} · To: ${
            task.assignedTo?.name || 'Employee'
          } · ${task.status}`,
        });
      }
    });

    // 4. Follow-Ups (Overdue or Due Today)
    if (canAccessPage(user, 'followups')) {
      leads
        .filter(
          (l) =>
            isOverdue(l.nextFollowUp, l.status) ||
            isDueToday(l.nextFollowUp, l.status)
        )
        .forEach((lead) => {
          const matched = [lead.fullName, lead.company, lead.email].some((v) =>
            (v || '').toLowerCase().includes(q)
          );
          if (matched) {
            countsByPage['Follow-Ups'] += 1;
            items.push({
              id: `followup-${lead._id}`,
              page: 'Follow-Ups',
              path: '/follow-ups',
              targetId: lead._id,
              targetType: 'followup',
              title: lead.fullName,
              subtitle: `${lead.company || 'No company'} · ${
                isOverdue(lead.nextFollowUp, lead.status)
                  ? 'Overdue'
                  : 'Due Today'
              }`,
            });
          }
        });
    }

    const groups = Object.entries(countsByPage)
      .filter(([, count]) => count > 0)
      .map(([page, count]) => ({ page, count }));

    return { groups, items: items.slice(0, 10) };
  }, [query, user, leads, tasksList]);

  const iconForPage = (page) => {
    if (page === 'Clients') return <UserCheck className="h-3.5 w-3.5 text-emerald-600" />;
    if (page === 'Tasks') return <ClipboardList className="h-3.5 w-3.5 text-sky-600" />;
    if (page === 'Follow-Ups') return <CalendarClock className="h-3.5 w-3.5 text-amber-600" />;
    return <Users className="h-3.5 w-3.5 text-indigo-600" />;
  };

  return (
    <div ref={containerRef} className="relative w-full max-w-md">
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          placeholder="Search clients, leads, or tasks..."
          aria-label="Global search"
          className="w-full rounded-xl border border-slate-200 bg-slate-50/80 py-2 pr-8 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:bg-white focus:ring-2 focus:ring-sky-500/20 focus:outline-none"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setOpen(false);
            }}
            aria-label="Clear search"
            className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-600"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {open && query.trim() && (
        <div className="absolute left-0 right-0 z-50 mt-2 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
          {searchResults.items.length === 0 ? (
            <div className="px-4 py-6 text-center text-xs text-slate-500">
              No matches found for &ldquo;{query.trim()}&rdquo; across Leads,
              Clients, Tasks, or Follow-Ups.
            </div>
          ) : (
            <>
              {/* Occurrence Summary Strip */}
              <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-100 bg-slate-50 px-3.5 py-2.5">
                <span className="text-[11px] font-semibold text-slate-500">
                  Found:
                </span>
                {searchResults.groups.map((grp) => (
                  <span
                    key={grp.page}
                    className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-700"
                  >
                    {grp.page}:{' '}
                    <span className="text-sky-700">
                      {grp.count} {grp.count === 1 ? 'time' : 'times'}
                    </span>
                  </span>
                ))}
              </div>

              {/* Clickable Recommendations */}
              <div className="max-h-80 divide-y divide-slate-100 overflow-y-auto">
                {searchResults.items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      onSelectResult?.(item);
                    }}
                    className="flex w-full items-start gap-3 px-4 py-2.5 text-left transition hover:bg-sky-50/60"
                  >
                    <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100">
                      {iconForPage(item.page)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-xs font-bold text-slate-900">
                          {item.title}
                        </p>
                        <span className="shrink-0 rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-semibold text-sky-700">
                          {item.page}
                        </span>
                      </div>
                      <p className="truncate text-[11px] text-slate-500">
                        {item.subtitle}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

export default GlobalSearchBar;
