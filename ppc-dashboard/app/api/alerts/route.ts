import { NextRequest, NextResponse } from 'next/server';
import { getAlerts, resolveAlert } from '@/lib/cache';

const isDemoMode = !process.env.GOOGLE_ADS_DEVELOPER_TOKEN;

const DEMO_ALERTS = [
  {
    id: 'demo-cpa-spike',
    type: 'cpa_spike',
    severity: 'critical',
    message: 'CPA is 62% above 7-day average',
    detail: 'Today: $48.20 vs avg $29.70',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'demo-stopped',
    type: 'campaign_stopped',
    severity: 'warning',
    message: 'Campaign stopped delivering',
    detail: '"YouTube — Awareness" has 0 impressions today',
    createdAt: new Date().toISOString(),
  },
];

export async function GET() {
  if (isDemoMode) return NextResponse.json(DEMO_ALERTS);
  const alerts = getAlerts();
  return NextResponse.json(alerts);
}

export async function DELETE(req: NextRequest) {
  const { id } = await req.json();
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });
  resolveAlert(id);
  return NextResponse.json({ ok: true });
}
