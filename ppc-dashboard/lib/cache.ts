import Database from 'better-sqlite3';
import path from 'path';

const DB_PATH = path.join(process.cwd(), 'cache.db');

let _db: Database.Database | null = null;

function db() {
  if (!_db) {
    _db = new Database(DB_PATH);
    _db.exec(`
      CREATE TABLE IF NOT EXISTS cache (
        key TEXT PRIMARY KEY,
        data TEXT NOT NULL,
        expires_at INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS alerts (
        id TEXT PRIMARY KEY,
        type TEXT NOT NULL,
        severity TEXT NOT NULL,
        message TEXT NOT NULL,
        detail TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        resolved INTEGER NOT NULL DEFAULT 0
      );
    `);
  }
  return _db;
}

export function cacheGet<T>(key: string): T | null {
  const row = db().prepare('SELECT data, expires_at FROM cache WHERE key = ?').get(key) as
    | { data: string; expires_at: number }
    | undefined;
  if (!row) return null;
  if (Date.now() > row.expires_at) {
    db().prepare('DELETE FROM cache WHERE key = ?').run(key);
    return null;
  }
  return JSON.parse(row.data) as T;
}

export function cacheSet<T>(key: string, value: T, ttlMs: number = 30 * 60 * 1000) {
  db()
    .prepare('INSERT OR REPLACE INTO cache (key, data, expires_at) VALUES (?, ?, ?)')
    .run(key, JSON.stringify(value), Date.now() + ttlMs);
}

export function saveAlerts(alerts: { id: string; type: string; severity: string; message: string; detail: string }[]) {
  const insert = db().prepare(
    'INSERT OR IGNORE INTO alerts (id, type, severity, message, detail, created_at) VALUES (?, ?, ?, ?, ?, ?)'
  );
  const tx = db().transaction(() => {
    for (const a of alerts) {
      insert.run(a.id, a.type, a.severity, a.message, a.detail, Date.now());
    }
  });
  tx();
}

export function getAlerts(): {
  id: string;
  type: string;
  severity: string;
  message: string;
  detail: string;
  createdAt: string;
}[] {
  const rows = db()
    .prepare('SELECT * FROM alerts WHERE resolved = 0 ORDER BY created_at DESC LIMIT 50')
    .all() as { id: string; type: string; severity: string; message: string; detail: string; created_at: number }[];
  return rows.map((r) => ({ ...r, createdAt: new Date(r.created_at).toISOString() }));
}

export function resolveAlert(id: string) {
  db().prepare('UPDATE alerts SET resolved = 1 WHERE id = ?').run(id);
}
