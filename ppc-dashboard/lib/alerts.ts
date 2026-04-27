import { fetchAlertData } from './google-ads';
import { saveAlerts, cacheGet, cacheSet } from './cache';

const CPA_SPIKE_THRESHOLD = Number(process.env.ALERT_CPA_SPIKE_RATIO || 1.5);
const ROAS_DROP_THRESHOLD = Number(process.env.ALERT_ROAS_DROP_RATIO || 0.7);
const BUDGET_PACE_THRESHOLD = Number(process.env.ALERT_BUDGET_PACE_THRESHOLD || 0.9);

// Only run alert checks once per hour
const ALERT_CHECK_INTERVAL = 60 * 60 * 1000;

export async function runAlertChecks() {
  const lastCheck = cacheGet<number>('alerts:last_check');
  if (lastCheck && Date.now() - lastCheck < ALERT_CHECK_INTERVAL) return;

  cacheSet('alerts:last_check', Date.now(), ALERT_CHECK_INTERVAL);

  let data;
  try {
    data = await fetchAlertData();
  } catch {
    return;
  }

  const alerts: { id: string; type: string; severity: 'warning' | 'critical'; message: string; detail: string }[] = [];
  const today = new Date().toISOString().slice(0, 10);

  if (data.sevenDayAvgCpa > 0 && data.todayCpa > data.sevenDayAvgCpa * CPA_SPIKE_THRESHOLD) {
    const pct = Math.round(((data.todayCpa - data.sevenDayAvgCpa) / data.sevenDayAvgCpa) * 100);
    alerts.push({
      id: `cpa-spike-${today}`,
      type: 'cpa_spike',
      severity: 'critical',
      message: `CPA is ${pct}% above 7-day average`,
      detail: `Today: $${data.todayCpa.toFixed(2)} vs avg $${data.sevenDayAvgCpa.toFixed(2)}`,
    });
  }

  if (data.sevenDayAvgRoas > 0 && data.todayRoas < data.sevenDayAvgRoas * ROAS_DROP_THRESHOLD) {
    const pct = Math.round(((data.sevenDayAvgRoas - data.todayRoas) / data.sevenDayAvgRoas) * 100);
    alerts.push({
      id: `roas-drop-${today}`,
      type: 'roas_drop',
      severity: 'critical',
      message: `ROAS dropped ${pct}% below 7-day average`,
      detail: `Today: ${data.todayRoas.toFixed(2)}x vs avg ${data.sevenDayAvgRoas.toFixed(2)}x`,
    });
  }

  for (const name of data.stoppedCampaigns) {
    const slug = name.toLowerCase().replace(/\s+/g, '-').slice(0, 40);
    alerts.push({
      id: `stopped-${slug}-${today}`,
      type: 'campaign_stopped',
      severity: 'warning',
      message: `Campaign stopped delivering`,
      detail: `"${name}" has 0 impressions today`,
    });
  }

  if (alerts.length > 0) {
    saveAlerts(alerts);
    await maybeSendEmail(alerts);
  }
}

async function maybeSendEmail(
  alerts: { severity: string; message: string; detail: string }[]
) {
  const apiKey = process.env.RESEND_API_KEY;
  const toEmail = process.env.ALERT_EMAIL_TO;
  if (!apiKey || !toEmail) return;

  const { Resend } = await import('resend');
  const resend = new Resend(apiKey);

  const lines = alerts.map((a) => `• [${a.severity.toUpperCase()}] ${a.message}\n  ${a.detail}`).join('\n\n');

  await resend.emails.send({
    from: 'PPC Dashboard <alerts@yourdomain.com>',
    to: toEmail,
    subject: `PPC Alert: ${alerts.length} issue${alerts.length > 1 ? 's' : ''} detected`,
    text: `PPC Dashboard Alerts\n\n${lines}`,
  });
}
