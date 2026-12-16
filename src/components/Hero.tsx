import { motion } from 'motion/react';
import { ArrowRight, Calculator, MapPin } from 'lucide-react';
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
      className="border-b border-[#E2E8F0] bg-[#F8FAFC] py-5 sm:py-10 lg:flex lg:min-h-[calc(100svh-76px)] lg:items-center lg:py-12"
    >
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-5 sm:gap-8 lg:grid-cols-12 lg:gap-12">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-6"
          >
            <div className="mb-3 flex flex-wrap items-center gap-2 sm:mb-5 sm:gap-2.5">
              <span className="inline-flex min-h-[36px] items-center gap-2 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-[#1E293B]">
                <span className="h-2 w-2 rounded-full bg-emerald-600" aria-hidden="true" />
                <span>{t.liveStatus}</span>
              </span>

              <a
                href="#lokalizacja"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A] transition-colors hover:border-[#DC2626] hover:text-[#DC2626] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DC2626]"
              >
                <MapPin className="h-3.5 w-3.5 text-[#DC2626]" aria-hidden="true" />
                <span>{t.locationBadge}</span>
              </a>
            </div>

            <h1 className="font-display text-[1.75rem] font-extrabold leading-[1.08] tracking-tight text-[#0F172A] sm:text-5xl lg:text-[3.3rem]">
              {t.title}
            </h1>

            <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#475569] sm:mt-4 sm:text-lg">
              {t.subtitle}
            </p>

            <div className="mt-4 flex flex-col gap-2.5 sm:mt-7 sm:flex-row sm:items-center sm:gap-3">
              <motion.a
                whileTap={{ scale: 0.98 }}
                href="#rezerwacja"
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg bg-[#DC2626] px-6 py-3 text-base font-semibold text-white shadow-xs transition-colors duration-150 hover:bg-[#B91C1C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DC2626]"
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

            <dl className="mt-5 hidden grid-cols-3 gap-4 border-t border-[#E2E8F0] pt-5 sm:grid lg:mt-8">
              {t.facts.map((fact) => (
                <div key={fact.label}>
                  <dt className="font-mono-tech text-xs font-medium text-[#64748B]">{fact.label}</dt>
                  <dd className="mt-1 text-sm font-semibold text-[#0F172A]">{fact.value}</dd>
                </div>
              ))}
            </dl>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-6"
          >
            <div className="group aspect-[16/9] w-full overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#E2E8F0]">
              <img
                src="./images/hero-workshop.jpg"
                alt={t.heroImageAlt}
                width={1600}
                height={807}
                loading="eager"
                className="h-full w-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.03]"
              />
            </div>

            <dl className="mt-4 grid grid-cols-1 gap-2.5 border-t border-[#E2E8F0] pt-3 sm:hidden">
              {t.facts.map((fact) => (
                <div key={fact.label} className="flex items-baseline justify-between gap-3">
                  <dt className="font-mono-tech text-xs font-medium text-[#64748B]">{fact.label}</dt>
                  <dd className="text-right text-xs font-semibold text-[#0F172A]">{fact.value}</dd>
                </div>
              ))}
            </dl>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
