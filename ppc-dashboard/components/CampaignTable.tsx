'use client';

import { useState } from 'react';

interface Campaign {
  id: string;
  name: string;
  status: string;
  spend: number;
  conversions: number;
  revenue: number;
  cpa: number;
  roas: number;
  ctr: number;
  impressions: number;
  clicks: number;
}

interface Props {
  campaigns: Campaign[];
}

const STATUS_COLORS: Record<string, string> = {
  ENABLED: 'bg-emerald-500/20 text-emerald-400',
  PAUSED: 'bg-zinc-700/50 text-zinc-400',
  REMOVED: 'bg-red-500/20 text-red-400',
};

function usd(v: number) {
  return `$${v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function pct(v: number) {
  return `${v.toFixed(2)}%`;
}

export default function CampaignTable({ campaigns }: Props) {
  const [open, setOpen] = useState(false);
  const [sortKey, setSortKey] = useState<keyof Campaign>('spend');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  function sort(key: keyof Campaign) {
    if (sortKey === key) {
      setSortDir(sortDir === 'desc' ? 'asc' : 'desc');
    } else {
      setSortKey(key);
      setSortDir('desc');
    }
  }

  const sorted = [...campaigns].sort((a, b) => {
    const av = a[sortKey] as number | string;
    const bv = b[sortKey] as number | string;
    if (typeof av === 'string') return sortDir === 'asc' ? av.localeCompare(bv as string) : (bv as string).localeCompare(av);
    return sortDir === 'asc' ? (av - (bv as number)) : ((bv as number) - av);
  });

  const headers: { key: keyof Campaign; label: string }[] = [
    { key: 'name', label: 'Campaign' },
    { key: 'status', label: 'Status' },
    { key: 'spend', label: 'Spend' },
    { key: 'revenue', label: 'Revenue' },
    { key: 'roas', label: 'ROAS' },
    { key: 'conversions', label: 'Conv.' },
    { key: 'cpa', label: 'CPA' },
    { key: 'ctr', label: 'CTR' },
  ];

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
      <button
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between px-5 py-4 text-left hover:bg-zinc-800/50 transition-colors"
      >
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold text-zinc-400 uppercase tracking-wide">Campaigns</h3>
          <span className="text-xs text-zinc-600">({campaigns.length})</span>
        </div>
        <span className="text-zinc-600 text-sm">{open ? '▲' : '▼'}</span>
      </button>

      {open && (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-t border-zinc-800">
                {headers.map((h) => (
                  <th
                    key={h.key}
                    onClick={() => sort(h.key)}
                    className="px-4 py-2.5 text-left text-xs font-medium text-zinc-500 uppercase tracking-wide cursor-pointer hover:text-zinc-300 whitespace-nowrap select-none"
                  >
                    {h.label} {sortKey === h.key ? (sortDir === 'desc' ? '↓' : '↑') : ''}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sorted.map((c, i) => (
                <tr key={c.id} className={`border-t border-zinc-800/60 ${i % 2 === 0 ? '' : 'bg-zinc-800/20'} hover:bg-zinc-800/40 transition-colors`}>
                  <td className="px-4 py-2.5 text-zinc-200 font-medium max-w-xs truncate" title={c.name}>{c.name}</td>
                  <td className="px-4 py-2.5">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[c.status] ?? 'bg-zinc-700 text-zinc-400'}`}>
                      {c.status}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-zinc-300 tabular-nums">{usd(c.spend)}</td>
                  <td className="px-4 py-2.5 text-zinc-300 tabular-nums">{usd(c.revenue)}</td>
                  <td className="px-4 py-2.5 tabular-nums">
                    <span className={c.roas >= 2 ? 'text-emerald-400' : c.roas >= 1 ? 'text-amber-400' : 'text-red-400'}>
                      {c.roas.toFixed(2)}x
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-zinc-300 tabular-nums">{c.conversions.toFixed(1)}</td>
                  <td className="px-4 py-2.5 text-zinc-300 tabular-nums">{usd(c.cpa)}</td>
                  <td className="px-4 py-2.5 text-zinc-300 tabular-nums">{pct(c.ctr)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
