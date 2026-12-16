import { FALLBACK_BOOKINGS, FALLBACK_SERVICES } from '../data/fallbackServices';
import type { BookingConfirmation, BookingInput, BookingResult, BookingSummary, ServiceItem } from '../types';

const DEMO_STORAGE_KEY = 'autoserwis_gdynia_demo_bookings_v1';

function isLocalApiRuntime(): boolean {
  if (typeof window === 'undefined') return false;
  return window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
}

async function fetchWithTimeout(url: string, init: RequestInit = {}, timeoutMs = 2500): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    window.clearTimeout(timer);
  }
}

function formatClientDisplay(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'Klient';
  if (parts.length === 1) return parts[0];
  return `${parts[0]} ${parts[parts.length - 1].charAt(0)}.`;
}

function readDemoBookings(): BookingSummary[] {
  try {
    const raw = window.localStorage.getItem(DEMO_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is BookingSummary =>
          Boolean(item) &&
          typeof item === 'object' &&
          typeof item.booking_code === 'string' &&
          typeof item.client_display === 'string' &&
          typeof item.service_slug === 'string' &&
          typeof item.status === 'string'
      )
      .slice(0, 8);
  } catch {
    return [];
  }
}

function saveDemoBooking(booking: BookingSummary): void {
  try {
    const existing = readDemoBookings();
    const compact: BookingSummary = {
      booking_code: booking.booking_code,
      client_display: booking.client_display,
      service_slug: booking.service_slug,
      status: booking.status,
      mode: 'demo',
    };
    const updated = [compact, ...existing].slice(0, 8);
    window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota or private mode restrictions
  }
}

function generateDemoCode(): string {
  if (window.crypto?.getRandomValues) {
    const bytes = new Uint8Array(3);
    window.crypto.getRandomValues(bytes);
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('').toUpperCase();
    return `GDY-2026-${hex}`;
  }
  const fallback = Math.floor(0x100000 + Math.random() * 0xEFFFFF)
    .toString(16)
    .toUpperCase();
  return `GDY-2026-${fallback}`;
}

export async function fetchServices(): Promise<{ services: ServiceItem[]; mode: 'sqlite' | 'demo' }> {
  if (!isLocalApiRuntime()) {
    return { services: FALLBACK_SERVICES, mode: 'demo' };
  }

  try {
    const res = await fetchWithTimeout('/api/services');
    const contentType = res.headers.get('content-type') || '';
    if (!res.ok || !contentType.includes('application/json')) {
      return { services: FALLBACK_SERVICES, mode: 'demo' };
    }
    const data = await res.json();
    if (data?.ok && Array.isArray(data.services) && data.services.length > 0) {
      return { services: data.services, mode: 'sqlite' };
    }
    return { services: FALLBACK_SERVICES, mode: 'demo' };
  } catch {
    return { services: FALLBACK_SERVICES, mode: 'demo' };
  }
}

export async function fetchBookings(): Promise<{ bookings: BookingSummary[]; mode: 'sqlite' | 'demo' }> {
  if (!isLocalApiRuntime()) {
    return { bookings: [...readDemoBookings(), ...FALLBACK_BOOKINGS], mode: 'demo' };
  }

  try {
    const res = await fetchWithTimeout('/api/bookings');
    const contentType = res.headers.get('content-type') || '';
    if (!res.ok || !contentType.includes('application/json')) {
      return { bookings: [...readDemoBookings(), ...FALLBACK_BOOKINGS], mode: 'demo' };
    }
    const data = await res.json();
    if (data?.ok && Array.isArray(data.bookings)) {
      return {
        bookings: data.bookings.map((b: BookingSummary) => ({ ...b, mode: 'sqlite' as const })),
        mode: 'sqlite',
      };
    }
    return { bookings: [...readDemoBookings(), ...FALLBACK_BOOKINGS], mode: 'demo' };
  } catch {
    return { bookings: [...readDemoBookings(), ...FALLBACK_BOOKINGS], mode: 'demo' };
  }
}

export class ApiValidationError extends Error {
  fields?: Record<string, string>;
  constructor(message: string, fields?: Record<string, string>) {
    super(message);
    this.fields = fields;
  }
}

export class ApiRequestError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

function persistLocalDemoBooking(input: BookingInput): BookingResult {
  const confirmation: BookingConfirmation = {
    booking_code: generateDemoCode(),
    client_display: formatClientDisplay(input.client_name),
    car_model: input.car_model.trim(),
    service_slug: input.service_slug,
    preferred_date: input.preferred_date,
    status: 'NOWE',
    mode: 'demo',
  };
  saveDemoBooking(confirmation);
  return { booking: confirmation, persistedMode: 'demo' };
}

export async function createBooking(input: BookingInput): Promise<BookingResult> {
  if (!isLocalApiRuntime()) {
    return persistLocalDemoBooking(input);
  }

  let res: Response;
  try {
    res = await fetchWithTimeout(
      '/api/bookings',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      },
      3000
    );
  } catch {
    // Offline/unreachable local backend -> safe local demo persistence
    return persistLocalDemoBooking(input);
  }

  const contentType = res.headers.get('content-type') || '';
  const isJson = contentType.includes('application/json');

  // Fallback to demo persistence ONLY when static or local Vite proxy upstream is absent
  if (res.status === 404 || ((res.status === 502 || res.status === 504) && !isJson)) {
    return persistLocalDemoBooking(input);
  }

  if (res.status === 400 && isJson) {
    const errData = await res.json();
    throw new ApiValidationError(errData.error || 'Validation failed', errData.fields);
  }

  if (res.status === 429) {
    throw new ApiRequestError('Too many requests', 429);
  }

  if (!res.ok) {
    throw new ApiRequestError(`Server error (${res.status})`, res.status);
  }

  if (!isJson) {
    throw new ApiRequestError('Unexpected server response format', res.status);
  }

  const data = await res.json();
  if (!data?.ok || !data.booking) {
    throw new ApiRequestError('Invalid booking confirmation payload', res.status);
  }

  return {
    booking: {
      booking_code: data.booking.booking_code,
      client_display: data.booking.client_display,
      car_model: data.booking.car_model,
      service_slug: data.booking.service_slug,
      preferred_date: data.booking.preferred_date,
      status: data.booking.status || 'NOWE',
      mode: 'sqlite',
    },
    persistedMode: 'sqlite',
  };
}
