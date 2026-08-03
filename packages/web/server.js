// Wild Griffin landing page — static page + signup capture.
//
// One tiny same-origin service:
//   GET  /                -> the landing page (index.html)
//   GET  /api/supporters  -> { count } real supporter total
//   POST /api/signup      -> stores {name,email,role,region}, returns { count }
//
// Postgres is the store (DATABASE_URL). No framework — Node http + pg.

import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import pg from 'pg';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 80;

// Displayed supporter count is real signups plus this baseline. Set
// SUPPORTER_BASELINE=0 for a pure count; a small non-zero value can be used
// deliberately, but it is an explicit, auditable choice — not a hidden fib.
const BASELINE = Number(process.env.SUPPORTER_BASELINE) || 0;

if (!process.env.DATABASE_URL) {
  console.error('FATAL: DATABASE_URL is not set.');
  process.exit(1);
}

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  // Coolify-managed Postgres on the same host speaks plain TCP; enable TLS
  // only when explicitly asked for (e.g. a managed provider).
  ssl: process.env.DATABASE_SSL === 'true' ? { rejectUnauthorized: false } : false,
});

async function migrate() {
  const sql = await readFile(join(__dirname, 'schema.sql'), 'utf8');
  await pool.query(sql);
}

async function supporterCount() {
  const { rows } = await pool.query('SELECT count(*)::int AS n FROM signups');
  return rows[0].n + BASELINE;
}

const ROLES = new Set([
  'Survey nature near me',
  'Manage / operate BNG sites',
  'Bring ecology or consultancy experience',
  'Help build, fund or partner',
]);

// Deliberately permissive — just enough to reject obvious non-addresses.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function send(res, status, body, headers = {}) {
  res.writeHead(status, { 'content-type': 'application/json', ...headers });
  res.end(JSON.stringify(body));
}

async function readJson(req, limitBytes = 16 * 1024) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (c) => {
      raw += c;
      if (raw.length > limitBytes) reject(new Error('payload too large'));
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('invalid json'));
      }
    });
    req.on('error', reject);
  });
}

let indexHtml = '';

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host}`);

    if (req.method === 'GET' && (url.pathname === '/' || url.pathname === '/index.html')) {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      res.end(indexHtml);
      return;
    }

    if (req.method === 'GET' && url.pathname === '/healthz') {
      await pool.query('SELECT 1');
      send(res, 200, { ok: true });
      return;
    }

    if (req.method === 'GET' && url.pathname === '/api/supporters') {
      send(res, 200, { count: await supporterCount() });
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/signup') {
      let payload;
      try {
        payload = await readJson(req);
      } catch (e) {
        send(res, 400, { error: 'bad_request' });
        return;
      }

      const name = String(payload.name || '').trim();
      const email = String(payload.email || '').trim();
      const role = String(payload.role || '').trim();
      const region = String(payload.region || '').trim() || null;

      if (!name || name.length > 200) return send(res, 422, { error: 'invalid_name' });
      if (!EMAIL_RE.test(email) || email.length > 320)
        return send(res, 422, { error: 'invalid_email' });
      if (!ROLES.has(role)) return send(res, 422, { error: 'invalid_role' });
      if (region && region.length > 200) return send(res, 422, { error: 'invalid_region' });

      // Idempotent on email: a repeat submission refreshes the details but
      // does not create a second row, so the count stays truthful.
      await pool.query(
        `INSERT INTO signups (name, email, role, region)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (lower(email))
         DO UPDATE SET name = EXCLUDED.name,
                       role = EXCLUDED.role,
                       region = EXCLUDED.region`,
        [name, email, role, region],
      );

      send(res, 201, { ok: true, count: await supporterCount() });
      return;
    }

    send(res, 404, { error: 'not_found' });
  } catch (err) {
    console.error('request error:', err);
    send(res, 500, { error: 'server_error' });
  }
});

async function start() {
  indexHtml = await readFile(join(__dirname, 'index.html'), 'utf8');
  await migrate();
  server.listen(PORT, () => console.log(`wild-griffin web listening on :${PORT}`));
}

start().catch((err) => {
  console.error('startup failed:', err);
  process.exit(1);
});

// Graceful shutdown so Coolify redeploys don't drop in-flight requests.
for (const sig of ['SIGTERM', 'SIGINT']) {
  process.on(sig, () => {
    server.close(() => pool.end().then(() => process.exit(0)));
  });
}
