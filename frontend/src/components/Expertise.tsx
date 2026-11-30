import React from 'react';
import { Building2, Briefcase, TrendingUp, ChevronRight, ChevronLeft } from 'lucide-react';
import { Language, translations } from '../i18n/translations';
import { SectionContainer } from './ui/SectionContainer';
import { SectionHeader } from './ui/SectionHeader';
import { Card } from './ui/Card';
import { IconBox } from './ui/IconBox';

interface ExpertiseProps {
  lang: Language;
}

export const Expertise: React.FC<ExpertiseProps> = ({ lang }) => {
  const t = translations[lang];

  const sectorImages = [
    "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?q=80&w=1000&auto=format&fit=crop", // Property Developers
    "https://images.unsplash.com/photo-1560518883-ce09059eeffa?q=80&w=1000&auto=format&fit=crop", // Brokerages
    "https://images.unsplash.com/photo-1507679799987-c73779587ccf?q=80&w=1000&auto=format&fit=crop"  // Commercial Enterprises
  ];

  const sectorIcons = [Building2, Briefcase, TrendingUp];

  return (
    <SectionContainer id="expertise" className="bg-[#070709]">
      {/* Section Header */}
      <SectionHeader
        badge={t.expertise.badge}
        title={t.expertise.title}
        subtitle={t.expertise.subtitle}
        lang={lang}
      />

      {/* 3 Industry Cards with Equal Height & Pinned Footer */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
        {t.expertise.sectors.map((sector, idx) => {
          const Icon = sectorIcons[idx % sectorIcons.length];
          const img = sectorImages[idx % sectorImages.length];

          return (
            <Card
              key={sector.id}
              className="!p-0 overflow-hidden flex flex-col justify-between group"
            >
              {/* Image Header with Overlay */}
              <div className="relative h-56 overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-t from-[#070709] via-[#070709]/40 to-transparent z-10" />
                <img
                  src={img}
                  alt={sector.title}
                  className="w-full h-full object-cover transform group-hover:scale-110 transition-transform duration-700 ease-out"
                  loading="lazy"
                />
                <div className="absolute top-4 inset-inline-start-4 z-20">
                  <IconBox icon={Icon} className="bg-[#0c0c10]/90 !w-10 !h-10" />
                </div>
                <div className="absolute bottom-3 inset-inline-start-4 inset-inline-end-4 z-20">
                  <span className="text-xs font-mono tracking-wider text-[#dfba73] uppercase bg-[#070709]/80 px-2.5 py-0.5 rounded border border-[var(--border-subtle)]">
                    {sector.tag}
                  </span>
                </div>
              </div>

              {/* Card Body */}
              <div className="p-6 flex-1 flex flex-col justify-between">
                <div>
                  <h3 className="title-card font-bold text-ivory-100 mb-1 group-hover:text-[#dfba73] transition-colors font-heading">
                    {sector.title}
                  </h3>
                  <p className="text-xs font-mono text-[#dfba73]/80 mb-3 uppercase tracking-wider" dir="ltr">
                    {sector.titleEn}
                  </p>
                  <p className="text-sm text-paragraph leading-relaxed">
                    {sector.desc}
                  </p>
                </div>

                {/* Card Footer (Pinned to bottom) */}
                <div className="mt-6 pt-4 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs font-semibold text-[#dfba73] group-hover:translate-x-1 transition-transform rtl:group-hover:-translate-x-1">
                  <span>{lang === 'ar' ? 'فحص تشخيصي متخصص' : 'Targeted Diagnostic'}</span>
                  {lang === 'ar' ? (
                    <ChevronLeft className="w-4 h-4" />
                  ) : (
                    <ChevronRight className="w-4 h-4" />
                  )}
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </SectionContainer>
  );
};
