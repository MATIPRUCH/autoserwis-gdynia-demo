import assert from 'node:assert/strict';
import { startServer } from './server.mjs';

function tomorrowWarsawIsoDate() {
  const today = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Warsaw',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
  const [y, m, d] = today.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d) + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

async function run() {
  const { server, db, url } = await startServer({ port: 0, host: '127.0.0.1' });
  let createdBookingCode = null;

  try {
    // 1. Health & Security Headers check
    const healthRes = await fetch(`${url}/api/health`);
    assert.equal(healthRes.status, 200, 'GET /api/health must return 200');
    assert.equal(healthRes.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(healthRes.headers.get('x-frame-options'), 'DENY');
    assert.equal(healthRes.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
    assert.ok(healthRes.headers.get('content-security-policy'), 'CSP header must be present');

    const healthJson = await healthRes.json();
    assert.equal(healthJson.ok, true);
    assert.equal(healthJson.servicesCount, 6);

    // 2. Services catalog check
    const servicesRes = await fetch(`${url}/api/services`);
    assert.equal(servicesRes.status, 200, 'GET /api/services must return 200');
    const servicesJson = await servicesRes.json();
    assert.equal(servicesJson.ok, true);
    assert.equal(servicesJson.services.length, 6, 'Expected 6 services in SQLite DB');
    const validSlug = servicesJson.services[0].slug;

    // 3. Valid booking creation with high-entropy booking code
    const preferredDate = tomorrowWarsawIsoDate();
    const createRes = await fetch(`${url}/api/bookings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        client_name: 'Marek Wiśniewski',
        phone: '+48 601 334 912',
        car_model: 'Volvo XC60 D4 (2022)',
        service_slug: `${validSlug},serwis-olejowy`,
        preferred_date: preferredDate,
        notes: 'Test smoke verification booking',
      }),
    });
    assert.equal(createRes.status, 201, 'Valid POST /api/bookings must return 201');
    const createJson = await createRes.json();
    assert.equal(createJson.ok, true);
    assert.match(createJson.booking.booking_code, /^GDY-2026-[0-9A-F]{6}$/);
    createdBookingCode = createJson.booking.booking_code;

    // 4. Bookings list check (must NOT leak phone, car_model, preferred_date, or notes)
    const listRes = await fetch(`${url}/api/bookings`);
    assert.equal(listRes.status, 200);
    const listJson = await listRes.json();
    assert.equal(listJson.ok, true);
    const found = listJson.bookings.find((b) => b.booking_code === createdBookingCode);
    assert.ok(found, 'Created booking must appear in GET /api/bookings');
    assert.equal(found.client_display, 'Marek W.');
    assert.equal(found.service_slug, `${validSlug},serwis-olejowy`);
    assert.equal(found.status, 'NOWE');
    assert.equal(found.phone, undefined, 'Public GET /api/bookings must not leak phone numbers');
    assert.equal(found.car_model, undefined, 'Public GET /api/bookings must not leak car_model');
    assert.equal(found.preferred_date, undefined, 'Public GET /api/bookings must not leak preferred_date');
    assert.equal(found.notes, undefined, 'Public GET /api/bookings must not leak notes');

    // 5. Invalid payload rejections (400)
    const badCases = [
      {
        label: 'unknown service_slug',
        body: {
          client_name: 'Jan Nowak',
          phone: '+48 500 100 200',
          car_model: 'Audi A4 (2020)',
          service_slug: 'fake-service-hack',
          preferred_date: preferredDate,
        },
      },
      {
        label: 'XSS attempt in client_name',
        body: {
          client_name: '<script>alert(1)</script>',
          phone: '+48 500 100 200',
          car_model: 'Audi A4 (2020)',
          service_slug: validSlug,
          preferred_date: preferredDate,
        },
      },
      {
        label: 'short invalid phone',
        body: {
          client_name: 'Jan Nowak',
          phone: '123',
          car_model: 'Audi A4 (2020)',
          service_slug: validSlug,
          preferred_date: preferredDate,
        },
      },
      {
        label: 'past booking date',
        body: {
          client_name: 'Jan Nowak',
          phone: '+48 500 100 200',
          car_model: 'Audi A4 (2020)',
          service_slug: validSlug,
          preferred_date: '2020-01-01',
        },
      },
    ];

    for (const testCase of badCases) {
      const badRes = await fetch(`${url}/api/bookings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(testCase.body),
      });
      assert.equal(
        badRes.status,
        400,
        `Expected 400 for invalid case (${testCase.label}), got ${badRes.status}`
      );
    }

    // 6. Wrong Content-Type rejection (415)
    const mimeRes = await fetch(`${url}/api/bookings`, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: '{}',
    });
    assert.equal(mimeRes.status, 415, 'Non-JSON Content-Type must return 415');

    // 7. Oversized payload rejection (413)
    const bigRes = await fetch(`${url}/api/bookings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        client_name: 'Jan Nowak',
        phone: '+48 500 100 200',
        car_model: 'Audi A4 (2020)',
        service_slug: validSlug,
        preferred_date: preferredDate,
        notes: 'A'.repeat(20_000),
      }),
    });
    assert.equal(bigRes.status, 413, 'Payload >16KB must return 413');

    // 8. Disallowed CORS origin check (403)
    const corsRes = await fetch(`${url}/api/services`, {
      headers: { Origin: 'https://evil-domain.example' },
    });
    assert.equal(corsRes.status, 403, 'Non-localhost Origin must be rejected with 403');

    console.log('PASS: All API & SQLite security smoke checks passed.', {
      servicesCount: servicesJson.services.length,
      testedBookingCode: createdBookingCode,
    });
  } finally {
    if (createdBookingCode) {
      db.prepare('DELETE FROM bookings WHERE booking_code = ?').run(createdBookingCode);
      console.log(`Cleaned up test booking ${createdBookingCode} from SQLite.`);
    }
    await new Promise((resolve) => server.close(resolve));
  }
}

run().catch((err) => {
  console.error('FAIL:', err);
  process.exit(1);
});
