import { useMemo, useState } from 'react';
import { LayoutGroup, motion } from 'motion/react';
import { ArrowDownRight, Check, Clock, Database, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import type { Language, ServiceItem } from '../types';
import { COPY, getCategoryLabel, getServiceName } from '../i18n/translations';

interface ServicesCalculatorProps {
  lang: Language;
  services: ServiceItem[];
  selectedSlugs: string[];
  onToggleSlug: (slug: string) => void;
  onSetSlugs: (slugs: string[]) => void;
  onProceedToBooking: () => void;
  dataMode: 'sqlite' | 'demo';
}

export function ServicesCalculator({
  lang,
  services,
  selectedSlugs,
  onToggleSlug,
  onSetSlugs,
  onProceedToBooking,
  dataMode,
}: ServicesCalculatorProps) {
  const t = COPY[lang].calculator;
  const [activeCategory, setActiveCategory] = useState<string>('ALL');

  const categories = useMemo(() => {
    const unique = Array.from(new Set(services.map((s) => s.category)));
    return ['ALL', ...unique];
  }, [services]);

  const filteredServices = useMemo(() => {
    if (activeCategory === 'ALL') return services;
    return services.filter((s) => s.category === activeCategory);
  }, [services, activeCategory]);

  const selectedItems = useMemo(
    () => services.filter((s) => selectedSlugs.includes(s.slug)),
    [services, selectedSlugs]
  );

  const totals = useMemo(() => {
    const price = selectedItems.reduce((sum, item) => sum + item.price_from_pln, 0);
    const duration = selectedItems.reduce((sum, item) => sum + item.duration_min, 0);
    const maxWarranty = selectedItems.reduce(
      (max, item) => (item.warranty_months > max ? item.warranty_months : max),
      0
    );
    return { price, duration, maxWarranty };
  }, [selectedItems]);

  return (
    <section id="kalkulator" className="bg-[#0F172A] py-16 text-[#F8FAFC] sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <LayoutGroup id="calculator-group">
          <div className="flex flex-col justify-between gap-6 border-b border-[#1E293B] pb-8 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <div className="mb-4 inline-flex items-center gap-2 rounded-lg border border-[#334155] bg-[#1E293B] px-3 py-1.5 text-xs font-medium text-[#CBD5E1]">
                <Database className="h-3.5 w-3.5 text-[#F87171]" aria-hidden="true" />
                <span className="font-mono-tech">
                  {dataMode === 'sqlite' ? t.dbLive : t.dbDemo}
                </span>
              </div>
              <h2 className="font-display text-2xl font-extrabold tracking-tight text-white sm:text-4xl">
                {t.heading}
              </h2>
              <p className="mt-3 text-base leading-relaxed text-[#CBD5E1]">{t.subheading}</p>
            </div>

            <div
              role="tablist"
              aria-label={t.tabsAria}
              className="flex flex-wrap gap-2"
            >
              {categories.map((cat) => {
                const active = activeCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveCategory(cat)}
                    className={`relative min-h-[44px] cursor-pointer rounded-lg px-3.5 py-2 text-[13px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F87171] ${
                      active ? 'text-white' : 'bg-[#1E293B] text-[#CBD5E1] hover:text-white'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="calc-tab"
                        transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                        className="absolute inset-0 rounded-lg bg-[#DC2626]"
                      />
                    )}
                    <span className="relative z-10">
                      {cat === 'ALL' ? t.allCategories : getCategoryLabel(cat, lang)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-8 lg:content-start">
              {filteredServices.map((service) => {
                const isSelected = selectedSlugs.includes(service.slug);
                const serviceTitle = getServiceName(service, lang);
                return (
                  <button
                    key={service.slug}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => onToggleSlug(service.slug)}
                    className={`group flex min-h-[168px] cursor-pointer flex-col justify-between rounded-xl border p-5 text-left transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F87171] ${
                      isSelected
                        ? 'border-[#DC2626] bg-[#1E293B] ring-1 ring-[#DC2626]/60'
                        : 'border-[#334155] bg-[#1E293B]/75 hover:border-[#64748B] hover:bg-[#1E293B]'
                    }`}
                  >
                    <div className="flex w-full items-start justify-between gap-3">
                      <span className="inline-flex rounded-md border border-[#334155] bg-[#0F172A] px-2.5 py-1 text-xs font-medium text-[#CBD5E1]">
                        {getCategoryLabel(service.category, lang)}
                      </span>

                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md border transition-colors ${
                          isSelected
                            ? 'border-[#DC2626] bg-[#DC2626] text-white'
                            : 'border-[#475569] bg-[#0F172A] text-[#CBD5E1] group-hover:border-white group-hover:text-white'
                        }`}
                      >
                        {isSelected ? (
                          <Check className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Plus className="h-4 w-4" aria-hidden="true" />
                        )}
                      </span>
                    </div>

                    <h3 className="mt-4 text-base font-bold leading-snug text-white">
                      {serviceTitle}
                    </h3>

                    <div className="mt-5 flex w-full flex-wrap items-end justify-between gap-2 border-t border-[#334155] pt-4">
                      <div className="flex items-center gap-3 text-xs text-[#CBD5E1]">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-[#CBD5E1]" aria-hidden="true" />
                          <span className="font-mono-tech">
                            {service.duration_min} {t.minutes}
                          </span>
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <ShieldCheck className="h-3.5 w-3.5 text-[#CBD5E1]" aria-hidden="true" />
                          <span className="font-mono-tech">
                            {service.warranty_months} {t.warranty}
                          </span>
                        </span>
                      </div>

                      <div className="font-mono-tech text-right text-lg font-medium text-white">
                        <span className="mr-1 text-xs font-normal text-[#CBD5E1]">
                          {t.fromPrice}
                        </span>
                        {service.price_from_pln} {t.currency}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-4">
              <div className="rounded-xl border border-[#334155] bg-[#1E293B] p-6 lg:sticky lg:top-24">
                <div className="flex items-center justify-between gap-2 border-b border-[#334155] pb-3">
                  <h3 className="font-display text-lg font-bold text-white">{t.panelTitle}</h3>
                  {selectedItems.length > 0 && (
                    <button
                      type="button"
                      onClick={() => onSetSlugs([])}
                      className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-semibold text-[#CBD5E1] transition-colors hover:bg-[#0F172A] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t.clearAll}</span>
                    </button>
                  )}
                </div>

                {selectedItems.length === 0 ? (
                  <div className="py-6">
                    <p className="text-sm leading-relaxed text-[#CBD5E1]">{t.emptyHint}</p>
                    <button
                      type="button"
                      onClick={() => onSetSlugs(['diagnostyka-obd', 'serwis-olejowy'])}
                      className="mt-4 inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center rounded-lg border border-[#475569] bg-[#0F172A] px-4 py-2 text-xs font-semibold text-white transition-colors hover:border-[#DC2626] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                    >
                      {t.quickPreset}
                    </button>
                  </div>
                ) : (
                  <ul className="divide-y divide-[#334155] py-2">
                    {selectedItems.map((item) => {
                      const name = getServiceName(item, lang);
                      return (
                        <li key={item.slug} className="flex items-center justify-between gap-3 py-3">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-white">{name}</p>
                            <p className="font-mono-tech text-xs text-[#CBD5E1]">
                              {t.fromPrice} {item.price_from_pln} {t.currency} · {item.duration_min}{' '}
                              {t.minutes}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => onToggleSlug(item.slug)}
                            aria-label={`${t.removeItemAria}: ${name}`}
                            className="flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[#334155] bg-[#0F172A] text-base font-bold text-[#CBD5E1] transition-colors hover:border-[#DC2626] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                          >
                            ×
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}

                <dl className="mt-4 space-y-3 border-t border-[#334155] pt-4 text-sm">
                  <div className="flex items-center justify-between">
                    <dt className="text-[#CBD5E1]">{t.selectedCount}</dt>
                    <dd className="font-mono-tech font-medium text-white">{selectedItems.length}</dd>
                  </div>
                  <div className="flex items-center justify-between">
                    <dt className="text-[#CBD5E1]">{t.totalTime}</dt>
                    <dd className="font-mono-tech font-medium text-white">
                      {totals.duration} {t.minutes}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between">
                    <dt className="text-[#CBD5E1]">{t.maxWarranty}</dt>
                    <dd className="font-mono-tech font-medium text-white">
                      {totals.maxWarranty > 0 ? `${totals.maxWarranty} ${t.warranty}` : '—'}
                    </dd>
                  </div>
                  <div className="flex items-baseline justify-between border-t border-[#334155] pt-3">
                    <dt className="font-semibold text-white">{t.totalCost}</dt>
                    <dd className="font-mono-tech text-2xl font-bold text-white">
                      {totals.price > 0 ? `${t.fromPrice} ${totals.price} ${t.currency}` : '0 PLN'}
                    </dd>
                  </div>
                </dl>

                <button
                  type="button"
                  onClick={onProceedToBooking}
                  className="mt-6 inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#DC2626] px-5 py-3 text-sm font-semibold text-white transition-all duration-150 hover:bg-[#B91C1C] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <span>{t.transferCta}</span>
                  <ArrowDownRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </LayoutGroup>
      </div>
    </section>
  );
}
