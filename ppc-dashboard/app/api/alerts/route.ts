import { NextRequest, NextResponse } from 'next/server';
import { getAlerts, resolveAlert } from '@/lib/cache';

export async function GET() {
  const alerts = getAlerts();
  return NextResponse.json(alerts);
}

export async function DELETE(req: NextRequest) {
  const { id } = await req.json();
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });
  resolveAlert(id);
  return NextResponse.json({ ok: true });
}
