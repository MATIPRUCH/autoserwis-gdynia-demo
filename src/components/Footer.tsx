import type { Language } from '../types';
import { COPY } from '../i18n/translations';

interface FooterProps {
  lang: Language;
}

export function Footer({ lang }: FooterProps) {
  const t = COPY[lang];

  return (
    <footer className="border-t border-[#1E293B] bg-[#0F172A] py-12 text-[#CBD5E1]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
          <div className="md:col-span-5">
            <p className="font-display text-lg font-extrabold tracking-tight text-white">
              AutoSerwis Pro Gdynia
            </p>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-[#CBD5E1]">
              {t.footer.brandDesc}
            </p>
          </div>

          <div className="md:col-span-3">
            <h3 className="font-mono-tech text-xs font-semibold uppercase tracking-wider text-white">
              {t.footer.navTitle}
            </h3>
            <ul className="mt-2 space-y-0.5 text-sm">
              <li>
                <a
                  href="#stanowiska"
                  className="inline-flex min-h-[44px] items-center text-[#CBD5E1] transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F87171]"
                >
                  {t.nav.standards}
                </a>
              </li>
              <li>
                <a
                  href="#kalkulator"
                  className="inline-flex min-h-[44px] items-center text-[#CBD5E1] transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F87171]"
                >
                  {t.nav.services}
                </a>
              </li>
              <li>
                <a
                  href="#lokalizacja"
                  className="inline-flex min-h-[44px] items-center text-[#CBD5E1] transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F87171]"
                >
                  {t.nav.location}
                </a>
              </li>
              <li>
                <a
                  href="#rezerwacja"
                  className="inline-flex min-h-[44px] items-center text-[#CBD5E1] transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F87171]"
                >
                  {t.nav.booking}
                </a>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4">
            <h3 className="font-mono-tech text-xs font-semibold uppercase tracking-wider text-white">
              {t.footer.hoursTitle}
            </h3>
            <p className="mt-3 text-sm font-semibold text-white">{t.location.addressValue}</p>
            <p className="font-mono-tech mt-1.5 text-xs text-[#CBD5E1]">
              {t.footer.hoursSummary}
            </p>
            <a
              href="https://maps.google.com/?q=Gdynia+Chylonia+ul.+Morska"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-flex min-h-[44px] items-center text-sm font-semibold text-[#F87171] transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F87171]"
            >
              {t.location.directionsCta}
            </a>
          </div>
        </div>

        <div className="mt-10 border-t border-[#1E293B] pt-6 text-xs text-[#CBD5E1]">
          <p className="font-mono-tech leading-relaxed">{t.footer.credit}</p>
        </div>
      </div>
    </footer>
  );
}
