#!/usr/bin/env node
/**
 * One-time script to get your Google Ads OAuth2 refresh token.
 * Run: node scripts/get-token.js
 */

const http = require('http');
const { execSync } = require('child_process');

const CLIENT_ID = process.env.GOOGLE_ADS_CLIENT_ID;
const CLIENT_SECRET = process.env.GOOGLE_ADS_CLIENT_SECRET;

if (!CLIENT_ID || !CLIENT_SECRET) {
  console.error('Set GOOGLE_ADS_CLIENT_ID and GOOGLE_ADS_CLIENT_SECRET in your environment first.');
  process.exit(1);
}

const REDIRECT_URI = 'http://localhost:3001/callback';
const SCOPES = 'https://www.googleapis.com/auth/adwords';

const authUrl =
  `https://accounts.google.com/o/oauth2/v2/auth` +
  `?client_id=${CLIENT_ID}` +
  `&redirect_uri=${encodeURIComponent(REDIRECT_URI)}` +
  `&response_type=code` +
  `&scope=${encodeURIComponent(SCOPES)}` +
  `&access_type=offline` +
  `&prompt=consent`;

console.log('\nOpening browser for Google OAuth...');
console.log('If it does not open automatically, visit:\n', authUrl, '\n');

try {
  const cmd = process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'start' : 'xdg-open';
  execSync(`${cmd} "${authUrl}"`);
} catch {}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost:3001');
  const code = url.searchParams.get('code');
  if (!code) {
    res.end('No code found.');
    return;
  }

  res.end('<h2>Done! Check your terminal for the refresh token.</h2>');
  server.close();

  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: CLIENT_ID,
      client_secret: CLIENT_SECRET,
      redirect_uri: REDIRECT_URI,
      grant_type: 'authorization_code',
    }),
  });

  const token = await tokenRes.json();

  if (token.refresh_token) {
    console.log('\n✓ Add this to your .env.local:\n');
    console.log(`GOOGLE_ADS_REFRESH_TOKEN=${token.refresh_token}\n`);
  } else {
    console.error('Failed to get refresh token:', token);
  }
});

server.listen(3001, () => {
  console.log('Waiting for OAuth callback on http://localhost:3001 ...');
});
