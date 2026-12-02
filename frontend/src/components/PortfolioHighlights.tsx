import React from 'react';
import { 
  Clock, 
  FileText, 
  Download, 
  CheckCircle2, 
  ArrowUpRight, 
  Award,
  BarChart2,
  Calendar
} from 'lucide-react';
import { Language, translations } from '../i18n/translations';
import { SectionContainer } from './ui/SectionContainer';
import { SectionHeader } from './ui/SectionHeader';
import { Card } from './ui/Card';
import { ImageCard } from './ui/ImageCard';

interface PortfolioHighlightsProps {
  lang: Language;
}

export const PortfolioHighlights: React.FC<PortfolioHighlightsProps> = ({ lang }) => {
  const t = translations[lang];
  const downloadUrl = '/DOC-20261004-WA0033. (1).pdf';

  return (
    <SectionContainer id="portfolio" className="bg-[#0c0c10]/40">
      {/* Section Header */}
      <SectionHeader
        badge={t.portfolio.badge}
        badgeIcon={Award}
        title={t.portfolio.title}
        subtitle={t.portfolio.subtitle}
        lang={lang}
      />

      {/* 4-Phase Engagement Model with Progressive Timeline */}
      <div className="mb-20">
        <div className="flex items-center justify-between mb-8 border-b border-[var(--border-subtle)] pb-4">
          <h3 className="title-h3 font-bold text-ivory-100 font-heading flex items-center gap-3">
            <Clock className="w-5 h-5 text-accent-gold" />
            <span>{t.portfolio.phasesHeading}</span>
          </h3>
          <span className="text-xs font-mono text-[#dfba73] px-3 py-1 rounded-full bg-[#dfba73]/10 border border-[var(--border-subtle)]">
            <bdi dir="ltr">4-PHASE ROADMAP</bdi>
          </span>
        </div>

        {/* Timeline connector bar (Desktop visible) */}
        <div className="hidden lg:block relative mb-8">
          <div className="h-0.5 w-full bg-gradient-to-r from-[#dfba73]/20 via-[#dfba73] to-[#dfba73]/20" />
          <div className="absolute top-1/2 -translate-y-1/2 inset-x-0 flex justify-between px-12">
            {[1, 2, 3, 4].map((step) => (
              <div
                key={step}
                className="w-4 h-4 rounded-full bg-[#070709] border-2 border-[#dfba73] shadow-[0_0_10px_#dfba73]"
              />
            ))}
          </div>
        </div>

        {/* 4 Phase Cards (Equal Height, Separated Phase and Duration, Hierarchical English subtitle) */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
          {t.portfolio.phases.map((item, idx) => {
            // Split title if parenthesized
            const hasParen = item.name.includes('(') && item.name.includes(')');
            let mainTitle = item.name;
            let subTitleEn = '';
            if (hasParen) {
              const match = item.name.match(/^(.*?)\s*\((.*?)\)$/);
              if (match) {
                mainTitle = match[1];
                subTitleEn = match[2];
              }
            }

            return (
              <Card
                key={idx}
                className="flex flex-col justify-between group relative h-full hover:border-[#dfba73]/40 transition-colors"
              >
                <div className="flex flex-col flex-1">
                  {/* Phase on one line, Duration on a separate line below it */}
                  <div className="flex flex-col gap-1.5 mb-4">
                    <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-[#dfba73]/15 text-[#dfba73] border border-[var(--border-subtle)] w-fit whitespace-nowrap">
                      <bdi dir="ltr">{item.phase}</bdi>
                    </span>
                    <span className="text-xs font-medium text-[#dfba73]/90 flex items-center gap-1.5 mt-0.5">
                      <Calendar className="w-3.5 h-3.5 text-accent-gold shrink-0" />
                      <span className="font-medium tracking-normal leading-normal">{item.time}</span>
                    </span>
                  </div>

                  {/* Title with English part on a separate smaller line */}
                  <h4 className="text-[17px] font-bold text-ivory-100 mb-1 group-hover:text-[#dfba73] transition-colors leading-snug">
                    {mainTitle}
                  </h4>
                  {subTitleEn && (
                    <p className="text-xs font-medium text-[#dfba73]/80 mb-3 tracking-wide" dir="ltr">
                      {subTitleEn}
                    </p>
                  )}

                  <p className="text-sm font-normal text-paragraph leading-relaxed mt-2 text-start flex-1">
                    {item.desc}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs font-medium text-[#dfba73] group-hover:translate-x-1 transition-transform rtl:group-hover:-translate-x-1">
                  <span>Structured Deliverable</span>
                  <ArrowUpRight className="w-4 h-4 rtl:rotate-[-90deg] shrink-0" />
                </div>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Executive Value Highlights & Alternating Image (Balanced Height) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch mb-16">
        {/* Left Column: Executive Strategy Image */}
        <div className="lg:col-span-5 flex flex-col">
          <ImageCard
            src="https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?q=80&w=1200&auto=format&fit=crop"
            alt="Executive Portfolio Review"
            badge="MANAGEMENT VALUE"
            caption="Precision, accountability, and clarity across the commercial pipeline."
            className="h-full flex flex-col justify-between"
            imageClassName="h-full min-h-[420px] lg:min-h-[480px]"
          />
        </div>

        {/* Right Column: Value Cards */}
        <div className="lg:col-span-7 flex flex-col justify-between gap-4">
          <div className="flex items-center gap-3 mb-2">
            <BarChart2 className="w-6 h-6 text-accent-gold" />
            <h3 className="title-h3 font-bold text-ivory-100 font-heading">
              {t.portfolio.valueHeading}
            </h3>
          </div>

          <div className="space-y-4 flex-1 flex flex-col justify-between">
            {t.portfolio.values.map((v, idx) => (
              <Card
                key={idx}
                className="!p-5 flex-1 flex flex-col justify-center"
              >
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-xl bg-[#0c0c10] border border-[var(--border-subtle)] flex items-center justify-center text-accent-gold shrink-0 mt-0.5">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="title-card font-bold text-ivory-100 mb-1">
                      {v.title}
                    </h4>
                    <p className="text-sm text-paragraph leading-relaxed">
                      {v.desc}
                    </p>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </div>

      {/* Discreet Download Box for Original Company Profile PDF */}
      <div className="rounded-2xl p-6 sm:p-8 bg-[#0c0c10] border border-[var(--border-subtle)] flex flex-col sm:flex-row items-center justify-between gap-6 shadow-dark-card">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-[#121218] border border-[var(--border-subtle)] flex items-center justify-center text-accent-gold shrink-0 shadow-gold-sm">
            <FileText className="w-6 h-6" />
          </div>
          <div>
            <h4 className="title-card font-bold text-ivory-100 font-heading">
              {t.portfolio.downloadDocTitle}
            </h4>
            <p className="text-sm text-paragraph mt-0.5">
              {t.portfolio.downloadDocSubtitle}
            </p>
          </div>
        </div>

        <a
          href={downloadUrl}
          download="DOC-20261004-WA0033. (1).pdf"
          className="btn-primary text-xs shrink-0 flex items-center gap-2"
        >
          <Download className="w-4 h-4" />
          <span>{t.portfolio.downloadBtn}</span>
          <span className="font-mono text-[11px] opacity-80">
            (<bdi dir="ltr">3.8 MB</bdi>)
          </span>
        </a>
      </div>
    </SectionContainer>
  );
};
