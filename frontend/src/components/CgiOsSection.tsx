import React from 'react';
import { 
  Activity, 
  Layers, 
  ShieldAlert, 
  Cpu, 
  CheckCircle2,
  TrendingDown
} from 'lucide-react';
import { Language, translations } from '../i18n/translations';
import { SectionContainer } from './ui/SectionContainer';
import { SectionHeader } from './ui/SectionHeader';
import { Card } from './ui/Card';
import { IconBox } from './ui/IconBox';
import { ImageCard } from './ui/ImageCard';

interface CgiOsSectionProps {
  lang: Language;
}

export const CgiOsSection: React.FC<CgiOsSectionProps> = ({ lang }) => {
  const t = translations[lang];

  return (
    <SectionContainer id="cgios" className="bg-[#070709]">
      {/* Section Header */}
      <SectionHeader
        badge={t.cgios.badge}
        badgeIcon={Cpu}
        title={t.cgios.title}
        subtitle={t.cgios.subtitle}
        lang={lang}
      />

      {/* Core Insight Quote Banner */}
      <div className="rounded-2xl p-6 sm:p-8 bg-[#0c0c10] border border-[var(--border-subtle)] shadow-gold-sm text-center relative overflow-hidden mb-16 max-w-[960px] mx-auto">
        <div className="absolute top-0 inset-x-0 h-0.5 bg-gradient-to-r from-transparent via-[#dfba73] to-transparent" />
        <blockquote className="text-base sm:text-xl font-heading font-medium italic text-ivory-100 leading-relaxed">
          &ldquo;{t.cgios.quote}&rdquo;
        </blockquote>
      </div>

      {/* Part 1: Where Revenue Leaks (4 Friction Points) */}
      <div className="mb-20">
        <div className="flex items-center justify-between mb-8 border-b border-[var(--border-subtle)] pb-4">
          <div className="flex items-center gap-3">
            <IconBox icon={ShieldAlert} className="!w-10 !h-10 !rounded-lg" />
            <h3 className="title-h3 font-bold text-ivory-100 font-heading">
              {lang === 'ar' ? (
                <>
                  أين تتسرب الإيرادات؟{' '}
                  <span className="text-sm font-mono text-[#dfba73]/80 font-normal" dir="ltr">
                    (4 Revenue Leakage Points)
                  </span>
                </>
              ) : (
                t.cgios.leakageHeading
              )}
            </h3>
          </div>
          <span className="text-xs font-mono text-[#dfba73] px-3 py-1 rounded-full bg-[#dfba73]/10 border border-[var(--border-subtle)]">
            <bdi dir="ltr">4 CORE CONSTRAINTS</bdi>
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
          {t.cgios.leakagePoints.map((point, idx) => (
            <Card
              key={point.id}
              className="flex flex-col justify-between group"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="font-mono font-bold text-xs px-2.5 py-1 rounded bg-[#dfba73]/15 text-[#dfba73] border border-[var(--border-subtle)]">
                    0{idx + 1}
                  </span>
                  <TrendingDown className="w-4 h-4 text-rose-400/80" />
                </div>
                <h4 className="title-card font-bold text-ivory-100 mb-2 group-hover:text-[#dfba73] transition-colors">
                  {point.title}
                </h4>
                <p className="text-sm text-paragraph leading-relaxed">
                  {point.desc}
                </p>
              </div>

              <div className="mt-6 pt-4 border-t border-[var(--border-subtle)] flex items-center gap-2 text-xs text-[#dfba73]/90">
                <CheckCircle2 className="w-3.5 h-3.5 text-accent-gold shrink-0" />
                <span>Quantified Diagnostic</span>
              </div>
            </Card>
          ))}
        </div>
      </div>

      {/* Part 2: Analytical Visual Image & The 4 Executive Modules (Balanced Height) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
        {/* Left: Analytical Visual Image */}
        <div className="lg:col-span-5 flex flex-col">
          <ImageCard
            src="https://images.unsplash.com/photo-1551288049-bebda4e38f71?q=80&w=1200&auto=format&fit=crop"
            alt="CGI-OS Commercial Growth Intelligence"
            badge="EXECUTIVE REVENUE ENGINE"
            caption="Diagnose the Revenue Engine. Identify Constraints. Build the Growth System."
            className="h-full flex flex-col justify-between"
            imageClassName="h-full min-h-[460px] lg:min-h-[540px]"
          />
        </div>

        {/* Right: The 4 Executive Intelligence Modules */}
        <div className="lg:col-span-7 flex flex-col justify-between">
          <div className="flex items-center gap-3 mb-6">
            <IconBox icon={Layers} className="!w-10 !h-10 !rounded-lg" />
            <h3 className="title-h3 font-bold text-ivory-100 font-heading">
              {t.cgios.modulesHeading}
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 flex-1">
            {t.cgios.modules.map((mod, idx) => (
              <Card
                key={idx}
                className="!p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-mono font-bold text-[#dfba73]/80">
                      <bdi dir="ltr">MODULE {mod.num}</bdi>
                    </span>
                    <Activity className="w-4 h-4 text-accent-gold" />
                  </div>
                  <h4 className="title-card font-bold text-ivory-100 mb-1 text-base">
                    {mod.title}
                  </h4>
                  <p className="text-xs font-mono text-[#dfba73]/80 mb-2 uppercase tracking-wide" dir="ltr">
                    {mod.titleEn}
                  </p>
                  <p className="text-sm text-paragraph leading-relaxed">
                    {mod.desc}
                  </p>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </div>
    </SectionContainer>
  );
};
