'use client';

import { useState } from 'react';

interface Alert {
  id: string;
  type: string;
  severity: string;
  message: string;
  detail: string;
  createdAt: string;
}

interface Props {
  alerts: Alert[];
  onDismiss: (id: string) => void;
}

const ICONS: Record<string, string> = {
  cpa_spike: '⚡',
  roas_drop: '📉',
  campaign_stopped: '⏸',
  budget_pace: '💰',
};

export default function AlertsPanel({ alerts, onDismiss }: Props) {
  const [dismissing, setDismissing] = useState<string | null>(null);

  async function dismiss(id: string) {
    setDismissing(id);
    await fetch('/api/alerts', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    });
    onDismiss(id);
    setDismissing(null);
  }

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
      <h3 className="text-sm font-semibold text-zinc-400 mb-3 uppercase tracking-wide">
        Alerts
        {alerts.length > 0 && (
          <span className="ml-2 bg-red-500 text-white text-xs px-1.5 py-0.5 rounded-full">
            {alerts.length}
          </span>
        )}
      </h3>

      {alerts.length === 0 ? (
        <p className="text-sm text-zinc-600">No active alerts — everything looks good.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {alerts.map((a) => (
            <li
              key={a.id}
              className={`flex items-start justify-between gap-3 rounded-lg px-3 py-2.5 ${
                a.severity === 'critical'
                  ? 'bg-red-950/50 border border-red-800/40'
                  : 'bg-amber-950/40 border border-amber-800/30'
              }`}
            >
              <div className="flex items-start gap-2 min-w-0">
                <span className="text-base mt-0.5 shrink-0">{ICONS[a.type] ?? '⚠️'}</span>
                <div className="min-w-0">
                  <p className={`text-sm font-medium ${a.severity === 'critical' ? 'text-red-300' : 'text-amber-300'}`}>
                    {a.message}
                  </p>
                  <p className="text-xs text-zinc-500 mt-0.5">{a.detail}</p>
                </div>
              </div>
              <button
                onClick={() => dismiss(a.id)}
                disabled={dismissing === a.id}
                className="shrink-0 text-zinc-600 hover:text-zinc-400 text-xs mt-0.5 disabled:opacity-50"
                aria-label="Dismiss"
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
