import React, { useEffect, useState } from 'react';
import { Language, translations } from '../i18n/translations';

interface CinematicIntroProps {
  lang: Language;
  onFinish: () => void;
}

export const CinematicIntro: React.FC<CinematicIntroProps> = ({ lang, onFinish }) => {
  const [stage, setStage] = useState<number>(0);
  const [fadingOut, setFadingOut] = useState<boolean>(false);
  const t = translations[lang];

  useEffect(() => {
    // Check reduced motion preference
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      onFinish();
      return;
    }

    // Check session storage
    if (sessionStorage.getItem('fbc_intro_seen') === 'true') {
      onFinish();
      return;
    }

    // Sequence timing
    const t1 = setTimeout(() => setStage(1), 300);  // Architectural grid & silhouette
    const t2 = setTimeout(() => setStage(2), 1000); // Logo & F.B.C lettering reveal
    const t3 = setTimeout(() => setStage(3), 1800); // Tagline & Keywords reveal
    const t4 = setTimeout(() => {
      setFadingOut(true);
      setTimeout(() => {
        sessionStorage.setItem('fbc_intro_seen', 'true');
        onFinish();
      }, 700);
    }, 2800);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
    };
  }, [onFinish]);

  const handleSkip = () => {
    sessionStorage.setItem('fbc_intro_seen', 'true');
    setFadingOut(true);
    setTimeout(onFinish, 300);
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-charcoal-950 text-ivory-100 transition-opacity duration-700 select-none overflow-hidden ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Background Architectural Grid & Cinematic Lighting */}
      <div 
        className={`absolute inset-0 transition-opacity duration-1000 ${
          stage >= 1 ? 'opacity-25' : 'opacity-0'
        }`}
        style={{
          backgroundImage: `
            radial-gradient(circle at 50% 50%, rgba(223, 186, 115, 0.12) 0%, rgba(7, 7, 9, 0.95) 75%),
            linear-gradient(to right, rgba(223, 186, 115, 0.04) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(223, 186, 115, 0.04) 1px, transparent 1px)
          `,
          backgroundSize: '100% 100%, 60px 60px, 60px 60px'
        }}
      />

      {/* Subtle skyscraper architectural silhouette */}
      <div
        className={`absolute bottom-0 w-full h-1/2 flex justify-center items-end opacity-20 pointer-events-none transition-all duration-1000 transform ${
          stage >= 1 ? 'translate-y-0 opacity-20' : 'translate-y-12 opacity-0'
        }`}
      >
        <svg viewBox="0 0 1200 400" className="w-full max-w-5xl h-64 text-gold-500 fill-current">
          <polygon points="100,400 100,200 160,180 220,200 220,400" opacity="0.15" />
          <polygon points="260,400 260,120 340,90 420,120 420,400" opacity="0.25" />
          <polygon points="460,400 460,60 550,20 640,60 640,400" opacity="0.35" />
          <polygon points="680,400 680,140 760,110 840,140 840,400" opacity="0.25" />
          <polygon points="880,400 880,220 940,190 1000,220 1000,400" opacity="0.15" />
        </svg>
      </div>

      {/* Content Container */}
      <div className="relative z-10 flex flex-col items-center text-center px-6 max-w-xl">
        {/* Supplied Logo Image with Metallic Gold Glow */}
        <div
          className={`relative mb-6 transition-all duration-1000 transform ${
            stage >= 2 ? 'opacity-100 scale-100 translate-y-0' : 'opacity-0 scale-95 translate-y-6'
          }`}
        >
          <div className="absolute -inset-4 bg-gold-500/20 rounded-full blur-2xl animate-pulse" />
          <img
            src="/logo.jpeg"
            alt="F.B.C Logo"
            className="w-24 h-24 md:w-28 md:h-28 object-contain rounded-2xl border border-gold-400/40 shadow-gold-lg relative z-10"
          />
        </div>

        {/* F.B.C Brand Lettering */}
        <div
          className={`transition-all duration-700 delay-100 transform ${
            stage >= 2 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
          }`}
        >
          <h1 className="text-3xl md:text-5xl font-extrabold tracking-widest text-gold-gradient font-heading">
            F.B.C
          </h1>
          <p className="text-xs md:text-sm tracking-widest text-gold-300/80 uppercase font-medium mt-1 whitespace-nowrap">
            CONSULTING
          </p>
        </div>

        {/* Tagline & Keywords */}
        <div
          className={`mt-6 transition-all duration-700 transform ${
            stage >= 3 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
          }`}
        >
          <div className="h-px w-24 mx-auto bg-gradient-to-r from-transparent via-gold-400 to-transparent mb-3" />
          <p className="text-sm md:text-base font-semibold tracking-wider text-ivory-100">
            {t.brand.tagline}
          </p>
          <p className="text-xs tracking-widest text-[#dfba73] mt-1 uppercase font-mono" dir="ltr">
            <bdi>{t.brand.keywords}</bdi>
          </p>
        </div>
      </div>

      {/* Skip Button with logical property */}
      <button
        onClick={handleSkip}
        className="absolute bottom-8 inset-inline-end-8 z-20 text-xs font-semibold text-[#dfba73]/80 hover:text-[#dfba73] border border-[var(--border-subtle)] hover:border-[#dfba73] px-4 py-2 rounded-full backdrop-blur-md transition-all duration-300"
      >
        {t.intro.skip} &rarr;
      </button>
    </div>
  );
};
