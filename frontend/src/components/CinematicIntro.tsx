import React, { useEffect, useRef, useState } from 'react';
import { ChevronRight, ChevronLeft } from 'lucide-react';
import { Language, translations } from '../i18n/translations';

interface CinematicIntroProps {
  lang: Language;
  onFinish: () => void;
}

/* ------------------------------------------------------------------
   TIMELINE (seconds) — all motion is CSS, timed with animation-delay
   0.10  letterbox bars open
   0.30  horizon curves draw
   1.00  towers rise, outside → center
   2.75  charge: scene brightens
   3.05  FLASH + shockwave, scene dollies through, logo materialises
   3.90  shine sweep across logo
   5.40  fade out  →  6.10 onFinish
------------------------------------------------------------------- */
const FADE_START_MS = 5400;
const FADE_DURATION_MS = 700;
const SKIP_VISIBLE_MS = 1200;

interface Tower {
  x: number;
  w: number;
  h: number;
  delay: number;
  tone: 'outer' | 'mid' | 'silver' | 'hero';
}

const BASE_Y = 470;

// Mirrored skyline, tallest in the middle. Delay grows toward the center.
const TOWERS: Tower[] = [
  { x: 70, w: 64, h: 110, delay: 1.0, tone: 'outer' },
  { x: 140, w: 70, h: 170, delay: 1.14, tone: 'outer' },
  { x: 216, w: 76, h: 230, delay: 1.28, tone: 'outer' },
  { x: 298, w: 82, h: 300, delay: 1.42, tone: 'silver' },
  { x: 386, w: 70, h: 360, delay: 1.56, tone: 'mid' },
  { x: 462, w: 76, h: 430, delay: 1.8, tone: 'hero' },
  { x: 544, w: 70, h: 350, delay: 1.56, tone: 'mid' },
  { x: 620, w: 82, h: 290, delay: 1.42, tone: 'silver' },
  { x: 708, w: 76, h: 225, delay: 1.28, tone: 'outer' },
  { x: 790, w: 70, h: 165, delay: 1.14, tone: 'outer' },
  { x: 866, w: 64, h: 105, delay: 1.0, tone: 'outer' },
];

const towerPoints = (t: Tower) => {
  const top = BASE_Y - t.h;
  const s = Math.min(26, t.w * 0.3); // roof slope
  return [
    `${t.x},${BASE_Y}`,
    `${t.x},${top + s}`,
    `${t.x + t.w * 0.45},${top}`,
    `${t.x + t.w},${top + s * 0.8}`,
    `${t.x + t.w},${BASE_Y}`,
  ].join(' ');
};

const fillFor = (tone: Tower['tone']) =>
  ({
    outer: 'url(#fbcOuter)',
    mid: 'url(#fbcMid)',
    silver: 'url(#fbcSilver)',
    hero: 'url(#fbcHero)',
  })[tone];

const strokeOpacityFor = (tone: Tower['tone']) =>
  ({ outer: 0.32, mid: 0.55, silver: 0.5, hero: 0.9 })[tone];

// Deterministic embers (no Math.random → no hydration/re-render jitter)
const EMBERS = Array.from({ length: 24 }, (_, i) => ({
  id: i,
  left: `${(i * 37 + 11) % 96 + 2}%`,
  top: `${56 + ((i * 13) % 34)}%`,
  size: 1.5 + ((i * 7) % 3) * 0.8,
  delay: 0.9 + (i % 8) * 0.32,
  duration: 3.2 + (i % 5) * 0.6,
}));

const CSS = `
.fbc-intro * { box-sizing: border-box; }

/* Camera dolly over the whole show */
@keyframes fbcDolly { from { transform: scale(1); } to { transform: scale(1.07); } }

/* Letterbox: starts as full black, opens to cinema bars */
@keyframes fbcBarTop { from { transform: scaleY(1); } to { transform: scaleY(0.14); } }

/* Horizon curves */
@keyframes fbcDraw { from { stroke-dashoffset: 1; opacity: 0; } 12% { opacity: 1; } to { stroke-dashoffset: 0; opacity: 1; } }

/* Tower construction */
@keyframes fbcRise {
  0%   { transform: scaleY(0); opacity: 0; filter: brightness(2.4); }
  14%  { opacity: 1; }
  70%  { filter: brightness(1.5); }
  100% { transform: scaleY(1); opacity: 1; filter: brightness(1); }
}

/* Caption under the skyline */
@keyframes fbcCaption { from { opacity: 0; letter-spacing: 0.9em; } to { opacity: 0.9; letter-spacing: 0.5em; } }

/* Charge → dolly through → dissolve */
@keyframes fbcSceneOut {
  0%   { transform: scale(1);    filter: brightness(1);   opacity: 1; }
  28%  { transform: scale(1.02); filter: brightness(2);   opacity: 1; }
  100% { transform: scale(1.4);  filter: brightness(1.6) blur(10px); opacity: 0; }
}

/* White-gold flash */
@keyframes fbcFlash { 0% { opacity: 0; } 10% { opacity: 1; } 100% { opacity: 0; } }

/* Shockwave ring */
@keyframes fbcShock {
  0%   { transform: scale(0.15); opacity: 0.95; }
  100% { transform: scale(3.2);  opacity: 0; }
}

/* Logo materialises */
@keyframes fbcLogoIn {
  0%   { opacity: 0; transform: scale(0.8); filter: blur(16px) brightness(2); }
  60%  { opacity: 1; filter: blur(0) brightness(1.25); }
  100% { opacity: 1; transform: scale(1); filter: blur(0) brightness(1); }
}

/* Shine sweep on the logo */
@keyframes fbcShine {
  from { transform: translateX(-140%) skewX(-20deg); }
  to   { transform: translateX(260%)  skewX(-20deg); }
}

/* Glow breathing after the reveal */
@keyframes fbcBreath {
  0%, 100% { box-shadow: 0 0 26px rgba(229,199,138,.36), 0 0 64px rgba(198,161,91,.22), 0 22px 48px rgba(0,0,0,.88); }
  50%      { box-shadow: 0 0 40px rgba(229,199,138,.6),  0 0 100px rgba(198,161,91,.38), 0 22px 48px rgba(0,0,0,.88); }
}

/* Light rays */
@keyframes fbcRaysIn { from { opacity: 0; } to { opacity: 1; } }
@keyframes fbcRaysSpin { to { transform: rotate(360deg); } }

/* Rising embers */
@keyframes fbcEmber {
  0%   { transform: translate3d(0, 0, 0) scale(.6); opacity: 0; }
  20%  { opacity: .9; }
  100% { transform: translate3d(0, -38vh, 0) scale(1.1); opacity: 0; }
}

/* Final exit */
@keyframes fbcSkipIn { from { opacity: 0; transform: translate(-50%, 12px); } to { opacity: 1; transform: translate(-50%, 0); } }

.fbc-bar-top    { transform-origin: top;    animation: fbcBarTop 1.3s cubic-bezier(.7,0,.2,1) .1s both; }
.fbc-bar-bottom { transform-origin: bottom; animation: fbcBarTop 1.3s cubic-bezier(.7,0,.2,1) .1s both; }

.fbc-draw { stroke-dasharray: 1; stroke-dashoffset: 1; animation: fbcDraw 1.3s cubic-bezier(.65,0,.25,1) both; }

.fbc-tower {
  transform-box: fill-box;
  transform-origin: 50% 100%;
  transform: scaleY(0);
  opacity: 0;
  animation: fbcRise 1s cubic-bezier(.16,1,.3,1) both;
}

.fbc-scene-out { animation: fbcSceneOut 1.3s cubic-bezier(.5,0,.2,1) 2.75s forwards; }
.fbc-flash     { animation: fbcFlash 1.2s ease-out 3.05s both; }
.fbc-shock     { animation: fbcShock 1.5s cubic-bezier(.2,.7,.2,1) 3.05s both; }
.fbc-logo-in   { opacity: 0; animation: fbcLogoIn 1.2s cubic-bezier(.16,1,.3,1) 3.05s forwards; }
.fbc-logo-frame{ animation: fbcBreath 3.6s ease-in-out 4.3s infinite; }
.fbc-shine     { animation: fbcShine 1.5s cubic-bezier(.4,0,.2,1) 3.95s both; }
.fbc-rays      { opacity: 0; animation: fbcRaysIn 1.4s ease-out 3.05s forwards, fbcRaysSpin 40s linear infinite; }
.fbc-ember     { opacity: 0; animation: fbcEmber ease-out infinite; will-change: transform, opacity; }
.fbc-caption   { opacity: 0; animation: fbcCaption 1.4s ease-out 2.0s forwards; }
.fbc-skip-in   { opacity: 0; animation: fbcSkipIn .6s ease-out ${SKIP_VISIBLE_MS / 1000}s forwards; }
.fbc-dolly     { animation: fbcDolly 6.2s linear both; }

/* Parallax layers follow pointer via CSS vars set from JS (no re-renders) */
.fbc-par { transition: transform .35s ease-out; will-change: transform; }

@media (prefers-reduced-motion: reduce) {
  .fbc-intro *, .fbc-intro *::before, .fbc-intro *::after { animation: none !important; }
}
`;

export const CinematicIntro: React.FC<CinematicIntroProps> = ({ lang, onFinish }) => {
  const [fadingOut, setFadingOut] = useState<boolean>(false);
  const finishedRef = useRef<boolean>(false);
  const timersRef = useRef<number[]>([]);
  const rootRef = useRef<HTMLDivElement>(null);
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish; // always call the latest callback without restarting timers

  const t = translations[lang];
  const isRtl = lang === 'ar';

  const clearAllTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  const completeIntro = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    clearAllTimers();
    try {
      sessionStorage.setItem('fbc_intro_seen', 'true');
    } catch {
      /* private mode: ignore */
    }
    onFinishRef.current();
  };

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let seen = false;
    try {
      seen = sessionStorage.getItem('fbc_intro_seen') === 'true';
    } catch {
      /* ignore */
    }
    if (reduced || seen) {
      completeIntro();
      return;
    }

    const tFade = window.setTimeout(() => {
      setFadingOut(true);
      timersRef.current.push(window.setTimeout(completeIntro, FADE_DURATION_MS));
    }, FADE_START_MS);

    timersRef.current = [tFade];
    return clearAllTimers;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSkip = () => {
    if (finishedRef.current) return;
    clearAllTimers();
    setFadingOut(true);
    timersRef.current.push(window.setTimeout(completeIntro, 260));
  };

  // Pointer parallax: write CSS variables directly, zero React renders
  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = rootRef.current;
    if (!el) return;
    const mx = (e.clientX / window.innerWidth - 0.5) * 2;
    const my = (e.clientY / window.innerHeight - 0.5) * 2;
    el.style.setProperty('--mx', mx.toFixed(3));
    el.style.setProperty('--my', my.toFixed(3));
  };

  return (
    <div
      ref={rootRef}
      role="dialog"
      aria-label="F.B.C Real Estate Consulting Intro"
      onPointerMove={handlePointerMove}
      className="fbc-intro fixed inset-0 z-50 select-none overflow-hidden bg-[#050507] text-[#E5C78A]"
      style={
        {
          '--mx': 0,
          '--my': 0,
          opacity: fadingOut ? 0 : 1,
          transform: fadingOut ? 'scale(1.04)' : 'scale(1)',
          transition: `opacity ${FADE_DURATION_MS}ms ease-out, transform ${FADE_DURATION_MS}ms ease-out`,
          pointerEvents: fadingOut ? 'none' : 'auto',
        } as React.CSSProperties
      }
    >
      <style>{CSS}</style>

      {/* ===== CAMERA (slow dolly-in over everything) ===== */}
      <div className="fbc-dolly absolute inset-0">
        {/* Backdrop glow — deepest parallax layer */}
        <div
          className="fbc-par absolute inset-0 pointer-events-none"
          style={{ transform: 'translate(calc(var(--mx) * -12px), calc(var(--my) * -8px))' }}
        >
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 50% 44%, rgba(229,199,138,0.20) 0%, rgba(198,161,91,0.08) 26%, rgba(10,10,12,0.96) 62%, #050507 100%)',
            }}
          />
          {/* God-rays: appear on flash, rotate slowly */}
          <div
            className="fbc-rays absolute left-1/2 top-[44%] w-[160vmax] h-[160vmax] -translate-x-1/2 -translate-y-1/2"
            style={{
              background:
                'repeating-conic-gradient(from 0deg, rgba(229,199,138,0.11) 0deg 3deg, transparent 3deg 15deg)',
              WebkitMaskImage: 'radial-gradient(circle, #000 0%, transparent 38%)',
              maskImage: 'radial-gradient(circle, #000 0%, transparent 38%)',
            }}
          />
        </div>

        {/* Embers rising from the horizon */}
        <div className="absolute inset-0 pointer-events-none">
          {EMBERS.map((p) => (
            <span
              key={p.id}
              className="fbc-ember absolute rounded-full bg-[#E5C78A]"
              style={{
                left: p.left,
                top: p.top,
                width: p.size,
                height: p.size,
                animationDelay: `${p.delay}s`,
                animationDuration: `${p.duration}s`,
                boxShadow: '0 0 8px rgba(229,199,138,0.85)',
              }}
            />
          ))}
        </div>

        {/* ===== SCENE: skyline that gets built ===== */}
        <div
          className="fbc-par absolute inset-0 flex items-center justify-center pointer-events-none"
          style={{ transform: 'translate(calc(var(--mx) * 9px), calc(var(--my) * 6px))' }}
        >
          <div className="fbc-scene-out flex flex-col items-center w-full px-3">
            <svg
              viewBox="0 0 1000 540"
              className="w-[min(94vw,820px)] h-auto overflow-visible"
              style={{ filter: 'drop-shadow(0 0 22px rgba(229,199,138,0.28))' }}
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="fbcHero" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#FFF6DE" stopOpacity="0.98" />
                  <stop offset="45%" stopColor="#E5C78A" stopOpacity="0.78" />
                  <stop offset="100%" stopColor="#8D6B35" stopOpacity="0.22" />
                </linearGradient>
                <linearGradient id="fbcMid" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#E5C78A" stopOpacity="0.66" />
                  <stop offset="60%" stopColor="#C6A15B" stopOpacity="0.34" />
                  <stop offset="100%" stopColor="#8D6B35" stopOpacity="0.08" />
                </linearGradient>
                <linearGradient id="fbcOuter" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#C6A15B" stopOpacity="0.4" />
                  <stop offset="100%" stopColor="#101010" stopOpacity="0.04" />
                </linearGradient>
                <linearGradient id="fbcSilver" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#F1F1F4" stopOpacity="0.8" />
                  <stop offset="55%" stopColor="#A9A9B2" stopOpacity="0.38" />
                  <stop offset="100%" stopColor="#5b5b64" stopOpacity="0.06" />
                </linearGradient>
                <linearGradient id="fbcCurve" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#E5C78A" stopOpacity="0" />
                  <stop offset="50%" stopColor="#FFF6DE" stopOpacity="1" />
                  <stop offset="100%" stopColor="#E5C78A" stopOpacity="0" />
                </linearGradient>
                <pattern id="fbcRibs" width="8" height="8" patternUnits="userSpaceOnUse">
                  <line x1="0" y1="0" x2="0" y2="8" stroke="#FFF6DE" strokeOpacity="0.22" strokeWidth="1" />
                </pattern>
              </defs>

              {/* Towers */}
              {TOWERS.map((tw, i) => (
                <g key={i} className="fbc-tower" style={{ animationDelay: `${tw.delay}s`, animationDuration: tw.tone === 'hero' ? '1.15s' : '0.95s' }}>
                  <polygon
                    points={towerPoints(tw)}
                    fill={fillFor(tw.tone)}
                    stroke="#FFF6DE"
                    strokeOpacity={strokeOpacityFor(tw.tone)}
                    strokeWidth={tw.tone === 'hero' ? 1.6 : 1.1}
                  />
                  <rect
                    x={tw.x}
                    y={BASE_Y - tw.h + 30}
                    width={tw.w}
                    height={tw.h - 30}
                    fill="url(#fbcRibs)"
                    opacity={tw.tone === 'outer' ? 0.35 : 0.55}
                  />
                </g>
              ))}

              {/* Horizon: two sweeping curves, drawn first (echo the logo swooshes) */}
              <path
                d="M30 486 Q 500 404 970 486"
                pathLength={1}
                fill="none"
                stroke="url(#fbcCurve)"
                strokeWidth="3"
                strokeLinecap="round"
                className="fbc-draw"
                style={{ animationDelay: '0.3s' }}
              />
              <path
                d="M170 500 Q 560 450 870 498"
                pathLength={1}
                fill="none"
                stroke="url(#fbcCurve)"
                strokeWidth="2"
                strokeLinecap="round"
                className="fbc-draw"
                style={{ animationDelay: '0.55s' }}
              />
            </svg>

            <p
              dir="ltr"
              className="fbc-caption mt-1 sm:mt-3 text-[10px] sm:text-xs font-semibold uppercase whitespace-nowrap text-[#E5C78A]"
            >
              Build Better Tomorrow
            </p>
          </div>
        </div>

        {/* ===== FLASH + SHOCKWAVE ===== */}
        <div
          className="fbc-flash absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 50% 44%, rgba(255,246,222,0.95) 0%, rgba(229,199,138,0.55) 28%, transparent 68%)',
          }}
        />
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div
            className="fbc-shock w-[60vmin] aspect-square rounded-full border border-[#FFF6DE]/70"
            style={{ boxShadow: '0 0 40px rgba(229,199,138,0.5), inset 0 0 40px rgba(229,199,138,0.25)' }}
          />
        </div>

        {/* ===== LOGO REVEAL (near layer, strongest parallax) ===== */}
        <div
          className="fbc-par absolute inset-0 flex items-center justify-center pointer-events-none"
          style={{ transform: 'translate(calc(var(--mx) * 14px), calc(var(--my) * 10px))' }}
        >
          <div className="fbc-logo-in relative px-4">
            <div
              className="absolute -inset-8 rounded-[44px] blur-3xl pointer-events-none"
              style={{
                background:
                  'radial-gradient(circle, rgba(229,199,138,0.38) 0%, rgba(198,161,91,0.14) 55%, transparent 78%)',
              }}
            />
            <div
              className="fbc-logo-frame relative w-[min(84vw,440px)] aspect-[1080/1012] p-1.5 rounded-[26px] sm:rounded-[32px] bg-[#09090b] border border-[#E5C78A]/85 overflow-hidden"
            >
              <img
                src="/logo.jpeg"
                alt="F.B.C Real Estate Consulting — Build Better Tomorrow"
                className="w-full h-full object-contain object-center rounded-[20px] sm:rounded-[26px]"
                draggable={false}
              />
              {/* Light sweep */}
              <div className="absolute inset-0 overflow-hidden rounded-[inherit] pointer-events-none">
                <div
                  className="fbc-shine absolute inset-y-0 w-[38%]"
                  style={{
                    left: 0,
                    background:
                      'linear-gradient(90deg, transparent 0%, rgba(255,246,222,0.0) 15%, rgba(255,246,222,0.55) 50%, rgba(255,246,222,0.0) 85%, transparent 100%)',
                    mixBlendMode: 'screen',
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ===== FILM LOOK: vignette + grain ===== */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{ background: 'radial-gradient(ellipse at center, transparent 45%, rgba(0,0,0,0.78) 100%)' }}
      />
      <div
        className="absolute inset-0 pointer-events-none opacity-[0.07] mix-blend-overlay"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)' opacity='.6'/></svg>\")",
        }}
      />

      {/* ===== CINEMA LETTERBOX ===== */}
      <div className="fbc-bar-top absolute top-0 inset-x-0 h-1/2 bg-black z-40 pointer-events-none" />
      <div className="fbc-bar-bottom absolute bottom-0 inset-x-0 h-1/2 bg-black z-40 pointer-events-none" />

      {/* ===== SKIP ===== */}
      <button
        type="button"
        onClick={handleSkip}
        className="fbc-skip-in absolute bottom-[calc(7vh+14px)] left-1/2 z-50 inline-flex items-center gap-2 px-5 sm:px-6 py-2.5 rounded-full bg-[#101010]/80 backdrop-blur-md border border-[#C6A15B]/70 hover:border-[#E5C78A] text-xs sm:text-sm font-semibold text-[#E5C78A] hover:text-[#FFF5DB] transition-[border-color,color,box-shadow] duration-300 hover:shadow-[0_0_24px_rgba(229,199,138,0.35)] active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5C78A]"
      >
        <span>{t.intro.skip}</span>
        {isRtl ? (
          <ChevronLeft className="w-4 h-4 text-[#C6A15B]" />
        ) : (
          <ChevronRight className="w-4 h-4 text-[#C6A15B]" />
        )}
      </button>
    </div>
  );
};