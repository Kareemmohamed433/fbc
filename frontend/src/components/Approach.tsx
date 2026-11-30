import React from 'react';
import { Database, Search, TrendingUp, CheckCircle2, Sparkles } from 'lucide-react';
import { Language, translations } from '../i18n/translations';
import { SectionContainer } from './ui/SectionContainer';
import { SectionHeader } from './ui/SectionHeader';
import { Card } from './ui/Card';
import { IconBox } from './ui/IconBox';
import { ImageCard } from './ui/ImageCard';

interface ApproachProps {
  lang: Language;
}

export const Approach: React.FC<ApproachProps> = ({ lang }) => {
  const t = translations[lang];
  const stepIcons = [Database, Search, TrendingUp];

  return (
    <SectionContainer id="approach" className="bg-[#0c0c10]/50">
      {/* Section Header */}
      <SectionHeader
        badge={t.approach.badge}
        badgeIcon={Sparkles}
        title={t.approach.title}
        subtitle={t.approach.subtitle}
        description={t.approach.intro}
        lang={lang}
      />

      {/* Editorial Alternating Showcase */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch mb-12">
        {/* Left Column: Visual Storytelling Image (Balanced Height) */}
        <div className="lg:col-span-5 flex flex-col">
          <ImageCard
            src="https://images.unsplash.com/photo-1551836022-d5d88e9218df?q=80&w=1200&auto=format&fit=crop"
            alt="F.B.C Strategic Consulting Session"
            badge="EXECUTIVE DIAGNOSTIC DISCIPLINE"
            caption="Transforming CRM activity into commercial intelligence."
            className="h-full flex flex-col justify-between"
            imageClassName="h-full min-h-[460px] lg:min-h-[520px]"
          />
        </div>

        {/* Right Column: The 3 Sequential Steps */}
        <div className="lg:col-span-7 flex flex-col justify-between gap-4">
          {t.approach.steps.map((item, idx) => {
            const Icon = stepIcons[idx % stepIcons.length];
            return (
              <Card
                key={idx}
                className="!p-6 flex-1 flex flex-col justify-between hover:!border-[#dfba73]/50"
              >
                <div className="flex items-start gap-5">
                  {/* Fixed 48px IconBox with Step Number below */}
                  <div className="flex flex-col items-center shrink-0">
                    <IconBox icon={Icon} />
                    <span className="text-xs font-mono font-bold text-[#dfba73]/70 mt-2">
                      {item.num}
                    </span>
                  </div>

                  {/* Step Content */}
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <h3 className="title-card font-bold text-ivory-100 font-heading">
                        <bdi dir="ltr">{item.step}</bdi>
                      </h3>
                      <span className="text-xs font-mono px-2.5 py-0.5 rounded-full bg-[#dfba73]/10 border border-[var(--border-subtle)] text-[#dfba73] whitespace-nowrap">
                        {item.highlight}
                      </span>
                    </div>

                    <p className="text-sm text-paragraph leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Process Connector Bar */}
      <div className="rounded-2xl p-6 bg-[#0c0c10] border border-[var(--border-subtle)] flex flex-wrap items-center justify-around gap-4 text-center">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-accent-gold shrink-0" />
          <span className="text-sm font-medium text-ivory-200">No Theoretical Assumptions</span>
        </div>
        <div className="h-5 w-px bg-[var(--border-subtle)] hidden sm:block" />
        <div className="flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-accent-gold shrink-0" />
          <span className="text-sm font-medium text-ivory-200">Quantified Growth Scoring</span>
        </div>
        <div className="h-5 w-px bg-[var(--border-subtle)] hidden sm:block" />
        <div className="flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-accent-gold shrink-0" />
          <span className="text-sm font-medium text-ivory-200">Executive Priority Ranking</span>
        </div>
      </div>
    </SectionContainer>
  );
};
