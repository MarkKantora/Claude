import { GoogleAdsApi } from 'google-ads-api';
import { format, subDays } from 'date-fns';

const client = new GoogleAdsApi({
  client_id: process.env.GOOGLE_ADS_CLIENT_ID!,
  client_secret: process.env.GOOGLE_ADS_CLIENT_SECRET!,
  developer_token: process.env.GOOGLE_ADS_DEVELOPER_TOKEN!,
});

function getCustomer() {
  return client.Customer({
    customer_id: process.env.GOOGLE_ADS_CUSTOMER_ID!,
    refresh_token: process.env.GOOGLE_ADS_REFRESH_TOKEN!,
  });
}

function dateRange(days: number) {
  const end = new Date();
  const start = subDays(end, days - 1);
  return {
    start: format(start, 'yyyy-MM-dd'),
    end: format(end, 'yyyy-MM-dd'),
  };
}

export interface DailyMetrics {
  date: string;
  spend: number;
  impressions: number;
  clicks: number;
  ctr: number;
  avgCpc: number;
  conversions: number;
  revenue: number;
  cpa: number;
  signUps: number;
  impressionShare: number;
}

export interface AccountSummary {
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
  daily: DailyMetrics[];
}

export interface Campaign {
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

export interface AlertData {
  id: string;
  type: string;
  severity: 'warning' | 'critical';
  message: string;
  detail: string;
  createdAt: string;
}

export async function fetchAccountMetrics(days: number = 30): Promise<AccountSummary> {
  const customer = getCustomer();
  const { start, end } = dateRange(days);
  const signUpAction = process.env.GOOGLE_ADS_SIGNUP_CONVERSION_NAME || 'Sign-up';

  const [mainRows, signUpRows] = await Promise.all([
    customer.query(`
      SELECT
        segments.date,
        metrics.cost_micros,
        metrics.impressions,
        metrics.clicks,
        metrics.ctr,
        metrics.average_cpc,
        metrics.conversions,
        metrics.conversions_value,
        metrics.cost_per_conversion,
        metrics.search_impression_share
      FROM customer
      WHERE segments.date BETWEEN '${start}' AND '${end}'
      ORDER BY segments.date ASC
    `),
    customer.query(`
      SELECT
        segments.date,
        segments.conversion_action_name,
        metrics.conversions
      FROM customer
      WHERE segments.date BETWEEN '${start}' AND '${end}'
        AND segments.conversion_action_name = '${signUpAction}'
      ORDER BY segments.date ASC
    `),
  ]);

  const signUpsByDate: Record<string, number> = {};
  for (const row of signUpRows) {
    const date = row.segments?.date ?? '';
    signUpsByDate[date] = (signUpsByDate[date] || 0) + (row.metrics?.conversions ?? 0);
  }

  const daily: DailyMetrics[] = mainRows.map((row) => {
    const date = row.segments?.date ?? '';
    const spend = (row.metrics?.cost_micros ?? 0) / 1_000_000;
    const revenue = row.metrics?.conversions_value ?? 0;
    const conversions = row.metrics?.conversions ?? 0;
    return {
      date,
      spend,
      impressions: row.metrics?.impressions ?? 0,
      clicks: row.metrics?.clicks ?? 0,
      ctr: (row.metrics?.ctr ?? 0) * 100,
      avgCpc: (row.metrics?.average_cpc ?? 0) / 1_000_000,
      conversions,
      revenue,
      cpa: spend > 0 && conversions > 0 ? spend / conversions : 0,
      signUps: signUpsByDate[date] ?? 0,
      impressionShare: (row.metrics?.search_impression_share ?? 0) * 100,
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
    roas: totals.spend > 0 ? totals.revenue / totals.spend : 0,
    conversions: totals.conversions,
    cpa: totals.conversions > 0 ? totals.spend / totals.conversions : 0,
    signUps: totals.signUps,
    clicks: totals.clicks,
    ctr: totals.impressions > 0 ? (totals.clicks / totals.impressions) * 100 : 0,
    avgCpc: totals.clicks > 0 ? totals.spend / totals.clicks : 0,
    impressionShare: totals.impressionShare / n,
    daily,
  };
}

export async function fetchCampaigns(days: number = 30): Promise<Campaign[]> {
  const customer = getCustomer();
  const { start, end } = dateRange(days);

  const rows = await customer.query(`
    SELECT
      campaign.id,
      campaign.name,
      campaign.status,
      metrics.cost_micros,
      metrics.impressions,
      metrics.clicks,
      metrics.ctr,
      metrics.conversions,
      metrics.conversions_value,
      metrics.cost_per_conversion
    FROM campaign
    WHERE segments.date BETWEEN '${start}' AND '${end}'
      AND campaign.status != 'REMOVED'
    ORDER BY metrics.cost_micros DESC
  `);

  const byId: Record<string, Campaign> = {};
  for (const row of rows) {
    const id = String(row.campaign?.id ?? '');
    if (!byId[id]) {
      byId[id] = {
        id,
        name: row.campaign?.name ?? '',
        status: String(row.campaign?.status ?? ''),
        spend: 0,
        conversions: 0,
        revenue: 0,
        cpa: 0,
        roas: 0,
        ctr: 0,
        impressions: 0,
        clicks: 0,
      };
    }
    const c = byId[id];
    c.spend += (row.metrics?.cost_micros ?? 0) / 1_000_000;
    c.conversions += row.metrics?.conversions ?? 0;
    c.revenue += row.metrics?.conversions_value ?? 0;
    c.impressions += row.metrics?.impressions ?? 0;
    c.clicks += row.metrics?.clicks ?? 0;
  }

  return Object.values(byId).map((c) => ({
    ...c,
    cpa: c.conversions > 0 ? c.spend / c.conversions : 0,
    roas: c.spend > 0 ? c.revenue / c.spend : 0,
    ctr: c.impressions > 0 ? (c.clicks / c.impressions) * 100 : 0,
  }));
}

export async function fetchAlertData(): Promise<{
  todaySpend: number;
  todayCpa: number;
  todayRoas: number;
  sevenDayAvgCpa: number;
  sevenDayAvgRoas: number;
  stoppedCampaigns: string[];
}> {
  const customer = getCustomer();
  const today = format(new Date(), 'yyyy-MM-dd');
  const { start: week } = dateRange(7);

  const [todayRows, weekRows, campaignRows] = await Promise.all([
    customer.query(`
      SELECT metrics.cost_micros, metrics.conversions, metrics.conversions_value
      FROM customer
      WHERE segments.date = '${today}'
    `),
    customer.query(`
      SELECT segments.date, metrics.cost_micros, metrics.conversions, metrics.conversions_value
      FROM customer
      WHERE segments.date BETWEEN '${week}' AND '${today}'
    `),
    customer.query(`
      SELECT campaign.name, metrics.impressions
      FROM campaign
      WHERE segments.date = '${today}'
        AND campaign.status = 'ENABLED'
    `),
  ]);

  const todaySpend = (todayRows[0]?.metrics?.cost_micros ?? 0) / 1_000_000;
  const todayConv = todayRows[0]?.metrics?.conversions ?? 0;
  const todayRevenue = todayRows[0]?.metrics?.conversions_value ?? 0;

  const weekSpend = weekRows.reduce((s, r) => s + (r.metrics?.cost_micros ?? 0) / 1_000_000, 0);
  const weekConv = weekRows.reduce((s, r) => s + (r.metrics?.conversions ?? 0), 0);
  const weekRevenue = weekRows.reduce((s, r) => s + (r.metrics?.conversions_value ?? 0), 0);

  const stoppedCampaigns = campaignRows
    .filter((r) => (r.metrics?.impressions ?? 0) === 0)
    .map((r) => r.campaign?.name ?? '');

  return {
    todaySpend,
    todayCpa: todayConv > 0 ? todaySpend / todayConv : 0,
    todayRoas: todaySpend > 0 ? todayRevenue / todaySpend : 0,
    sevenDayAvgCpa: weekConv > 0 ? weekSpend / weekConv : 0,
    sevenDayAvgRoas: weekSpend > 0 ? weekRevenue / weekSpend : 0,
    stoppedCampaigns,
  };
}
