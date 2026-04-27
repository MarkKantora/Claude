'use client';

interface KPICardProps {
  label: string;
  value: string;
  sub?: string;
  trend?: number; // positive = good, negative = bad (as %)
  invertTrend?: boolean; // for metrics where down is good (CPA, spend)
}

export default function KPICard({ label, value, sub, trend, invertTrend }: KPICardProps) {
  const isGood = trend !== undefined ? (invertTrend ? trend < 0 : trend > 0) : null;
  const trendColor = isGood === null ? '' : isGood ? 'text-emerald-400' : 'text-red-400';
  const trendSign = trend !== undefined && trend > 0 ? '+' : '';

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 flex flex-col gap-1 min-w-0">
      <span className="text-xs font-medium text-zinc-500 uppercase tracking-wide">{label}</span>
      <span className="text-2xl font-bold text-white truncate">{value}</span>
      <div className="flex items-center gap-2 mt-0.5">
        {sub && <span className="text-xs text-zinc-500">{sub}</span>}
        {trend !== undefined && (
          <span className={`text-xs font-medium ${trendColor}`}>
            {trendSign}{trend.toFixed(1)}% vs prev
          </span>
        )}
      </div>
    </div>
  );
}
