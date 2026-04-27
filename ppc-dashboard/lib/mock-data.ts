import { subDays, format } from 'date-fns';
import type { AccountSummary, Campaign } from './google-ads';

function rand(min: number, max: number) {
  return Math.random() * (max - min) + min;
}

function randInt(min: number, max: number) {
  return Math.round(rand(min, max));
}

export function generateMockMetrics(days: number): AccountSummary {
  const daily = Array.from({ length: days }, (_, i) => {
    const date = format(subDays(new Date(), days - 1 - i), 'yyyy-MM-dd');
    const spend = rand(280, 520);
    const conversions = rand(8, 28);
    const signUps = rand(3, 14);
    const revenue = conversions * rand(18, 45);
    const impressions = randInt(18000, 42000);
    const clicks = randInt(400, 900);
    return {
      date,
      spend,
      impressions,
      clicks,
      ctr: (clicks / impressions) * 100,
      avgCpc: spend / clicks,
      conversions,
      revenue,
      cpa: spend / conversions,
      signUps,
      impressionShare: rand(42, 78),
    };
  });

  const totals = daily.reduce(
    (acc, d) => ({
      spend: acc.spend + d.spend,
      revenue: acc.revenue + d.revenue,
      conversions: acc.conversions + d.conversions,
      signUps: acc.signUps + d.signUps,
      clicks: acc.clicks + d.clicks,
      impressions: acc.impressions + d.impressions,
      impressionShare: acc.impressionShare + d.impressionShare,
    }),
    { spend: 0, revenue: 0, conversions: 0, signUps: 0, clicks: 0, impressions: 0, impressionShare: 0 }
  );

  const n = daily.length || 1;
  return {
    spend: totals.spend,
    revenue: totals.revenue,
    roas: totals.revenue / totals.spend,
    conversions: totals.conversions,
    cpa: totals.spend / totals.conversions,
    signUps: totals.signUps,
    clicks: totals.clicks,
    ctr: (totals.clicks / totals.impressions) * 100,
    avgCpc: totals.spend / totals.clicks,
    impressionShare: totals.impressionShare / n,
    daily,
  };
}

export function generateMockCampaigns(): Campaign[] {
  const names = [
    'Brand — Search',
    'Competitors — Search',
    'Generic — Search',
    'Remarketing — Display',
    'YouTube — Awareness',
    'Shopping — All Products',
  ];
  const statuses = ['ENABLED', 'ENABLED', 'ENABLED', 'ENABLED', 'PAUSED', 'ENABLED'];

  return names.map((name, i) => {
    const spend = rand(200, 2400);
    const conversions = rand(4, 60);
    const revenue = conversions * rand(20, 50);
    const impressions = randInt(5000, 80000);
    const clicks = randInt(120, 2000);
    return {
      id: String(i + 1),
      name,
      status: statuses[i],
      spend,
      conversions,
      revenue,
      cpa: spend / conversions,
      roas: revenue / spend,
      ctr: (clicks / impressions) * 100,
      impressions,
      clicks,
    };
  });
}
