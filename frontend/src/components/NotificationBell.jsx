import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  CalendarClock,
  ClipboardList,
  Sparkles,
  UserCheck,
} from 'lucide-react';

function NotificationBell({
  notifications = [],
  totalCount = 0,
  onSelectNotification,
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const iconForType = (type) => {
    if (type === 'task') {
      return <ClipboardList className="h-4 w-4 text-sky-600" />;
    }
    if (type === 'overdue') {
      return <AlertTriangle className="h-4 w-4 text-rose-600" />;
    }
    if (type === 'today') {
      return <CalendarClock className="h-4 w-4 text-amber-600" />;
    }
    if (type === 'client') {
      return <UserCheck className="h-4 w-4 text-emerald-600" />;
    }
    return <Sparkles className="h-4 w-4 text-indigo-600" />;
  };

  const bgForType = (type) => {
    if (type === 'task') return 'bg-sky-50';
    if (type === 'overdue') return 'bg-rose-50';
    if (type === 'today') return 'bg-amber-50';
    if (type === 'client') return 'bg-emerald-50';
    return 'bg-indigo-50';
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Notifications"
        aria-expanded={open}
        className="relative inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-2 text-slate-700 shadow-xs transition hover:bg-slate-50"
      >
        <Bell className="h-4 w-4" />
        {totalCount > 0 && (
          <span className="absolute -top-1.5 -right-1.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white shadow-xs">
            {totalCount > 99 ? '99+' : totalCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-80 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl sm:w-96">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Notifications
              </h3>
              <p className="text-[11px] text-slate-500">
                {totalCount > 0
                  ? `${totalCount} active item${totalCount === 1 ? '' : 's'} needing attention`
                  : 'You are all caught up'}
              </p>
            </div>
            {totalCount > 0 && (
              <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700">
                {totalCount} active
              </span>
            )}
          </div>

          <div className="max-h-80 divide-y divide-slate-100 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="px-4 py-8 text-center text-xs text-slate-500">
                No pending tasks or overdue follow-ups right now.
              </div>
            ) : (
              notifications.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    onSelectNotification?.(item);
                  }}
                  className="flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-slate-50"
                >
                  <div
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${bgForType(
                      item.type
                    )}`}
                  >
                    {iconForType(item.type)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-xs font-bold text-slate-900">
                        {item.title}
                      </p>
                      {item.count !== undefined && (
                        <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                          {item.count}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      {item.subtitle}
                    </p>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default NotificationBell;
