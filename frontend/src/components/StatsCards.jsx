import {
  BadgeCheck,
  CheckCircle2,
  PhoneCall,
  Sparkles,
  Users,
  XCircle,
} from 'lucide-react';

const CARD_CONFIG = [
  {
    key: 'total',
    label: 'Total Leads',
    icon: Users,
    cardBg: 'bg-white border-slate-200',
    iconBg: 'bg-slate-100 text-slate-700',
    valueColor: 'text-slate-900',
  },
  {
    key: 'New',
    label: 'New Leads',
    icon: Sparkles,
    cardBg: 'bg-blue-50/60 border-blue-200/80',
    iconBg: 'bg-blue-100 text-blue-600',
    valueColor: 'text-blue-950',
  },
  {
    key: 'Contacted',
    label: 'Contacted Leads',
    icon: PhoneCall,
    cardBg: 'bg-amber-50/60 border-amber-200/80',
    iconBg: 'bg-amber-100 text-amber-600',
    valueColor: 'text-amber-950',
  },
  {
    key: 'Qualified',
    label: 'Qualified Leads',
    icon: BadgeCheck,
    cardBg: 'bg-violet-50/60 border-violet-200/80',
    iconBg: 'bg-violet-100 text-violet-600',
    valueColor: 'text-violet-950',
  },
  {
    key: 'Converted',
    label: 'Converted Leads',
    icon: CheckCircle2,
    cardBg: 'bg-emerald-50/60 border-emerald-200/80',
    iconBg: 'bg-emerald-100 text-emerald-600',
    valueColor: 'text-emerald-950',
  },
  {
    key: 'Lost',
    label: 'Lost Leads',
    icon: XCircle,
    cardBg: 'bg-rose-50/60 border-rose-200/80',
    iconBg: 'bg-rose-100 text-rose-600',
    valueColor: 'text-rose-950',
  },
];

function StatsCards({ leads = [] }) {
  const statusCounts = leads.reduce((acc, lead) => {
    acc[lead.status] = (acc[lead.status] || 0) + 1;
    return acc;
  }, {});

  return (
    <section aria-label="Lead summary statistics">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {CARD_CONFIG.map(({ key, label, icon: Icon, cardBg, iconBg, valueColor }) => {
          const count = key === 'total' ? leads.length : statusCounts[key] || 0;
          return (
            <div
              key={key}
              className={`rounded-xl border p-4 shadow-xs transition-shadow hover:shadow-sm ${cardBg}`}
            >
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-medium tracking-wide text-slate-600 uppercase">
                  {label}
                </span>
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${iconBg}`}>
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <p className={`mt-3 text-3xl font-bold tracking-tight ${valueColor}`}>
                {count}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export default StatsCards;
