import { useEffect, useState } from 'react';
import { MotionConfig } from 'motion/react';
import { FALLBACK_BOOKINGS, FALLBACK_SERVICES } from './data/fallbackServices';
import { COPY } from './i18n/translations';
import { fetchBookings, fetchServices } from './lib/api';
import type { BookingSummary, Language, ServiceItem } from './types';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { WorkshopShowcase } from './components/WorkshopShowcase';
import { ServicesCalculator } from './components/ServicesCalculator';
import { LocationSection } from './components/LocationSection';
import { BookingSection } from './components/BookingSection';
import { Footer } from './components/Footer';

export function App() {
  const [lang, setLang] = useState<Language>('pl');
  const [services, setServices] = useState<ServiceItem[]>(FALLBACK_SERVICES);
  const [bookings, setBookings] = useState<BookingSummary[]>(FALLBACK_BOOKINGS);
  const [dataMode, setDataMode] = useState<'sqlite' | 'demo'>('demo');
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>(['diagnostyka-obd']);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    let active = true;
    Promise.all([fetchServices(), fetchBookings()]).then(([svcRes, bkgRes]) => {
      if (!active) return;
      setServices(svcRes.services);
      setDataMode(svcRes.mode);
      setBookings(bkgRes.bookings);
    });
    return () => {
      active = false;
    };
  }, []);

  function toggleSlug(slug: string) {
    setSelectedSlugs((prev) =>
      prev.includes(slug) ? prev.filter((item) => item !== slug) : [...prev, slug]
    );
  }

  function handleProceedToBooking() {
    if (selectedSlugs.length === 0 && services.length > 0) {
      setSelectedSlugs([services[0].slug]);
    }
    const target = document.getElementById('rezerwacja');
    if (target) {
      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      target.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'start' });
    }
    const nameInput = document.getElementById('booking-name');
    if (nameInput instanceof HTMLInputElement) {
      window.setTimeout(() => nameInput.focus({ preventScroll: true }), 420);
    }
  }

  function handleBookingCreated(newBooking: BookingSummary) {
    setBookings((prev) => [newBooking, ...prev].slice(0, 12));
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-[#0F172A] focus:px-4 focus:py-3 focus:text-sm focus:font-semibold focus:text-white"
        >
          {COPY[lang].skipToContent}
        </a>

        <Header lang={lang} onChangeLang={setLang} />

        <main id="main-content">
          <Hero lang={lang} />
          <WorkshopShowcase lang={lang} />
          <ServicesCalculator
            lang={lang}
            services={services}
            selectedSlugs={selectedSlugs}
            onToggleSlug={toggleSlug}
            onSetSlugs={setSelectedSlugs}
            onProceedToBooking={handleProceedToBooking}
            dataMode={dataMode}
          />
          <LocationSection lang={lang} />
          <BookingSection
            lang={lang}
            services={services}
            selectedSlugs={selectedSlugs}
            onToggleSlug={toggleSlug}
            bookings={bookings}
            onBookingCreated={handleBookingCreated}
          />
        </main>

        <Footer lang={lang} />
      </div>
    </MotionConfig>
  );
}

export default App;
