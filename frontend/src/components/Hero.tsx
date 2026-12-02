import React from 'react';
import { ArrowDown, Compass, Sparkles, CalendarCheck } from 'lucide-react';
import { Language, translations } from '../i18n/translations';

interface HeroProps {
  lang: Language;
  onOpenAuth: (mode: 'login' | 'register') => void;
}

export const Hero: React.FC<HeroProps> = ({ lang, onOpenAuth }) => {
  const t = translations[lang];

  const handleScrollToIndustries = (e: React.MouseEvent) => {
    e.preventDefault();
    const el = document.getElementById('expertise');
    if (el) {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
    }
  };

  return (
    <section
      id="home"
      className="relative min-h-[96vh] flex items-center overflow-hidden pt-28 pb-16"
    >
      {/* Background: Photorealistic Executive Boardroom at Night */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        <img
          src="/hero-boardroom.jpg"
          alt="F.B.C Executive Boardroom"
          className="w-full h-full object-cover object-center scale-[1.02]"
        />

        {/* Ambient Top & Bottom Depth Gradients */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#070709] via-transparent to-[#070709]" />

        {/* Directional Shading: Right 50% dark overlay for crisp Arabic text readability */}
        <div
          className="absolute inset-0 hidden lg:block"
          style={{
            background:
              lang === 'ar'
                ? 'linear-gradient(to left, #070709 0%, rgba(7, 7, 9, 0.96) 38%, rgba(7, 7, 9, 0.78) 58%, rgba(7, 7, 9, 0.35) 82%, transparent 100%)'
                : 'linear-gradient(to right, #070709 0%, rgba(7, 7, 9, 0.96) 38%, rgba(7, 7, 9, 0.78) 58%, rgba(7, 7, 9, 0.35) 82%, transparent 100%)',
          }}
        />

        {/* Mobile & Tablet Full Backdrop Darkener for pristine legibility */}
        <div className="absolute inset-0 lg:hidden bg-[#070709]/85 backdrop-blur-[2px]" />

        {/* Wall-Mounted Display on the Left: Abstract Golden Financial Charts */}
        <div
          className="absolute hidden lg:block pointer-events-none chart-screen-glow"
          style={{
            left: lang === 'ar' ? '18.5%' : 'auto',
            right: lang === 'ar' ? 'auto' : '18.5%',
            top: '31%',
            width: '23.5%',
            height: '27.5%',
          }}
        >
          {/* Subtle Ambient Display Glow */}
          <div className="absolute inset-0 bg-[#dfba73]/10 rounded-sm blur-md" />

          {/* Abstract Golden Data SVG Chart without text or numbers */}
          <svg
            className="w-full h-full p-3 opacity-80 mix-blend-screen"
            viewBox="0 0 320 180"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <linearGradient id="goldCurveGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#dfba73" stopOpacity="0.4" />
                <stop offset="100%" stopColor="#dfba73" stopOpacity="0.0" />
              </linearGradient>
              <linearGradient id="goldLineGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#8e6f42" />
                <stop offset="50%" stopColor="#dfba73" />
                <stop offset="100%" stopColor="#fff4dc" />
              </linearGradient>
              <linearGradient id="goldBarGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#dfba73" stopOpacity="0.65" />
                <stop offset="100%" stopColor="#8e6f42" stopOpacity="0.1" />
              </linearGradient>
            </defs>

            {/* Subtle Grid Lines */}
            <line x1="20" y1="35" x2="300" y2="35" stroke="#dfba73" strokeOpacity="0.12" strokeDasharray="3 3" />
            <line x1="20" y1="75" x2="300" y2="75" stroke="#dfba73" strokeOpacity="0.12" strokeDasharray="3 3" />
            <line x1="20" y1="115" x2="300" y2="115" stroke="#dfba73" strokeOpacity="0.12" strokeDasharray="3 3" />
            <line x1="20" y1="150" x2="300" y2="150" stroke="#dfba73" strokeOpacity="0.2" />

            {/* Abstract Financial Bars (Volume / Distribution) */}
            <rect x="35" y="105" width="8" height="45" rx="1.5" fill="url(#goldBarGrad)" />
            <rect x="55" y="85" width="8" height="65" rx="1.5" fill="url(#goldBarGrad)" />
            <rect x="75" y="115" width="8" height="35" rx="1.5" fill="url(#goldBarGrad)" />
            <rect x="95" y="70" width="8" height="80" rx="1.5" fill="url(#goldBarGrad)" />
            <rect x="115" y="95" width="8" height="55" rx="1.5" fill="url(#goldBarGrad)" />
            <rect x="135" y="60" width="8" height="90" rx="1.5" fill="url(#goldBarGrad)" />
            <rect x="155" y="80" width="8" height="70" rx="1.5" fill="url(#goldBarGrad)" />
            <rect x="175" y="50" width="8" height="100" rx="1.5" fill="url(#goldBarGrad)" />
            <rect x="195" y="65" width="8" height="85" rx="1.5" fill="url(#goldBarGrad)" />
            <rect x="215" y="40" width="8" height="110" rx="1.5" fill="url(#goldBarGrad)" />
            <rect x="235" y="55" width="8" height="95" rx="1.5" fill="url(#goldBarGrad)" />
            <rect x="255" y="30" width="8" height="120" rx="1.5" fill="url(#goldBarGrad)" />
            <rect x="275" y="45" width="8" height="105" rx="1.5" fill="url(#goldBarGrad)" />

            {/* Glowing Golden Trend Curve Area */}
            <path
              d="M 25 130 Q 80 110 130 75 T 215 50 T 295 25 L 295 150 L 25 150 Z"
              fill="url(#goldCurveGrad)"
            />

            {/* Glowing Golden Trend Line */}
            <path
              d="M 25 130 Q 80 110 130 75 T 215 50 T 295 25"
              fill="none"
              stroke="url(#goldLineGrad)"
              strokeWidth="2.5"
              strokeLinecap="round"
            />

            {/* Key Analytic Pivot Dots */}
            <circle cx="130" cy="75" r="3.5" fill="#fff4dc" />
            <circle cx="215" cy="50" r="3.5" fill="#dfba73" />
            <circle cx="295" cy="25" r="4" fill="#dfba73" />
            <circle cx="295" cy="25" r="7" stroke="#dfba73" strokeOpacity="0.4" strokeWidth="1.5" />
          </svg>
        </div>
      </div>

      {/* Hero Content Container */}
      <div className="section-container relative z-10 w-full py-8">
        <div className="max-w-[1400px] mx-auto flex flex-col items-start text-start">
          <div className="max-w-[720px] lg:max-w-[680px]">
            {/* 1. Animated Golden Identity Strip */}
            <div className="mb-5 animate-fadeIn">
              <div className="golden-beam-badge shadow-gold-sm">
                <div className="golden-beam-badge-inner">
                  <Sparkles className="w-3.5 h-3.5 text-accent-gold shrink-0 animate-pulse" />
                  <span className="font-mono text-xs sm:text-[13px] font-semibold tracking-wider text-[#dfba73] uppercase">
                    {t.hero.badge}
                  </span>
                </div>
              </div>
            </div>

            {/* 2. Official Brand Identifiers */}
            <div className="flex items-center gap-2.5 mb-4 text-xs font-mono tracking-widest text-[#dfba73]/80 uppercase">
              <span className="font-bold text-[#dfba73]">{t.hero.brandName}</span>
              <span className="text-[#dfba73]/40">•</span>
              <span className="text-ivory-200/90">{t.hero.slogan}</span>
            </div>

            {/* 3. Main Headline (H1) */}
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-[3.25rem] font-bold text-ivory-50 font-heading leading-[1.2] tracking-tight mb-4">
              {t.hero.headline}
            </h1>

            {/* 4. Golden Subheadline */}
            <h2 className="text-xl sm:text-2xl md:text-[1.65rem] font-semibold text-gold-gradient font-heading leading-snug mb-5">
              {t.hero.subheadline}
            </h2>

            {/* 5. Supporting Description */}
            <p className="text-paragraph text-base sm:text-lg leading-relaxed text-ivory-200/90 mb-8 max-w-[620px]">
              {t.hero.subtext}
            </p>

            {/* 6. Call-to-Action Buttons */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 w-full sm:w-auto">
              {/* Primary Button: Book Diagnostic Session */}
              <button
                type="button"
                onClick={() => onOpenAuth('register')}
                className="btn-primary-gold flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-xl font-bold text-sm tracking-wide transition-all duration-300"
              >
                <CalendarCheck className="w-4 h-4 shrink-0 text-[#070709]" />
                <span>{t.hero.primaryBtn}</span>
              </button>

              {/* Secondary Button: Explore Industries We Serve */}
              <button
                type="button"
                onClick={handleScrollToIndustries}
                className="btn-secondary-gold flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-xl font-semibold text-sm tracking-wide transition-all duration-300"
              >
                <Compass className="w-4 h-4 shrink-0 text-accent-gold" />
                <span>{t.hero.exploreBtn}</span>
              </button>
            </div>

            {/* 7. Subtle Scroll Indicator */}
            <button
              type="button"
              onClick={handleScrollToIndustries}
              className="mt-12 inline-flex items-center gap-2.5 text-xs font-mono tracking-widest text-[#dfba73]/75 hover:text-[#dfba73] transition-colors cursor-pointer group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E5C78A] rounded"
            >
              <span>{t.hero.scrollHint}</span>
              <ArrowDown className="w-3.5 h-3.5 text-[#dfba73] group-hover:translate-y-1 transition-transform animate-bounce" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
