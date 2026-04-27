import { NextRequest, NextResponse } from 'next/server';
import { fetchAccountMetrics } from '@/lib/google-ads';
import { cacheGet, cacheSet } from '@/lib/cache';
import { runAlertChecks } from '@/lib/alerts';
import { generateMockMetrics } from '@/lib/mock-data';

const isDemoMode = !process.env.GOOGLE_ADS_DEVELOPER_TOKEN;

export async function GET(req: NextRequest) {
  const days = Number(req.nextUrl.searchParams.get('days') || 30);

  if (isDemoMode) {
    return NextResponse.json({ ...generateMockMetrics(days), demo: true });
  }

  const cacheKey = `metrics:${days}`;
  const cached = cacheGet(cacheKey);
  if (cached) {
    return NextResponse.json(cached);
  }

  try {
    const [data] = await Promise.all([
      fetchAccountMetrics(days),
      runAlertChecks(),
    ]);
    cacheSet(cacheKey, data, 30 * 60 * 1000);
    return NextResponse.json(data);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
