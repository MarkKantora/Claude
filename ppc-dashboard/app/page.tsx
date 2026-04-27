'use client';

import { useState, useEffect, useCallback } from 'react';
import KPICard from '@/components/KPICard';
import SpendRevenueChart from '@/components/SpendRevenueChart';
import ConversionsChart from '@/components/ConversionsChart';
import AlertsPanel from '@/components/AlertsPanel';
import CampaignTable from '@/components/CampaignTable';

type Days = 7 | 14 | 30;

interface AccountSummary {
  spend: number;
  revenue: number;
  roas: number;
  conversions: number;
  cpa: number;
  signUps: number;
  clicks: number;
  ctr: number;
  avgCpc: number;
  impressionShare: number;
  daily: { date: string; spend: number; revenue: number; conversions: number; signUps: number }[];
  demo?: boolean;
}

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

interface Alert {
  id: string;
  type: string;
  severity: string;
  message: string;
  detail: string;
  createdAt: string;
}

function usd(v: number) {
  return `$${v.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
}

function pct(v: number) {
  return `${v.toFixed(2)}%`;
}

export default function Dashboard() {
  const [days, setDays] = useState<Days>(30);
  const [metrics, setMetrics] = useState<AccountSummary | null>(null);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const fetchAll = useCallback(async (d: Days) => {
    setLoading(true);
    setError(null);
    try {
      const [metricsRes, campaignsRes, alertsRes] = await Promise.all([
        fetch(`/api/metrics?days=${d}`),
        fetch(`/api/campaigns?days=${d}`),
        fetch('/api/alerts'),
      ]);

      if (!metricsRes.ok) {
        const err = await metricsRes.json();
        throw new Error(err.error || 'Failed to fetch metrics');
      }

      const [m, c, a] = await Promise.all([metricsRes.json(), campaignsRes.json(), alertsRes.json()]);
      setMetrics(m);
      setCampaigns(c);
      setAlerts(a);
      setLastUpdated(new Date());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll(days);
  }, [days, fetchAll]);

  function dismissAlert(id: string) {
    setAlerts((prev) => prev.filter((a) => a.id !== id));
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-white">
      <header className="border-b border-zinc-800 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-lg font-bold text-white">Google Ads Dashboard</h1>
            {lastUpdated && (
              <p className="text-xs text-zinc-600 mt-0.5">
                Updated {lastUpdated.toLocaleTimeString()}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2">
            {([7, 14, 30] as Days[]).map((d) => (
              <button
                key={d}
                onClick={() => setDays(d)}
                className={`px-3 py-1.5 text-sm rounded-lg font-medium transition-colors ${
                  days === d
                    ? 'bg-indigo-600 text-white'
                    : 'bg-zinc-800 text-zinc-400 hover:text-white hover:bg-zinc-700'
                }`}
              >
                {d}d
              </button>
            ))}
            <button
              onClick={() => fetchAll(days)}
              disabled={loading}
              className="ml-2 px-3 py-1.5 text-sm rounded-lg bg-zinc-800 text-zinc-400 hover:text-white hover:bg-zinc-700 disabled:opacity-50 transition-colors"
            >
              {loading ? '...' : '↻ Refresh'}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-6 flex flex-col gap-6">
        {metrics?.demo && (
          <div className="bg-indigo-950/60 border border-indigo-700/40 rounded-xl px-5 py-3 flex items-center gap-3">
            <span className="text-indigo-400 text-lg">🔍</span>
            <div>
              <p className="text-sm text-indigo-300 font-medium">Demo mode — showing sample data</p>
              <p className="text-xs text-indigo-500 mt-0.5">Add your credentials to <code className="bg-indigo-900/40 px-1 rounded">.env.local</code> to connect your real Google Ads account.</p>
            </div>
          </div>
        )}

        {error && (
          <div className="bg-red-950/60 border border-red-800/40 rounded-xl px-5 py-4 text-red-300 text-sm">
            <strong>Error:</strong> {error}
            <p className="text-red-400/70 text-xs mt-1">Check your .env.local and ensure Google Ads API credentials are correct.</p>
          </div>
        )}

        {loading && !metrics ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {Array.from({ length: 10 }).map((_, i) => (
              <div key={i} className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 h-24 animate-pulse" />
            ))}
          </div>
        ) : metrics ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <KPICard label="Spend" value={usd(metrics.spend)} sub={`${days}d total`} invertTrend />
            <KPICard label="Revenue" value={usd(metrics.revenue)} sub={`${days}d total`} />
            <KPICard label="ROAS" value={`${metrics.roas.toFixed(2)}x`} sub="Revenue / Spend" />
            <KPICard label="Conversions" value={metrics.conversions.toFixed(0)} sub={`${days}d total`} />
            <KPICard label="CPA" value={usd(metrics.cpa)} sub="Cost / Conv." invertTrend />
            <KPICard label="Sign-ups" value={metrics.signUps.toFixed(0)} sub={`${days}d total`} />
            <KPICard label="Clicks" value={metrics.clicks.toLocaleString()} sub={`${days}d total`} />
            <KPICard label="CTR" value={pct(metrics.ctr)} />
            <KPICard label="Avg. CPC" value={`$${metrics.avgCpc.toFixed(2)}`} invertTrend />
            <KPICard label="Impression Share" value={pct(metrics.impressionShare)} />
          </div>
        ) : null}

        {metrics && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <SpendRevenueChart data={metrics.daily} />
            <ConversionsChart data={metrics.daily} />
          </div>
        )}

        <AlertsPanel alerts={alerts} onDismiss={dismissAlert} />

        <CampaignTable campaigns={campaigns} />
      </main>
    </div>
  );
}
