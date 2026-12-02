import React from 'react';
import {
  Building2,
  GraduationCap,
  HeartPulse,
  Factory,
  BriefcaseBusiness,
  Hotel,
  ShoppingBag,
  MonitorCog,
  ChevronRight,
  ChevronLeft,
  CheckCircle2,
  Sparkles,
  LucideIcon
} from 'lucide-react';
import { Language, translations } from '../i18n/translations';
import { SectionContainer } from './ui/SectionContainer';
import { SectionHeader } from './ui/SectionHeader';
import { IconBox } from './ui/IconBox';

interface ExpertiseProps {
  lang: Language;
  onOpenAuth?: (mode: 'login' | 'register') => void;
}

const SECTOR_ICONS: Record<string, LucideIcon> = {
  real_estate: Building2,
  education: GraduationCap,
  healthcare: HeartPulse,
  manufacturing: Factory,
  professional_services: BriefcaseBusiness,
  hospitality: Hotel,
  retail_ecommerce: ShoppingBag,
  saas_technology: MonitorCog,
};

export const Expertise: React.FC<ExpertiseProps> = ({ lang, onOpenAuth }) => {
  const t = translations[lang];
  const isRtl = lang === 'ar';

  // The badge string may contain both languages ("المجال الأساسي | CORE INDUSTRY").
  // Show only the part that matches the current page language.
  const coreBadgeText = (() => {
    const parts = String(t.expertise.coreBadge)
      .split('|')
      .map((s) => s.trim())
      .filter(Boolean);
    const arabicPart = parts.find((p) => /[\u0600-\u06FF]/.test(p));
    const latinPart = parts.find((p) => !/[\u0600-\u06FF]/.test(p));
    return (isRtl ? arabicPart : latinPart) ?? parts[0] ?? '';
  })();

  const handleCardAction = () => {
    if (onOpenAuth) {
      onOpenAuth('register');
      return;
    }
    document.getElementById('approach')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <SectionContainer id="expertise" className="bg-[#101010]">
      <SectionHeader
        badge={t.expertise.badge}
        title={t.expertise.title}
        subtitle={t.expertise.subtitle}
        lang={lang}
      />

      {/* Balanced 8-Industry Responsive Grid: 1 col mobile, 2 cols tablet, 3 cols laptop, 4 cols desktop */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 lg:gap-6 items-stretch">
        {t.expertise.sectors.map((sector) => {
          const Icon = SECTOR_ICONS[sector.id] || Building2;
          const isFeatured = Boolean(sector.featured);

          return (
            <article
              key={sector.id}
              className={`relative rounded-2xl p-6 flex flex-col justify-between transition-all duration-300 group h-full min-w-0 ${isFeatured
                ? 'bg-gradient-to-br from-[#1a1610] via-[#131214] to-[#0d0d10] border border-[#C6A15B]/80 hover:border-[#E5C78A] shadow-[0_0_32px_rgba(198,161,91,0.14)]'
                : 'bg-[#0e0e12] border border-[#C6A15B]/20 hover:border-[#C6A15B]/55 hover:bg-[#131318]'
                }`}
            >
              {/* Subtle top gold highlight line for featured core industry */}
              {isFeatured && (
                <div className="absolute top-0 inset-x-6 h-px bg-gradient-to-r from-transparent via-[#E5C78A] to-transparent" />
              )}

              <div className="min-w-0">
                {/* Header Row: Industry Icon + Optional Core Badge */}
                <div className="flex items-start justify-between gap-2 mb-4 min-w-0">
                  <IconBox
                    icon={Icon}
                    className={`!w-11 !h-11 !rounded-xl shrink-0 transition-colors ${isFeatured
                      ? 'bg-[#C6A15B]/20 border-[#E5C78A]/50 text-[#E5C78A]'
                      : 'bg-[#17171d] border-[#C6A15B]/25 text-[#C6A15B] group-hover:border-[#C6A15B]/50'
                      }`}
                  />

                  {isFeatured && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#C6A15B]/15 border border-[#E5C78A]/40 text-[10px] font-semibold tracking-wide text-[#E5C78A] whitespace-nowrap">
                      <Sparkles className="w-3 h-3 shrink-0" />
                      <span>{coreBadgeText}</span>
                    </span>
                  )}
                </div>

                {/* Primary & Secondary Industry Names */}
                <h3 className="text-lg font-bold text-ivory-100 group-hover:text-[#E5C78A] transition-colors font-heading leading-snug">
                  {sector.title}
                </h3>
                <p
                  className="text-xs font-medium text-[#C6A15B]/85 mt-1 mb-3 tracking-wide"
                  dir={isRtl ? 'ltr' : 'rtl'}
                >
                  {sector.titleEn}
                </p>

                {/* Short Description */}
                <p className="text-sm text-ivory-300/90 leading-relaxed mb-4">
                  {sector.desc}
                </p>

                {/* Operational Focus Areas */}
                <ul className="space-y-1.5 pt-3 border-t border-[#C6A15B]/15">
                  {sector.focusAreas.map((area, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2 text-xs text-ivory-200/85 leading-relaxed"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#C6A15B] shrink-0 mt-0.5" />
                      <span>{area}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Discovery CTA */}
              <div className="mt-5 pt-4 border-t border-[#C6A15B]/15">
                <button
                  type="button"
                  onClick={handleCardAction}
                  className={`w-full flex items-center justify-between text-xs font-semibold transition-colors rounded-lg py-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E5C78A] ${isFeatured
                    ? 'text-[#E5C78A] hover:text-[#FFF3D6]'
                    : 'text-[#C6A15B] hover:text-[#E5C78A]'
                    }`}
                >
                  <span>{t.expertise.discoverCta}</span>
                  {isRtl ? (
                    <ChevronLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
                  ) : (
                    <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                  )}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </SectionContainer>
  );
};