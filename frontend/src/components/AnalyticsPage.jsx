import { Award, TrendingUp, Users } from 'lucide-react';
import StatusChart from './StatusChart';
import { useTheme } from '../context/ThemeContext';

function AnalyticsPage({ leads = [], onSelectStatus }) {
  const { theme } = useTheme();
  const total = leads.length;
  const converted = leads.filter((lead) => lead.status === 'Converted').length;
  const qualified = leads.filter((lead) => lead.status === 'Qualified').length;
  const conversionRate =
    total > 0 ? Math.round((converted / total) * 1000) / 10 : 0;

  // Source breakdown
  const sourceCounts = leads.reduce((acc, lead) => {
    const source = lead.source || 'Unknown';
    acc[source] = (acc[source] || 0) + 1;
    return acc;
  }, {});

  const sortedSources = Object.entries(sourceCounts).sort(
    (a, b) => b[1] - a[1]
  );

  return (
    <div className="space-y-6">
      <div
        className={`rounded-2xl bg-gradient-to-r ${theme.heroGradient} p-6 text-white shadow-sm sm:p-8`}
      >
        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
          Pipeline Analytics
        </h2>
        <p className="mt-1 text-sm text-white/85">
          Track conversion performance, qualified volume, and top lead sources.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">
              Conversion Rate
            </span>
            <TrendingUp className={`h-5 w-5 ${theme.accentText}`} />
          </div>
          <p className="mt-2 text-3xl font-bold text-slate-900">
            {conversionRate}%
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {converted} converted out of {total} total leads
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">
              Qualified Pipeline
            </span>
            <Award className="h-5 w-5 text-violet-600" />
          </div>
          <p className="mt-2 text-3xl font-bold text-slate-900">{qualified}</p>
          <p className="mt-1 text-xs text-slate-500">
            Leads ready for closing conversations
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">
              Active Sources
            </span>
            <Users className="h-5 w-5 text-emerald-600" />
          </div>
          <p className="mt-2 text-3xl font-bold text-slate-900">
            {sortedSources.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Distinct acquisition channels tracked
          </p>
        </div>
      </div>

      <StatusChart leads={leads} onSelectStatus={onSelectStatus} />

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <h3 className="text-lg font-semibold text-slate-900">
          Lead Acquisition Sources
        </h3>
        <p className="mb-4 text-sm text-slate-500">
          Share of total leads by channel
        </p>

        {sortedSources.length === 0 ? (
          <p className="text-sm text-slate-500">No source data available yet.</p>
        ) : (
          <div className="space-y-3">
            {sortedSources.map(([source, count]) => {
              const pct = total > 0 ? Math.round((count / total) * 100) : 0;
              return (
                <div key={source} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-slate-700">{source}</span>
                    <span className="text-slate-500">
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full bg-gradient-to-r ${theme.swatch}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

export default AnalyticsPage;
