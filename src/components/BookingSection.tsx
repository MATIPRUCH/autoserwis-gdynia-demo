import { useMemo, useRef, useState, type FormEvent } from 'react';
import { motion } from 'motion/react';
import { CalendarCheck, CheckCircle2, Loader2, ShieldAlert } from 'lucide-react';
import type { BookingConfirmation, BookingSummary, Language, ServiceItem } from '../types';
import { COPY, getServiceName } from '../i18n/translations';
import { ApiRequestError, ApiValidationError, createBooking } from '../lib/api';

interface BookingSectionProps {
  lang: Language;
  services: ServiceItem[];
  selectedSlugs: string[];
  onToggleSlug: (slug: string) => void;
  bookings: BookingSummary[];
  onBookingCreated: (booking: BookingSummary) => void;
}

const CLIENT_NAME_RE = /^[\p{L}\p{M}][\p{L}\p{M}\s.-]{1,79}$/u;
const CAR_MODEL_RE = /^[\p{L}\p{N}\s.,/()-]{2,80}$/u;
const PHONE_RE = /^\+?[0-9\s()-]{7,24}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function getWarsawTodayIso(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Warsaw',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function getWarsawTomorrowIso(): string {
  const [year, month, day] = getWarsawTodayIso().split('-').map(Number);
  const tomorrow = new Date(Date.UTC(year, month - 1, day) + 24 * 60 * 60 * 1000);
  return tomorrow.toISOString().slice(0, 10);
}

function getWarsawMaxIso(): string {
  const [year, month, day] = getWarsawTodayIso().split('-').map(Number);
  const max = new Date(Date.UTC(year, month - 1, day) + 365 * 24 * 60 * 60 * 1000);
  return max.toISOString().slice(0, 10);
}

function formatLocalizedDate(dateIso: string, lang: Language): string {
  if (!DATE_RE.test(dateIso)) return dateIso;
  const [y, m, d] = dateIso.split('-').map(Number);
  const locale = lang === 'ru' ? 'ru-RU' : lang === 'en' ? 'en-GB' : 'pl-PL';
  return new Intl.DateTimeFormat(locale, {
    timeZone: 'UTC',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

interface FormErrors {
  services?: string;
  client_name?: string;
  phone?: string;
  car_model?: string;
  preferred_date?: string;
  form?: string;
}

export function BookingSection({
  lang,
  services,
  selectedSlugs,
  onToggleSlug,
  bookings,
  onBookingCreated,
}: BookingSectionProps) {
  const t = COPY[lang].booking;

  const firstServiceBtnRef = useRef<HTMLButtonElement | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const phoneInputRef = useRef<HTMLInputElement | null>(null);
  const carInputRef = useRef<HTMLInputElement | null>(null);
  const dateInputRef = useRef<HTMLInputElement | null>(null);

  const [clientName, setClientName] = useState('');
  const [phone, setPhone] = useState('');
  const [carModel, setCarModel] = useState('');
  const [preferredDate, setPreferredDate] = useState(getWarsawTomorrowIso);
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState<{
    booking: BookingConfirmation;
    mode: 'sqlite' | 'demo';
  } | null>(null);

  const todayWarsaw = getWarsawTodayIso();
  const maxWarsaw = getWarsawMaxIso();

  const serviceBySlug = useMemo(() => {
    const map = new Map<string, ServiceItem>();
    for (const s of services) {
      map.set(s.slug, s);
    }
    return map;
  }, [services]);

  function formatServiceSlugs(slugStr: string): string {
    return slugStr
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((slug) => {
        const svc = serviceBySlug.get(slug);
        return svc ? getServiceName(svc, lang) : slug;
      })
      .join(' + ');
  }

  function focusFirstInvalid(validation: FormErrors) {
    if (validation.services) {
      firstServiceBtnRef.current?.focus();
    } else if (validation.client_name) {
      nameInputRef.current?.focus();
    } else if (validation.phone) {
      phoneInputRef.current?.focus();
    } else if (validation.car_model) {
      carInputRef.current?.focus();
    } else if (validation.preferred_date) {
      dateInputRef.current?.focus();
    }
  }

  function validateForm(): FormErrors {
    const next: FormErrors = {};
    const cleanName = clientName.trim().replace(/\s+/g, ' ');
    const cleanPhone = phone.trim().replace(/\s+/g, ' ');
    const cleanCar = carModel.trim().replace(/\s+/g, ' ');

    if (selectedSlugs.length === 0) {
      next.services = t.errors.services;
    }
    if (!CLIENT_NAME_RE.test(cleanName)) {
      next.client_name = t.errors.name;
    }
    const digits = cleanPhone.replace(/\D/g, '');
    if (!PHONE_RE.test(cleanPhone) || digits.length < 7 || digits.length > 15) {
      next.phone = t.errors.phone;
    }
    if (!CAR_MODEL_RE.test(cleanCar)) {
      next.car_model = t.errors.car;
    }
    if (!DATE_RE.test(preferredDate) || preferredDate < todayWarsaw || preferredDate > maxWarsaw) {
      next.preferred_date = t.errors.date;
    }
    return next;
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const validation = validateForm();
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      focusFirstInvalid(validation);
      return;
    }

    setErrors({});
    setSubmitting(true);

    try {
      const result = await createBooking({
        client_name: clientName.trim(),
        phone: phone.trim(),
        car_model: carModel.trim(),
        service_slug: selectedSlugs.join(','),
        preferred_date: preferredDate,
        notes: notes.trim(),
      });
      setConfirmed({ booking: result.booking, mode: result.persistedMode });
      onBookingCreated({
        booking_code: result.booking.booking_code,
        client_display: result.booking.client_display,
        service_slug: result.booking.service_slug,
        status: result.booking.status,
        mode: result.persistedMode,
      });
      setClientName('');
      setPhone('');
      setCarModel('');
      setNotes('');
    } catch (err) {
      if (err instanceof ApiValidationError) {
        const mapped: FormErrors = { form: t.errors.server };
        if (err.fields?.client_name) mapped.client_name = t.errors.name;
        if (err.fields?.phone) mapped.phone = t.errors.phone;
        if (err.fields?.car_model) mapped.car_model = t.errors.car;
        if (err.fields?.preferred_date) mapped.preferred_date = t.errors.date;
        if (err.fields?.service_slug) mapped.services = t.errors.services;
        setErrors(mapped);
        focusFirstInvalid(mapped);
      } else if (err instanceof ApiRequestError) {
        setErrors({ form: t.errors.server });
      } else {
        setErrors({ form: t.errors.server });
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section id="rezerwacja" className="bg-white py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <h2 className="font-display text-2xl font-extrabold tracking-tight text-[#0F172A] sm:text-4xl">
            {t.heading}
          </h2>
          <p className="mt-3 text-base leading-relaxed text-[#475569]">{t.subheading}</p>
        </div>

        <div className="mt-10 grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="min-h-[540px] rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-6 sm:p-8">
              {confirmed ? (
                <motion.div
                  key="confirmed-card"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.2 }}
                  className="rounded-xl border border-emerald-200 bg-white p-6 sm:p-8"
                >
                  <div className="inline-flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                    <span>
                      {confirmed.mode === 'sqlite'
                        ? t.success.badgeSqlite
                        : t.success.badgeDemo}
                    </span>
                  </div>

                  <h3 className="font-display mt-4 text-2xl font-extrabold text-[#0F172A]">
                    {t.success.title}
                  </h3>

                  <div className="mt-5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                    <p className="font-mono-tech text-xs uppercase tracking-wider text-[#64748B]">
                      {t.success.codeLabel}
                    </p>
                    <p className="font-mono-tech mt-1 text-2xl font-bold text-[#DC2626]">
                      #{confirmed.booking.booking_code}
                    </p>
                  </div>

                  <dl className="mt-5 grid grid-cols-1 gap-4 border-t border-[#E2E8F0] pt-5 text-sm sm:grid-cols-2">
                    <div>
                      <dt className="text-[#64748B]">{t.success.carLabel}</dt>
                      <dd className="mt-1 font-semibold text-[#0F172A]">
                        {confirmed.booking.car_model}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#64748B]">{t.success.dateLabel}</dt>
                      <dd className="font-mono-tech mt-1 font-semibold text-[#0F172A]">
                        {formatLocalizedDate(confirmed.booking.preferred_date, lang)}
                      </dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="text-[#64748B]">{t.success.servicesLabel}</dt>
                      <dd className="mt-1 font-semibold text-[#0F172A]">
                        {formatServiceSlugs(confirmed.booking.service_slug)}
                      </dd>
                    </div>
                  </dl>

                  <button
                    type="button"
                    onClick={() => setConfirmed(null)}
                    className="mt-6 inline-flex min-h-[48px] cursor-pointer items-center justify-center rounded-lg bg-[#0F172A] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#DC2626] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DC2626]"
                  >
                    {t.success.newBookingBtn}
                  </button>
                </motion.div>
              ) : (
                <form onSubmit={handleSubmit} noValidate className="space-y-5">
                  {errors.form && (
                    <div
                      role="alert"
                      className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3.5 text-sm font-medium text-red-900"
                    >
                      <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]" aria-hidden="true" />
                      <span>{errors.form}</span>
                    </div>
                  )}

                  <fieldset>
                    <legend className="text-sm font-semibold text-[#0F172A]">
                      {t.servicesLabel} <span className="text-[#DC2626]">*</span>
                    </legend>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {services.map((service, index) => {
                        const active = selectedSlugs.includes(service.slug);
                        return (
                          <button
                            key={service.slug}
                            ref={index === 0 ? firstServiceBtnRef : undefined}
                            type="button"
                            aria-pressed={active}
                            onClick={() => {
                              onToggleSlug(service.slug);
                              if (errors.services) {
                                setErrors((prev) => ({ ...prev, services: undefined }));
                              }
                            }}
                            className={`min-h-[44px] cursor-pointer rounded-lg border px-3 py-2 text-left text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DC2626] ${
                              active
                                ? 'border-[#DC2626] bg-[#DC2626] text-white'
                                : 'border-[#E2E8F0] bg-white text-[#1E293B] hover:border-[#0F172A]'
                            }`}
                          >
                            {getServiceName(service, lang)}
                          </button>
                        );
                      })}
                    </div>
                    {errors.services && (
                      <p className="mt-1.5 text-xs font-medium text-[#DC2626]" role="alert">
                        {errors.services}
                      </p>
                    )}
                  </fieldset>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="booking-name"
                        className="block text-sm font-semibold text-[#0F172A]"
                      >
                        {t.nameLabel} <span className="text-[#DC2626]">*</span>
                      </label>
                      <input
                        ref={nameInputRef}
                        id="booking-name"
                        name="client_name"
                        type="text"
                        autoComplete="name"
                        value={clientName}
                        onChange={(e) => {
                          setClientName(e.target.value);
                          if (errors.client_name) setErrors((p) => ({ ...p, client_name: undefined }));
                        }}
                        placeholder={t.namePlaceholder}
                        aria-invalid={Boolean(errors.client_name)}
                        aria-describedby={errors.client_name ? 'err-name' : undefined}
                        className="mt-1.5 min-h-[46px] w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 text-base text-[#0F172A] placeholder:text-[#64748B] focus:border-[#0F172A] focus:outline-2 focus:outline-offset-0 focus:outline-[#0F172A]"
                      />
                      {errors.client_name && (
                        <p id="err-name" className="mt-1 text-xs font-medium text-[#DC2626]">
                          {errors.client_name}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="booking-phone"
                        className="block text-sm font-semibold text-[#0F172A]"
                      >
                        {t.phoneLabel} <span className="text-[#DC2626]">*</span>
                      </label>
                      <input
                        ref={phoneInputRef}
                        id="booking-phone"
                        name="phone"
                        type="tel"
                        autoComplete="tel"
                        value={phone}
                        onChange={(e) => {
                          setPhone(e.target.value);
                          if (errors.phone) setErrors((p) => ({ ...p, phone: undefined }));
                        }}
                        placeholder={t.phonePlaceholder}
                        aria-invalid={Boolean(errors.phone)}
                        aria-describedby={errors.phone ? 'err-phone' : undefined}
                        className="font-mono-tech mt-1.5 min-h-[46px] w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 text-base text-[#0F172A] placeholder:text-[#64748B] focus:border-[#0F172A] focus:outline-2 focus:outline-offset-0 focus:outline-[#0F172A]"
                      />
                      {errors.phone && (
                        <p id="err-phone" className="mt-1 text-xs font-medium text-[#DC2626]">
                          {errors.phone}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="booking-car"
                        className="block text-sm font-semibold text-[#0F172A]"
                      >
                        {t.carLabel} <span className="text-[#DC2626]">*</span>
                      </label>
                      <input
                        ref={carInputRef}
                        id="booking-car"
                        name="car_model"
                        type="text"
                        value={carModel}
                        onChange={(e) => {
                          setCarModel(e.target.value);
                          if (errors.car_model) setErrors((p) => ({ ...p, car_model: undefined }));
                        }}
                        placeholder={t.carPlaceholder}
                        aria-invalid={Boolean(errors.car_model)}
                        aria-describedby={errors.car_model ? 'err-car' : undefined}
                        className="mt-1.5 min-h-[46px] w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 text-base text-[#0F172A] placeholder:text-[#64748B] focus:border-[#0F172A] focus:outline-2 focus:outline-offset-0 focus:outline-[#0F172A]"
                      />
                      {errors.car_model && (
                        <p id="err-car" className="mt-1 text-xs font-medium text-[#DC2626]">
                          {errors.car_model}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="booking-date"
                        className="block text-sm font-semibold text-[#0F172A]"
                      >
                        {t.dateLabel} <span className="text-[#DC2626]">*</span>
                      </label>
                      <input
                        ref={dateInputRef}
                        id="booking-date"
                        name="preferred_date"
                        type="date"
                        min={todayWarsaw}
                        max={maxWarsaw}
                        value={preferredDate}
                        onChange={(e) => {
                          setPreferredDate(e.target.value);
                          if (errors.preferred_date) {
                            setErrors((p) => ({ ...p, preferred_date: undefined }));
                          }
                        }}
                        aria-invalid={Boolean(errors.preferred_date)}
                        aria-describedby={errors.preferred_date ? 'err-date' : undefined}
                        className="font-mono-tech mt-1.5 min-h-[46px] w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 text-base text-[#0F172A] focus:border-[#0F172A] focus:outline-2 focus:outline-offset-0 focus:outline-[#0F172A]"
                      />
                      {errors.preferred_date && (
                        <p id="err-date" className="mt-1 text-xs font-medium text-[#DC2626]">
                          {errors.preferred_date}
                        </p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="booking-notes"
                      className="block text-sm font-semibold text-[#0F172A]"
                    >
                      {t.notesLabel}
                    </label>
                    <textarea
                      id="booking-notes"
                      name="notes"
                      rows={3}
                      maxLength={400}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder={t.notesPlaceholder}
                      className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-white p-3.5 text-base text-[#0F172A] placeholder:text-[#64748B] focus:border-[#0F172A] focus:outline-2 focus:outline-offset-0 focus:outline-[#0F172A]"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex min-h-[50px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#DC2626] px-6 py-3.5 text-base font-semibold text-white transition-all duration-150 hover:bg-[#B91C1C] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-65 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DC2626]"
                  >
                    {submitting ? (
                      <>
                        <Loader2
                          className="h-4 w-4 animate-spin motion-reduce:animate-none"
                          aria-hidden="true"
                        />
                        <span>{t.submittingBtn}</span>
                      </>
                    ) : (
                      <>
                        <CalendarCheck className="h-4 w-4" aria-hidden="true" />
                        <span>{t.submitBtn}</span>
                      </>
                    )}
                  </button>
                </form>
              )}
            </div>
          </div>

          <div className="lg:sticky lg:top-24 lg:col-span-5">
            <div className="rounded-xl border border-[#E2E8F0] bg-[#0F172A] p-6 text-white sm:p-7">
              <h3 className="font-display text-lg font-bold text-white">{t.queueTitle}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#CBD5E1]">{t.queueSub}</p>

              <ul className="mt-5 space-y-3">
                {bookings.slice(0, 5).map((item) => {
                  const statusLabel =
                    item.status === 'POTWIERDZONE'
                      ? t.statusLabels.POTWIERDZONE
                      : t.statusLabels.NOWE;
                  return (
                    <li
                      key={item.booking_code}
                      className="rounded-lg border border-[#334155] bg-[#1E293B] p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono-tech text-xs font-medium text-[#CBD5E1]">
                          #{item.booking_code} · {item.client_display}
                        </span>
                        <span
                          className={`font-mono-tech rounded-md px-2 py-0.5 text-xs font-semibold ${
                            item.status === 'POTWIERDZONE'
                              ? 'border border-emerald-700/60 bg-emerald-950 text-emerald-300'
                              : 'border border-red-800/70 bg-red-950/70 text-red-200'
                          }`}
                        >
                          {statusLabel}
                        </span>
                      </div>
                      <p className="mt-2 text-sm font-semibold text-white">
                        {formatServiceSlugs(item.service_slug)}
                      </p>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
