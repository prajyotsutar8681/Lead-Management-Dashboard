import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const STATUS_META = [
  { status: 'New', color: '#3b82f6', badgeBg: 'bg-blue-50 text-blue-700' },
  { status: 'Contacted', color: '#f59e0b', badgeBg: 'bg-amber-50 text-amber-700' },
  { status: 'Qualified', color: '#8b5cf6', badgeBg: 'bg-violet-50 text-violet-700' },
  { status: 'Converted', color: '#10b981', badgeBg: 'bg-emerald-50 text-emerald-700' },
  { status: 'Lost', color: '#ef4444', badgeBg: 'bg-rose-50 text-rose-700' },
];

function StatusChart({ leads = [], onSelectStatus }) {
  const total = leads.length;

  const chartData = STATUS_META.map(({ status, color, badgeBg }) => {
    const count = leads.filter((lead) => lead.status === status).length;
    const percentage = total > 0 ? Math.round((count / total) * 1000) / 10 : 0;
    return { status, count, percentage, color, badgeBg };
  });

  return (
    <section
      aria-label="Lead status breakdown"
      className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs sm:p-6"
    >
      <div className="mb-5 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Pipeline Status Breakdown
          </h2>
          <p className="text-sm text-slate-500">
            Distribution of all {total} leads across pipeline stages
          </p>
        </div>
      </div>

      <div className="space-y-5">
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              margin={{ top: 10, right: 16, left: -12, bottom: 4 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis
                dataKey="status"
                tick={{ fill: '#475569', fontSize: 12 }}
                axisLine={{ stroke: '#cbd5e1' }}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fill: '#475569', fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: '#f1f5f9' }}
                contentStyle={{
                  borderRadius: '0.5rem',
                  border: '1px solid #e2e8f0',
                  boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                }}
                formatter={(value, _name, item) => [
                  `${value} leads (${item.payload.percentage}%)`,
                  'Count',
                ]}
              />
              <Bar
                dataKey="count"
                radius={[6, 6, 0, 0]}
                maxBarSize={56}
                className={onSelectStatus ? 'cursor-pointer' : ''}
                onClick={(data) => {
                  if (data?.status && onSelectStatus) {
                    onSelectStatus(data.status);
                  }
                }}
              >
                {chartData.map((entry) => (
                  <Cell key={entry.status} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {chartData.map(({ status, count, percentage, color, badgeBg }) => (
            <button
              key={status}
              type="button"
              onClick={() => onSelectStatus?.(status)}
              title={`View ${status} leads`}
              className="min-w-0 cursor-pointer rounded-lg border border-slate-100 bg-slate-50/60 p-3 text-left transition hover:border-slate-300 hover:bg-white hover:shadow-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: color }}
                  />
                  <span className="truncate font-medium text-slate-800">{status}</span>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <span className="font-semibold text-slate-900">{count}</span>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${badgeBg}`}>
                    {percentage}%
                  </span>
                </div>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{ width: `${percentage}%`, backgroundColor: color }}
                />
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

export default StatusChart;
