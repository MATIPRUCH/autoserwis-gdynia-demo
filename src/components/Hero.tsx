import { motion } from 'motion/react';
import { ArrowRight, Calculator, MapPin, Phone } from 'lucide-react';
import type { Language } from '../types';
import { COPY } from '../i18n/translations';

interface HeroProps {
  lang: Language;
}

export function Hero({ lang }: HeroProps) {
  const t = COPY[lang].hero;

  return (
    <section
      id="top"
      className="border-b border-[#E2E8F0] bg-[#F8FAFC] pt-3 pb-4 sm:py-7 lg:flex lg:min-h-[calc(100svh-75px)] lg:flex-col lg:justify-between lg:pt-8 lg:pb-8"
    >
      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col justify-between px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-3 sm:gap-7 lg:grid-cols-12 lg:items-stretch lg:gap-10">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col justify-start lg:col-span-5 lg:pt-4"
          >
            <div className="mb-2.5 flex flex-wrap items-center gap-1.5 sm:mb-5 sm:gap-2">
              <span className="inline-flex min-h-[32px] items-center gap-2 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1 text-xs font-semibold text-[#1E293B] sm:min-h-[36px]">
                <span className="h-2 w-2 rounded-full bg-emerald-600" aria-hidden="true" />
                <span>{t.liveStatus}</span>
              </span>

              <div className="flex flex-wrap items-center gap-2">
                <a
                  href="#lokalizacja"
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1 text-xs font-semibold text-[#0F172A] transition-colors hover:border-[#DC2626] hover:text-[#DC2626] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DC2626]"
                >
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-[#DC2626]" aria-hidden="true" />
                  <span className="whitespace-nowrap">{t.locationBadge}</span>
                </a>

                <a
                  href="tel:+48580000000"
                  aria-label={t.phoneAria}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1 text-xs font-semibold text-[#0F172A] transition-colors hover:border-[#DC2626] hover:text-[#DC2626] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DC2626] xl:hidden"
                >
                  <Phone className="h-3.5 w-3.5 shrink-0 text-[#DC2626]" aria-hidden="true" />
                  <span className="font-mono-tech whitespace-nowrap">{t.phoneDisplay}</span>
                </a>
              </div>
            </div>

            <h1 className="font-display text-[1.65rem] font-extrabold leading-[1.08] tracking-tight text-[#0F172A] sm:text-5xl lg:text-[3.15rem]">
              {t.title}
            </h1>

            <p className="mt-2 max-w-xl text-[13.5px] leading-snug text-[#475569] sm:mt-5 sm:text-lg sm:leading-relaxed">
              {t.subtitle}
            </p>

            <div className="mt-3 flex flex-col gap-2 sm:mt-8 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
              <motion.a
                whileTap={{ scale: 0.98 }}
                href="#rezerwacja"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#DC2626] px-6 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors duration-150 hover:bg-[#B91C1C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DC2626] sm:min-h-[48px] sm:py-3 sm:text-base"
              >
                <span>{t.primaryCta}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </motion.a>

              <motion.a
                whileTap={{ scale: 0.98 }}
                href="#kalkulator"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-[#E2E8F0] bg-white px-6 py-2.5 text-sm font-semibold text-[#0F172A] transition-colors duration-150 hover:border-[#0F172A] hover:bg-[#F1F5F9] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DC2626] sm:min-h-[48px] sm:py-3 sm:text-base"
              >
                <Calculator className="h-4 w-4 text-[#DC2626]" aria-hidden="true" />
                <span>{t.secondaryCta}</span>
              </motion.a>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
            className="flex lg:col-span-7"
          >
            <div className="group aspect-[16/9] w-full overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#0F172A] lg:aspect-auto lg:h-[565px]">
              <img
                src="./images/hero-workshop.jpg"
                alt={t.heroImageAlt}
                width={1500}
                height={807}
                loading="eager"
                className="block h-full w-full object-cover object-[58%_50%] transition-transform duration-500 ease-out group-hover:scale-[1.03]"
              />
            </div>
          </motion.div>
        </div>

        <dl className="mt-3 grid grid-cols-1 gap-1.5 border-t border-[#E2E8F0] pt-2.5 sm:mt-8 sm:grid-cols-3 sm:gap-6 sm:pt-5">
          {t.facts.map((fact) => (
            <div
              key={fact.label}
              className="flex items-start justify-between gap-3 sm:block"
            >
              <dt className="font-mono-tech text-xs font-medium text-[#64748B]">{fact.label}</dt>
              <dd className="text-right text-xs font-semibold leading-tight text-[#0F172A] sm:mt-1.5 sm:text-left sm:text-sm sm:leading-snug">
                <span className="block whitespace-nowrap">{fact.line1}</span>
                <span className="block whitespace-nowrap">{fact.line2}</span>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
