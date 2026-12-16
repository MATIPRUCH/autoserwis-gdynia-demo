import http from 'node:http';
import crypto from 'node:crypto';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const DEFAULT_DB_PATH = 'd:/VIBECODE WORK/db/autoserwis_gdynia.db';
const MAX_BODY_BYTES = 16 * 1024; // 16 KB strict payload cap
const MAX_RATE_BUCKETS = 2000;
const LOCALHOST_ORIGIN_RE = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d{1,5})?$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const SLUG_RE = /^[a-z0-9-]{2,64}$/;
const PHONE_RE = /^\+?[0-9\s()-]{7,24}$/;
const CLIENT_NAME_RE = /^[\p{L}\p{M}][\p{L}\p{M}\s.-]{1,79}$/u;
const CAR_MODEL_RE = /^[\p{L}\p{N}\s.,/()-]{2,80}$/u;

/**
 * Strips ASCII control characters and HTML-unsafe characters to prevent stored XSS/injection.
 */
function sanitizeText(value) {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/[<>"'`&]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Masks full client names for public queue display (e.g. "Tomasz Kowalski" -> "Tomasz K.").
 */
function formatClientDisplay(fullName) {
  const parts = String(fullName || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'Klient';
  if (parts.length === 1) return parts[0];
  return `${parts[0]} ${parts[parts.length - 1].charAt(0)}.`;
}

/**
 * Returns today's YYYY-MM-DD calendar date in Europe/Warsaw timezone.
 */
function getWarsawTodayIso() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Warsaw',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

/**
 * Validates YYYY-MM-DD date string is a valid calendar date not in the past (Europe/Warsaw).
 */
function isValidBookingDate(dateStr) {
  if (!DATE_RE.test(dateStr)) return false;
  const [year, month, day] = dateStr.split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (
    Number.isNaN(parsed.getTime()) ||
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    return false;
  }

  const [ty, tm, td] = getWarsawTodayIso().split('-').map(Number);
  const todayUtc = Date.UTC(ty, tm - 1, td);
  const maxUtc = todayUtc + 365 * 24 * 60 * 60 * 1000;
  return parsed.getTime() >= todayUtc && parsed.getTime() <= maxUtc;
}

/**
 * Sliding-window in-memory IP rate limiter bounded at MAX_RATE_BUCKETS entries.
 */
function createRateLimiter({ windowMs, maxHits }) {
  const buckets = new Map();
  let lastPrune = Date.now();

  return function isAllowed(ip) {
    const now = Date.now();
    if (now - lastPrune > windowMs || buckets.size >= MAX_RATE_BUCKETS) {
      for (const [key, entry] of buckets.entries()) {
        if (now - entry.windowStart >= windowMs) {
          buckets.delete(key);
        }
      }
      lastPrune = now;
    }

    const existing = buckets.get(ip);
    if (!existing || now - existing.windowStart >= windowMs) {
      if (!existing && buckets.size >= MAX_RATE_BUCKETS) {
        const oldestKey = buckets.keys().next().value;
        if (oldestKey !== undefined) buckets.delete(oldestKey);
      }
      buckets.set(ip, { windowStart: now, count: 1 });
      return { allowed: true, retryAfterSec: 0 };
    }

    if (existing.count >= maxHits) {
      const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - existing.windowStart)) / 1000));
      return { allowed: false, retryAfterSec };
    }

    existing.count += 1;
    return { allowed: true, retryAfterSec: 0 };
  };
}

/**
 * Reads request body safely enforcing MAX_BODY_BYTES limit.
 */
function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const contentLengthHeader = req.headers['content-length'];
    if (contentLengthHeader) {
      const declared = Number(contentLengthHeader);
      if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) {
        reject(Object.assign(new Error('Payload too large'), { status: 413 }));
        return;
      }
    }

    let totalBytes = 0;
    const chunks = [];

    req.on('data', (chunk) => {
      totalBytes += chunk.length;
      if (totalBytes > MAX_BODY_BYTES) {
        req.destroy();
        reject(Object.assign(new Error('Payload too large'), { status: 413 }));
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        if (!raw.trim()) {
          reject(Object.assign(new Error('Empty JSON body'), { status: 400 }));
          return;
        }
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          reject(Object.assign(new Error('JSON body must be an object'), { status: 400 }));
          return;
        }
        resolve(parsed);
      } catch {
        reject(Object.assign(new Error('Malformed JSON payload'), { status: 400 }));
      }
    });

    req.on('error', () => {
      reject(Object.assign(new Error('Request stream error'), { status: 400 }));
    });
  });
}

function applySecurityHeaders(res, origin) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'none'; frame-ancestors 'none'; base-uri 'none'"
  );
  res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');

  if (origin && LOCALHOST_ORIGIN_RE.test(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  }
}

function sendJson(res, statusCode, payload, extraHeaders = {}) {
  if (res.writableEnded) return;
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    ...extraHeaders,
  });
  res.end(body);
}

/**
 * Creates the hardened AutoSerwis Pro Gdynia HTTP + SQLite API server.
 */
export function createAppServer({ dbPath = process.env.DB_PATH || DEFAULT_DB_PATH } = {}) {
  const resolvedDbPath = path.resolve(dbPath);
  const db = new DatabaseSync(resolvedDbPath);
  db.exec('PRAGMA busy_timeout = 5000;');
  db.exec('PRAGMA foreign_keys = ON;');

  const stmtListServices = db.prepare(
    `SELECT id, slug, category, name_pl, name_ru, name_en, duration_min, price_from_pln, warranty_months
     FROM services
     ORDER BY id ASC`
  );
  const stmtValidSlugs = db.prepare('SELECT slug FROM services');
  const stmtListBookings = db.prepare(
    `SELECT booking_code, client_name, service_slug, status
     FROM bookings
     ORDER BY id DESC
     LIMIT 12`
  );
  const stmtInsertBooking = db.prepare(
    `INSERT INTO bookings (booking_code, client_name, phone, car_model, service_slug, preferred_date, notes, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const stmtCountServices = db.prepare('SELECT COUNT(*) AS count FROM services');

  const readLimiter = createRateLimiter({ windowMs: 60_000, maxHits: 120 });
  const writeLimiter = createRateLimiter({ windowMs: 60_000, maxHits: 15 });

  const server = http.createServer(async (req, res) => {
    try {
      const origin = req.headers.origin;
      applySecurityHeaders(res, origin);

      if (origin && !LOCALHOST_ORIGIN_RE.test(origin)) {
        sendJson(res, 403, { ok: false, error: 'Origin not allowed' });
        return;
      }

      if (req.method === 'OPTIONS') {
        res.writeHead(204);
        res.end();
        return;
      }

      const clientIp = req.socket.remoteAddress || 'unknown';
      let pathname = '/';
      try {
        const parsedUrl = new URL(req.url || '/', 'http://127.0.0.1');
        pathname = parsedUrl.pathname;
      } catch {
        sendJson(res, 400, { ok: false, error: 'Malformed request URL' });
        return;
      }

      if (req.method === 'GET' && pathname === '/api/health') {
        const rate = readLimiter(clientIp);
        if (!rate.allowed) {
          sendJson(res, 429, { ok: false, error: 'Too many requests' }, { 'Retry-After': String(rate.retryAfterSec) });
          return;
        }

        const row = stmtCountServices.get();
        sendJson(res, 200, {
          ok: true,
          service: 'autoserwis-gdynia-api',
          db: 'connected',
          servicesCount: Number(row?.count ?? 0),
          timestamp: new Date().toISOString(),
        });
        return;
      }

      if (req.method === 'GET' && pathname === '/api/services') {
        const rate = readLimiter(clientIp);
        if (!rate.allowed) {
          sendJson(res, 429, { ok: false, error: 'Too many requests' }, { 'Retry-After': String(rate.retryAfterSec) });
          return;
        }

        const services = stmtListServices.all();
        sendJson(res, 200, { ok: true, services });
        return;
      }

      if (req.method === 'GET' && pathname === '/api/bookings') {
        const rate = readLimiter(clientIp);
        if (!rate.allowed) {
          sendJson(res, 429, { ok: false, error: 'Too many requests' }, { 'Retry-After': String(rate.retryAfterSec) });
          return;
        }

        const rows = stmtListBookings.all();
        const bookings = rows.map((row) => ({
          booking_code: row.booking_code,
          client_display: formatClientDisplay(row.client_name),
          service_slug: row.service_slug,
          status: row.status,
        }));
        sendJson(res, 200, { ok: true, bookings }, { 'Cache-Control': 'no-store' });
        return;
      }

      if (req.method === 'POST' && pathname === '/api/bookings') {
        const rate = writeLimiter(clientIp);
        if (!rate.allowed) {
          sendJson(res, 429, { ok: false, error: 'Too many booking attempts' }, { 'Retry-After': String(rate.retryAfterSec) });
          return;
        }

        const contentType = String(req.headers['content-type'] || '').toLowerCase();
        if (!contentType.startsWith('application/json')) {
          sendJson(res, 415, { ok: false, error: 'Content-Type must be application/json' });
          return;
        }

        let body;
        try {
          body = await readJsonBody(req);
        } catch (err) {
          sendJson(res, err.status || 400, { ok: false, error: err.message || 'Invalid body' });
          return;
        }

        const clientName = sanitizeText(body.client_name);
        const phone = sanitizeText(body.phone);
        const carModel = sanitizeText(body.car_model);
        const rawServiceSlug = sanitizeText(body.service_slug);
        const preferredDate = sanitizeText(body.preferred_date);
        const notes = sanitizeText(body.notes || '');

        const fieldErrors = {};

        if (!CLIENT_NAME_RE.test(clientName)) {
          fieldErrors.client_name = 'Invalid client_name (2-80 letters)';
        }

        const digitsCount = phone.replace(/\D/g, '').length;
        if (!PHONE_RE.test(phone) || digitsCount < 7 || digitsCount > 15) {
          fieldErrors.phone = 'Invalid phone (7-15 digits)';
        }

        if (!CAR_MODEL_RE.test(carModel)) {
          fieldErrors.car_model = 'Invalid car_model (2-80 chars)';
        }

        const validSlugSet = new Set(stmtValidSlugs.all().map((row) => row.slug));
        const requestedSlugs = [...new Set(rawServiceSlug.split(',').map((s) => s.trim()).filter(Boolean))];
        if (
          requestedSlugs.length === 0 ||
          requestedSlugs.length > 6 ||
          !requestedSlugs.every((slug) => SLUG_RE.test(slug) && validSlugSet.has(slug))
        ) {
          fieldErrors.service_slug = 'Unknown or invalid service_slug';
        }

        if (!isValidBookingDate(preferredDate)) {
          fieldErrors.preferred_date = 'Invalid preferred_date (YYYY-MM-DD, today or upcoming)';
        }

        if (notes.length > 400) {
          fieldErrors.notes = 'Notes exceed 400 characters';
        }

        if (Object.keys(fieldErrors).length > 0) {
          sendJson(res, 400, {
            ok: false,
            error: 'Validation failed',
            fields: fieldErrors,
          });
          return;
        }

        const normalizedSlugs = requestedSlugs.join(',');
        let insertedCode = '';

        for (let attempt = 0; attempt < 5; attempt += 1) {
          const hexToken = crypto.randomBytes(3).toString('hex').toUpperCase();
          const candidateCode = `GDY-2026-${hexToken}`;
          try {
            stmtInsertBooking.run(
              candidateCode,
              clientName,
              phone,
              carModel,
              normalizedSlugs,
              preferredDate,
              notes,
              'NOWE'
            );
            insertedCode = candidateCode;
            break;
          } catch (err) {
            if (String(err?.message || '').includes('UNIQUE')) {
              continue;
            }
            sendJson(res, 500, { ok: false, error: 'Database insert failed' });
            return;
          }
        }

        if (!insertedCode) {
          sendJson(res, 500, { ok: false, error: 'Could not allocate unique booking code' });
          return;
        }

        sendJson(
          res,
          201,
          {
            ok: true,
            booking: {
              booking_code: insertedCode,
              client_display: formatClientDisplay(clientName),
              car_model: carModel,
              service_slug: normalizedSlugs,
              preferred_date: preferredDate,
              status: 'NOWE',
            },
          },
          { 'Cache-Control': 'no-store' }
        );
        return;
      }

      sendJson(res, 404, { ok: false, error: 'Not found' });
    } catch {
      sendJson(res, 500, { ok: false, error: 'Internal server error' });
    }
  });

  server.on('close', () => {
    try {
      db.close();
    } catch {
      // ignore if already closed
    }
  });

  return { server, db, dbPath: resolvedDbPath };
}

export async function startServer({ port = Number(process.env.PORT || 3001), host = '127.0.0.1', dbPath } = {}) {
  const { server, db, dbPath: resolvedDbPath } = createAppServer({ dbPath });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, host, resolve);
  });
  const address = server.address();
  const actualPort = typeof address === 'object' && address ? address.port : port;
  return { server, db, dbPath: resolvedDbPath, port: actualPort, url: `http://${host}:${actualPort}` };
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  startServer()
    .then(({ url, dbPath }) => {
      console.log(`AutoSerwis Pro Gdynia API listening at ${url} (DB: ${dbPath})`);
    })
    .catch((err) => {
      console.error('Failed to start server:', err);
      process.exit(1);
    });
}
