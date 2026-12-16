import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Menu, Phone, X, Wrench } from 'lucide-react';
import type { Language } from '../types';
import { COPY } from '../i18n/translations';

interface HeaderProps {
  lang: Language;
  onChangeLang: (lang: Language) => void;
}

const LANGS: Language[] = ['pl', 'ru', 'en'];

export function Header({ lang, onChangeLang }: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);
  const wasOpenRef = useRef(false);
  const t = COPY[lang];

  useEffect(() => {
    if (wasOpenRef.current && !mobileOpen) {
      menuButtonRef.current?.focus();
    }
    wasOpenRef.current = mobileOpen;
  }, [mobileOpen]);

  useEffect(() => {
    if (!mobileOpen) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setMobileOpen(false);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileOpen]);

  const navLinks = [
    { href: '#stanowiska', label: t.nav.standards },
    { href: '#kalkulator', label: t.nav.services },
    { href: '#lokalizacja', label: t.nav.location },
    { href: '#rezerwacja', label: t.nav.booking },
  ];

  return (
    <header className="sticky top-0 z-50 border-b border-[#E2E8F0] bg-[#F8FAFC]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-1.5 px-2.5 py-2.5 min-[375px]:gap-2 min-[375px]:px-4 sm:gap-4 sm:px-6 sm:py-3 lg:px-8">
        <a
          href="#top"
          aria-label={t.nav.homeAria}
          className="group flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-lg pr-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DC2626] min-[380px]:gap-2.5 sm:pr-2"
        >
          <span className="hidden h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#0F172A] text-white transition-colors duration-200 group-hover:bg-[#DC2626] min-[350px]:flex min-[380px]:h-8 min-[380px]:w-8 sm:h-9 sm:w-9">
            <Wrench className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="flex flex-col leading-none">
            <span className="font-display whitespace-nowrap text-xs font-extrabold tracking-tight text-[#0F172A] min-[380px]:text-sm sm:text-base">
              AutoSerwis Pro
            </span>
            <span className="font-mono-tech hidden text-xs font-medium text-[#64748B] sm:block">
              Gdynia · Chylonia
            </span>
          </span>
        </a>

        <nav aria-label={t.nav.primaryNavAria} className="hidden items-center gap-1 lg:flex">
          {navLinks.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="inline-flex min-h-[44px] items-center rounded-lg px-3.5 text-sm font-semibold text-[#1E293B] transition-colors duration-150 hover:bg-[#F1F5F9] hover:text-[#DC2626] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DC2626]"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-1 min-[375px]:gap-2 sm:gap-3">
          <div
            role="group"
            aria-label={t.nav.langSwitcherAria}
            className="inline-flex items-center gap-0 rounded-lg border border-[#E2E8F0] bg-white p-0.5 min-[375px]:gap-1"
          >
            {LANGS.map((code) => {
              const active = lang === code;
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => onChangeLang(code)}
                  aria-pressed={active}
                  className={`relative min-h-[44px] min-w-[44px] cursor-pointer rounded-md px-2 text-xs font-bold uppercase tracking-wide transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DC2626] ${
                    active ? 'text-white' : 'text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="active-lang-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      className="absolute inset-0 rounded-md bg-[#0F172A]"
                    />
                  )}
                  <span className="relative z-10">{code}</span>
                </button>
              );
            })}
          </div>

          <a
            href="tel:+48580000000"
            aria-label={t.hero.phoneAria}
            className="hidden min-h-[44px] items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 text-xs font-semibold text-[#0F172A] transition-colors duration-150 hover:border-[#DC2626] hover:text-[#DC2626] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DC2626] xl:inline-flex"
          >
            <Phone className="h-3.5 w-3.5 text-[#DC2626]" aria-hidden="true" />
            <span className="font-mono-tech whitespace-nowrap">{t.hero.phoneDisplay}</span>
          </a>

          <a
            href="#rezerwacja"
            className="hidden min-h-[44px] items-center justify-center rounded-lg bg-[#DC2626] px-4 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#B91C1C] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DC2626] sm:inline-flex"
          >
            {t.nav.cta}
          </a>

          <button
            ref={menuButtonRef}
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={mobileOpen ? t.nav.closeMenu : t.nav.openMenu}
            className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#0F172A] transition-colors hover:bg-[#F1F5F9] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DC2626] lg:hidden"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              key="mobile-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setMobileOpen(false)}
              aria-hidden="true"
              className="fixed inset-0 top-[65px] z-40 bg-[#0F172A]/45 backdrop-blur-[2px] lg:hidden"
            />
            <motion.div
              id="mobile-nav-drawer"
              key="mobile-drawer"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className="relative z-50 border-t border-[#E2E8F0] bg-white px-4 pb-5 pt-3 shadow-lg lg:hidden"
            >
              <nav aria-label={t.nav.mobileNavAria} className="flex flex-col gap-1.5">
                {navLinks.map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className="flex min-h-[48px] items-center rounded-lg px-3 text-base font-semibold text-[#0F172A] hover:bg-[#F1F5F9] hover:text-[#DC2626] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DC2626]"
                  >
                    {item.label}
                  </a>
                ))}
                <a
                  href="#rezerwacja"
                  onClick={() => setMobileOpen(false)}
                  className="mt-2 flex min-h-[48px] items-center justify-center rounded-lg bg-[#DC2626] px-4 text-base font-semibold text-white hover:bg-[#B91C1C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DC2626]"
                >
                  {t.nav.cta}
                </a>
              </nav>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </header>
  );
}
