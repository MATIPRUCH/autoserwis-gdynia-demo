import type { Language } from '../types';
import { COPY } from '../i18n/translations';

interface WorkshopShowcaseProps {
  lang: Language;
}

export function WorkshopShowcase({ lang }: WorkshopShowcaseProps) {
  const t = COPY[lang].standards;

  return (
    <section id="stanowiska" className="bg-white py-14 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <h2 className="font-display text-2xl font-extrabold tracking-tight text-[#0F172A] sm:text-4xl">
            {t.heading}
          </h2>
          <p className="mt-3 text-base leading-relaxed text-[#475569] sm:text-lg">{t.lead}</p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
          {t.pillars.map((pillar) => (
            <div
              key={pillar.title}
              className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-6 transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-sm"
            >
              <span className="inline-flex rounded-md bg-[#0F172A] px-3 py-1 text-sm font-medium text-white">
                {pillar.tag}
              </span>
              <h3 className="font-display mt-4 text-lg font-bold text-[#0F172A]">{pillar.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#475569]">{pillar.desc}</p>
            </div>
          ))}
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-3">
          {t.photos.map((photo) => (
            <div
              key={photo.src}
              className="group aspect-square w-full overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#F1F5F9]"
            >
              <img
                src={photo.src}
                alt={photo.alt}
                width={photo.width}
                height={photo.height}
                loading="lazy"
                className="h-full w-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.03]"
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
