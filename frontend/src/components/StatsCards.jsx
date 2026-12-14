import {
  BadgeCheck,
  CheckCircle2,
  PhoneCall,
  Sparkles,
  Trophy,
  Users,
  XCircle,
} from 'lucide-react';

const CARD_CONFIG = [
  {
    key: 'total',
    filterStatus: 'All',
    label: 'Total Leads',
    icon: Users,
    cardBg: 'bg-white border-slate-200 hover:border-slate-300',
    iconBg: 'bg-slate-100 text-slate-700',
    valueColor: 'text-slate-900',
  },
  {
    key: 'New',
    filterStatus: 'New',
    label: 'New Leads',
    icon: Sparkles,
    cardBg: 'bg-blue-50/60 border-blue-200/80 hover:border-blue-300',
    iconBg: 'bg-blue-100 text-blue-600',
    valueColor: 'text-blue-950',
  },
  {
    key: 'Contacted',
    filterStatus: 'Contacted',
    label: 'Contacted Leads',
    icon: PhoneCall,
    cardBg: 'bg-amber-50/60 border-amber-200/80 hover:border-amber-300',
    iconBg: 'bg-amber-100 text-amber-600',
    valueColor: 'text-amber-950',
  },
  {
    key: 'Qualified',
    filterStatus: 'Qualified',
    label: 'Qualified Leads',
    icon: BadgeCheck,
    cardBg: 'bg-violet-50/60 border-violet-200/80 hover:border-violet-300',
    iconBg: 'bg-violet-100 text-violet-600',
    valueColor: 'text-violet-950',
  },
  {
    key: 'Converted',
    filterStatus: 'Converted',
    label: 'Converted Leads',
    icon: CheckCircle2,
    cardBg: 'bg-emerald-50/60 border-emerald-200/80 hover:border-emerald-300',
    iconBg: 'bg-emerald-100 text-emerald-600',
    valueColor: 'text-emerald-950',
  },
  {
    key: 'successfulClients',
    filterStatus: 'Converted',
    label: 'Successful Clients',
    icon: Trophy,
    cardBg: 'bg-teal-50/70 border-teal-200/80 hover:border-teal-300',
    iconBg: 'bg-teal-100 text-teal-700',
    valueColor: 'text-teal-950',
  },
  {
    key: 'Lost',
    filterStatus: 'Lost',
    label: 'Lost Leads',
    icon: XCircle,
    cardBg: 'bg-rose-50/60 border-rose-200/80 hover:border-rose-300',
    iconBg: 'bg-rose-100 text-rose-600',
    valueColor: 'text-rose-950',
  },
];

function StatsCards({ leads = [], onSelectStatus }) {
  const statusCounts = leads.reduce((acc, lead) => {
    acc[lead.status] = (acc[lead.status] || 0) + 1;
    return acc;
  }, {});

  const totalLeads = leads.length;
  const convertedCount = statusCounts.Converted || 0;
  const winRate =
    totalLeads > 0 ? Math.round((convertedCount / totalLeads) * 1000) / 10 : 0;

  return (
    <section aria-label="Lead summary statistics">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-12">
        {CARD_CONFIG.map(
          (
            {
              key,
              filterStatus,
              label,
              icon: Icon,
              cardBg,
              iconBg,
              valueColor,
            },
            index
          ) => {
            const count =
              key === 'total'
                ? totalLeads
                : key === 'successfulClients'
                  ? convertedCount
                  : statusCounts[key] || 0;

            const desktopSpanClass =
              index < 4 ? 'lg:col-span-3' : 'lg:col-span-4';

            return (
              <button
                key={key}
                type="button"
                onClick={() => onSelectStatus?.(filterStatus)}
                title={`View ${label.toLowerCase()}`}
                className={`cursor-pointer rounded-2xl border p-4.5 text-left shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${cardBg} ${desktopSpanClass} ${
                  index === 6 ? 'sm:col-span-2 lg:col-span-4' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-medium tracking-wide text-slate-600 uppercase">
                    {label}
                  </span>
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${iconBg}`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                </div>
                <div className="mt-3 flex items-baseline justify-between gap-2">
                  <p className={`text-3xl font-extrabold tracking-tight tabular-nums ${valueColor}`}>
                    {count}
                  </p>
                  {key === 'successfulClients' && (
                    <span className="rounded-full bg-teal-100 px-2 py-0.5 text-xs font-semibold text-teal-800">
                      {winRate}% win rate
                    </span>
                  )}
                </div>
              </button>
            );
          }
        )}
      </div>
    </section>
  );
}

export default StatsCards;
