import { Clock, ExternalLink, Mail, MapPin, Navigation, Phone } from 'lucide-react';
import type { Language } from '../types';
import { COPY } from '../i18n/translations';

interface LocationSectionProps {
  lang: Language;
}

const GOOGLE_MAPS_URL = 'https://maps.google.com/?q=Gdynia+Chylonia+ul.+Morska';

export function LocationSection({ lang }: LocationSectionProps) {
  const t = COPY[lang].location;

  return (
    <section id="lokalizacja" className="border-b border-[#E2E8F0] bg-[#F8FAFC] py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <h2 className="font-display text-2xl font-extrabold tracking-tight text-[#0F172A] sm:text-4xl">
            {t.heading}
          </h2>
          <p className="mt-3 text-base leading-relaxed text-[#475569]">{t.subheading}</p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white p-6 sm:p-8 lg:col-span-5">
            <div className="space-y-6">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                  <MapPin className="h-4 w-4 text-[#DC2626]" aria-hidden="true" />
                  <span className="font-mono-tech">{t.addressLabel}</span>
                </div>
                <p className="font-display mt-2 text-xl font-bold text-[#0F172A]">
                  {t.addressValue}
                </p>
              </div>

              <div className="border-t border-[#E2E8F0] pt-5">
                <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                  <Clock className="h-4 w-4 text-[#DC2626]" aria-hidden="true" />
                  <span className="font-mono-tech">{t.hoursLabel}</span>
                </div>
                <dl className="space-y-2 text-sm">
                  {t.hoursRows.map((row) => (
                    <div key={row.day} className="flex items-center justify-between gap-4">
                      <dt className="text-[#475569]">{row.day}</dt>
                      <dd className="font-mono-tech font-medium text-[#0F172A]">{row.time}</dd>
                    </div>
                  ))}
                </dl>
              </div>

              <div className="border-t border-[#E2E8F0] pt-5">
                <p className="font-mono-tech mb-3 text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                  {t.contactLabel}
                </p>
                <div className="flex flex-col gap-2.5 text-sm font-semibold text-[#0F172A]">
                  <a
                    href="tel:+48580000000"
                    className="inline-flex min-h-[44px] items-center gap-2.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 transition-colors hover:border-[#DC2626] hover:text-[#DC2626] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DC2626]"
                  >
                    <Phone className="h-4 w-4 shrink-0 text-[#DC2626]" aria-hidden="true" />
                    <span className="font-mono-tech">{t.demoPhone}</span>
                  </a>
                  <a
                    href={`mailto:${t.demoEmail}`}
                    className="inline-flex min-h-[44px] items-center gap-2.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 transition-colors hover:border-[#DC2626] hover:text-[#DC2626] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DC2626]"
                  >
                    <Mail className="h-4 w-4 shrink-0 text-[#DC2626]" aria-hidden="true" />
                    <span className="font-mono-tech break-words text-xs sm:text-sm">{t.demoEmail}</span>
                  </a>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white p-6 sm:p-8 lg:col-span-7">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="font-display text-lg font-bold text-[#0F172A]">
                  {t.corridorTitle}
                </h3>
                <span className="font-mono-tech rounded-md bg-[#F1F5F9] px-2.5 py-1 text-xs font-medium text-[#1E293B]">
                  {t.corridorBadge}
                </span>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                {t.corridorStops.map((stop) => (
                  <div
                    key={stop.route}
                    className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4"
                  >
                    <div className="flex items-center gap-2">
                      <Navigation className="h-4 w-4 shrink-0 text-[#DC2626]" aria-hidden="true" />
                      <p className="font-display text-sm font-bold text-[#0F172A]">{stop.route}</p>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-[#475569]">{stop.note}</p>
                  </div>
                ))}
              </div>

              <ul className="mt-5 space-y-2.5 text-sm text-[#475569]">
                {t.corridorNotes.map((note) => (
                  <li key={note} className="flex items-start gap-2.5">
                    <span
                      className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#DC2626]"
                      aria-hidden="true"
                    />
                    <span>{note}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-6 border-t border-[#E2E8F0] pt-5">
              <a
                href={GOOGLE_MAPS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-[#0F172A] px-5 py-3 text-sm font-semibold text-white transition-all duration-150 hover:bg-[#DC2626] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DC2626] sm:w-auto"
              >
                <span>{t.directionsCta}</span>
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
