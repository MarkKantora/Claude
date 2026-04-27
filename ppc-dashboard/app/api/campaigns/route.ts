import { NextRequest, NextResponse } from 'next/server';
import { fetchCampaigns } from '@/lib/google-ads';
import { cacheGet, cacheSet } from '@/lib/cache';

export async function GET(req: NextRequest) {
  const days = Number(req.nextUrl.searchParams.get('days') || 30);
  const cacheKey = `campaigns:${days}`;

  const cached = cacheGet(cacheKey);
  if (cached) {
    return NextResponse.json(cached);
  }

  try {
    const data = await fetchCampaigns(days);
    cacheSet(cacheKey, data, 30 * 60 * 1000);
    return NextResponse.json(data);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
