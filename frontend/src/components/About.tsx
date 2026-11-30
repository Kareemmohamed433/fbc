import React from 'react';
import { Eye, DollarSign, TrendingUp, Sparkles } from 'lucide-react';
import { Language, translations } from '../i18n/translations';
import { SectionContainer } from './ui/SectionContainer';
import { Card } from './ui/Card';
import { IconBox } from './ui/IconBox';
import { ImageCard } from './ui/ImageCard';

interface AboutProps {
  lang: Language;
}

export const About: React.FC<AboutProps> = ({ lang }) => {
  const t = translations[lang];

  const principles = [
    {
      icon: Eye,
      title: t.about.principle1.title,
      titleAr: t.about.principle1.titleAr,
      desc: t.about.principle1.desc
    },
    {
      icon: DollarSign,
      title: t.about.principle2.title,
      titleAr: t.about.principle2.titleAr,
      desc: t.about.principle2.desc
    },
    {
      icon: TrendingUp,
      title: t.about.principle3.title,
      titleAr: t.about.principle3.titleAr,
      desc: t.about.principle3.desc
    }
  ];

  return (
    <SectionContainer id="about" className="bg-[#0c0c10]/40">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
        {/* Left Column: Narrative & 3 Core Principles */}
        <div className="lg:col-span-7 flex flex-col justify-between">
          <div>
            <div className="fbc-badge mb-4">
              <Sparkles className="w-3.5 h-3.5 text-accent-gold" />
              <span>{t.about.badge}</span>
            </div>

            <h2 className="title-h2 font-extrabold text-ivory-100 font-heading mb-6 uppercase">
              <span className="text-gold-gradient block mb-1">
                Beyond Consulting.
              </span>
              <span>Towards Measurable Growth.</span>
            </h2>

            <p className="text-paragraph text-base sm:text-lg mb-6 leading-relaxed">
              {t.about.p1}
            </p>

            <p className="text-paragraph text-sm sm:text-base mb-8 leading-relaxed opacity-90">
              {t.about.p2}
            </p>
          </div>

          {/* Three Brand Principles: INSIGHT | INVESTMENT | GROWTH */}
          <div className="border-t border-[var(--border-subtle)] pt-6 mt-auto">
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#dfba73]">
                {t.about.principlesBadge}
              </span>
              <span className="text-xs font-mono text-[#dfba73]/70" dir="ltr">
                INSIGHT &bull; INVESTMENT &bull; GROWTH
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {principles.map((item, idx) => {
                return (
                  <Card key={idx} className="!p-5 hover:!border-[#dfba73]/50">
                    <IconBox icon={item.icon} className="mb-3 !w-10 !h-10 !rounded-lg" />
                    <h3 className="title-card font-bold text-ivory-100 font-heading mb-1 text-sm tracking-wide">
                      {lang === 'ar' ? item.titleAr : item.title}
                    </h3>
                    <p className="text-xs text-paragraph leading-relaxed mt-1">
                      {item.desc}
                    </p>
                  </Card>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column: Premium Business Image (Balanced Height) */}
        <div className="lg:col-span-5 flex flex-col">
          <ImageCard
            src="https://images.unsplash.com/photo-1497366216548-37526070297c?q=80&w=1200&auto=format&fit=crop"
            alt="Executive Boardroom F.B.C"
            badge="REAL ESTATE ADVISORY"
            caption="Building clarity and sustainable value across every client engagement."
            className="h-full flex flex-col justify-between"
            imageClassName="h-full min-h-[480px] lg:min-h-[580px]"
          />
        </div>
      </div>
    </SectionContainer>
  );
};
