import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Globe, Menu, X, User, ShieldCheck } from 'lucide-react';
import { Language, translations } from '../i18n/translations';
import { normalizeRole } from '../types';

interface HeaderProps {
  lang: Language;
  onToggleLang: () => void;
  onOpenAuth: (mode: 'login' | 'register') => void;
  isAuthenticated?: boolean;
  onOpenPortal?: () => void;
  onOpenAdmin?: () => void;
  userRole?: string;
}

export const Header: React.FC<HeaderProps> = ({
  lang,
  onToggleLang,
  onOpenAuth,
  isAuthenticated = false,
  onOpenPortal,
  onOpenAdmin,
  userRole
}) => {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<string>('#home');
  const t = translations[lang];

  const navRef = useRef<HTMLElement | null>(null);
  const linkRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
  const isClickScrollingRef = useRef<boolean>(false);
  const clickTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [indicatorStyle, setIndicatorStyle] = useState<{
    left: number;
    width: number;
    opacity: number;
  }>({ left: 0, width: 0, opacity: 0 });

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navLinks = [
    { href: '#home', label: t.nav.home },
    { href: '#about', label: t.nav.about },
    { href: '#expertise', label: t.nav.expertise },
    { href: '#approach', label: t.nav.approach },
    {
      href: '#cgios',
      label: (
        <span className="whitespace-nowrap inline-flex items-center">
          <bdi className="whitespace-nowrap">{t.nav.cgios}</bdi>
        </span>
      )
    },
    { href: '#portfolio', label: t.nav.portfolio },
    { href: '#contact', label: t.nav.contact },
  ];

  // High-precision viewport scroll-spy observer using getBoundingClientRect()
  useEffect(() => {
    const sectionIds = ['home', 'about', 'expertise', 'approach', 'cgios', 'portfolio', 'contact'];

    const handleScrollSpy = () => {
      if (isClickScrollingRef.current) return;

      const scrollY = window.scrollY;
      const viewportHeight = window.innerHeight;
      const docHeight = document.documentElement.scrollHeight;

      // 1. Top of page is always #home
      if (scrollY < 90) {
        setActiveSection('#home');
        return;
      }

      // 2. Bottom of page reaches #contact
      if (viewportHeight + scrollY >= docHeight - 70) {
        setActiveSection('#contact');
        return;
      }

      // 3. Scan sections in document order using true viewport bounding boxes
      // A section becomes active when its top enters below the fixed 80px navbar trigger line (160px)
      const triggerY = 160;
      let activeId = 'home';

      for (const id of sectionIds) {
        const el = document.getElementById(id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        // The latest section in document order whose top has crossed the trigger line is active
        if (rect.top <= triggerY) {
          activeId = id;
        }
      }

      setActiveSection(`#${activeId}`);
    };

    // Check on initial mount and hash
    const hash = window.location.hash;
    if (hash && sectionIds.includes(hash.replace('#', ''))) {
      setActiveSection(hash);
    } else {
      handleScrollSpy();
    }

    const handleHashChange = () => {
      const currentHash = window.location.hash;
      if (currentHash && sectionIds.includes(currentHash.replace('#', ''))) {
        setActiveSection(currentHash);
      }
    };

    window.addEventListener('scroll', handleScrollSpy, { passive: true });
    window.addEventListener('hashchange', handleHashChange);

    return () => {
      window.removeEventListener('scroll', handleScrollSpy);
      window.removeEventListener('hashchange', handleHashChange);
      if (clickTimeoutRef.current) clearTimeout(clickTimeoutRef.current);
    };
  }, []);

  // Update golden indicator position strictly matching the active link
  const updateIndicatorPosition = useCallback(() => {
    const navEl = navRef.current;
    const activeEl = linkRefs.current[activeSection];
    if (navEl && activeEl) {
      const navRect = navEl.getBoundingClientRect();
      const activeRect = activeEl.getBoundingClientRect();

      // Screen-accurate relative coordinates preventing any boundary overlap
      const left = activeRect.left - navRect.left;
      const width = activeRect.width;

      setIndicatorStyle({
        left,
        width,
        opacity: 1
      });
    } else {
      setIndicatorStyle(prev => ({ ...prev, opacity: 0 }));
    }
  }, [activeSection]);

  useEffect(() => {
    updateIndicatorPosition();
    const rafId = requestAnimationFrame(updateIndicatorPosition);
    window.addEventListener('resize', updateIndicatorPosition);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', updateIndicatorPosition);
    };
  }, [updateIndicatorPosition, lang]);

  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();
    setActiveSection(href);
    isClickScrollingRef.current = true;
    if (clickTimeoutRef.current) clearTimeout(clickTimeoutRef.current);
    clickTimeoutRef.current = setTimeout(() => {
      isClickScrollingRef.current = false;
    }, 900);

    setMobileMenuOpen(false);
    const target = document.querySelector(href);
    if (target) {
      const headerOffset = 80;
      const elementTop = target.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({
        top: Math.max(0, elementTop - headerOffset + 2),
        behavior: 'smooth'
      });
    }
  };

  return (
    <header
      className={`fixed top-0 inset-x-0 z-40 transition-all duration-300 ${scrolled
        ? 'bg-[#070709]/95 backdrop-blur-md border-b border-[var(--border-subtle)] shadow-dark-card'
        : 'bg-transparent border-b border-transparent'
        }`}
    >
      {/* 
        Navbar Container:
        - max-width: 1400px, centered, 24px side padding, height: 80px.
        - Layout: Logo on the right in RTL (start), Links in the center, Actions on the left (end).
        - All vertically centered.
      */}
      <div className="w-full max-w-[1400px] mx-auto px-6 h-[80px] flex items-center justify-between gap-6">
        {/* Logo Section */}
        <a
          href="#home"
          onClick={(e) => handleNavClick(e, '#home')}
          className="flex items-center gap-3 shrink-0 group cursor-pointer"
        >
          <div className="relative shrink-0">
            <div className="absolute -inset-1 bg-[#c5a880]/30 rounded-lg blur-sm group-hover:bg-[#c5a880]/50 transition-all duration-300" />
            <img
              src="/logo.jpeg"
              alt="F.B.C Logo"
              className="w-11 h-11 object-contain rounded-lg border border-[#dfba73]/40 relative z-10"
            />
          </div>
          <div className="flex flex-col text-start shrink-0">
            <span className="text-xl font-extrabold tracking-wider text-ivory-100 font-heading leading-tight group-hover:text-gold-300 transition-colors whitespace-nowrap">
              F.B.C
            </span>
            <span className="text-[11px] tracking-widest text-[#dfba73]/90 uppercase font-semibold leading-tight whitespace-nowrap">
              CONSULTING
            </span>
          </div>
        </a>

        {/* Center Navigation Links (Visible on >= 1280px) with Golden Active Indicator */}
        <nav
          ref={navRef}
          className="relative hidden xl:flex items-center justify-center gap-[24px] flex-1 py-1"
        >
          {navLinks.map((link, idx) => {
            const isActive = activeSection === link.href;
            return (
              <a
                key={idx}
                ref={(el) => { linkRefs.current[link.href] = el; }}
                href={link.href}
                onClick={(e) => handleNavClick(e, link.href)}
                className={`text-[15px] transition-colors relative py-1.5 px-0.5 whitespace-nowrap shrink-0 group ${isActive
                  ? 'font-bold text-[#dfba73]'
                  : 'font-medium text-ivory-200/90 hover:text-[#dfba73]'
                  }`}
              >
                {link.label}
                {/* Subtle hover feedback for non-active links */}
                {!isActive && (
                  <span className="absolute bottom-0 inset-x-0 w-0 h-0.5 bg-[#dfba73]/40 transition-all duration-300 group-hover:w-full" />
                )}
              </a>
            );
          })}

          {/* Smooth Golden Indicator Underline - Strictly Contained Within Active Link */}
          <span
            className="absolute bottom-0 h-[2.5px] rounded-full pointer-events-none transition-all duration-300 ease-out"
            style={{
              left: `${indicatorStyle.left}px`,
              width: `${indicatorStyle.width}px`,
              opacity: indicatorStyle.opacity,
              background: 'linear-gradient(90deg, #c5a880 0%, #dfba73 50%, #c5a880 100%)',
              boxShadow: '0 1px 8px rgba(223, 186, 115, 0.45)',
            }}
          />
        </nav>

        {/* Action Buttons (Visible on >= 1280px) */}
        <div className="hidden xl:flex items-center gap-3 shrink-0">
          {/* Language Switcher Button (44px height) */}
          <button
            onClick={onToggleLang}
            className="h-[44px] px-3.5 rounded-xl flex items-center gap-1.5 text-[15px] font-medium text-[#dfba73] border border-[var(--border-subtle)] hover:border-[#dfba73] hover:bg-[#dfba73]/10 transition-all duration-200 whitespace-nowrap shrink-0"
            title="Toggle Language"
          >
            <Globe className="w-4 h-4 shrink-0" />
            <span className="whitespace-nowrap">{t.nav.langSwitch}</span>
          </button>

          {/* Authentication Actions */}
          {isAuthenticated ? (
            <div className="flex items-center gap-2">
              {['SUPER_ADMIN', 'MANAGER', 'ANALYST', 'SUPPORT'].includes(normalizeRole(userRole)) && onOpenAdmin && (
                <button
                  onClick={onOpenAdmin}
                  className="h-[44px] px-4 rounded-xl flex items-center gap-2 text-[14px] font-bold text-white bg-[#1C1C1C] hover:bg-[#252525] border border-[#C6A15B]/40 shadow-sm transition-all whitespace-nowrap shrink-0"
                >
                  <span className="w-2 h-2 rounded-full bg-[#C6A15B] animate-pulse" />
                  <span className="whitespace-nowrap">{lang === 'en' ? 'Admin Panel' : 'لوحة الإدارة'}</span>
                </button>
              )}
              <button
                onClick={onOpenPortal}
                className="h-[44px] px-5 rounded-xl flex items-center gap-2 text-[15px] font-bold text-[#070709] bg-gold-metallic hover:brightness-105 shadow-gold-sm transition-all whitespace-nowrap shrink-0"
              >
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span className="whitespace-nowrap">{lang === 'en' ? 'Client Portal' : 'بوابة العملاء التنفيذية'}</span>
              </button>
            </div>
          ) : (
            <>
              {/* Login Button (44px height, 15px text, nowrap) */}
              <button
                onClick={() => onOpenAuth('login')}
                className="h-[44px] px-4 rounded-xl flex items-center gap-2 text-[15px] font-semibold text-ivory-200 hover:text-[#dfba73] hover:bg-white/[0.04] transition-colors whitespace-nowrap shrink-0"
              >
                <User className="w-4 h-4 text-[#dfba73] shrink-0" />
                <span className="whitespace-nowrap">{t.nav.login}</span>
              </button>

              {/* Create Account Primary Gold Button (44px height, 15px text, nowrap) */}
              <button
                onClick={() => onOpenAuth('register')}
                className="h-[44px] px-5 rounded-xl flex items-center gap-2 text-[15px] font-bold text-[#070709] bg-gold-metallic hover:brightness-105 shadow-gold-sm transition-all whitespace-nowrap shrink-0"
              >
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span className="whitespace-nowrap">{t.nav.createAccount}</span>
              </button>
            </>
          )}
        </div>

        {/* Hamburger Menu Toggle (Visible below 1280px) */}
        <div className="flex items-center gap-3 xl:hidden">
          <button
            onClick={onToggleLang}
            className="h-[38px] px-3 rounded-lg text-xs font-semibold text-[#dfba73] border border-[var(--border-subtle)] whitespace-nowrap"
          >
            {t.nav.langSwitch}
          </button>
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="w-10 h-10 flex items-center justify-center rounded-lg text-ivory-200 hover:text-[#dfba73] border border-[var(--border-subtle)] bg-[#0c0c10]"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile / Tablet Collapsible Menu (Below 1280px) */}
      {mobileMenuOpen && (
        <div className="xl:hidden bg-[#070709]/98 border-b border-[var(--border-subtle)] px-6 py-6 backdrop-blur-xl animate-fadeIn max-h-[85vh] overflow-y-auto">
          <nav className="flex flex-col gap-2 text-start">
            {navLinks.map((link, idx) => {
              const isActive = activeSection === link.href;
              return (
                <a
                  key={idx}
                  href={link.href}
                  onClick={(e) => handleNavClick(e, link.href)}
                  className={`text-[15px] py-2 px-3 rounded-xl transition-all whitespace-nowrap flex items-center justify-between ${isActive
                    ? 'text-[#dfba73] bg-[#dfba73]/10 font-bold border-s-2 border-[#dfba73]'
                    : 'text-ivory-100 hover:text-[#dfba73] font-medium'
                    }`}
                >
                  <span>{link.label}</span>
                  {isActive && <span className="w-1.5 h-1.5 rounded-full bg-[#dfba73]" />}
                </a>
              );
            })}
            <div className="h-px bg-[var(--border-subtle)] my-2" />
            <div className="flex flex-col gap-3">
              {isAuthenticated ? (
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    if (onOpenPortal) onOpenPortal();
                  }}
                  className="w-full h-[44px] flex items-center justify-center gap-2 rounded-xl bg-gold-metallic text-[15px] font-bold text-[#070709] shadow-gold-sm whitespace-nowrap"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span className="whitespace-nowrap">{lang === 'en' ? 'Client Portal' : 'بوابة العملاء التنفيذية'}</span>
                </button>
              ) : (
                <>
                  <button
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onOpenAuth('login');
                    }}
                    className="w-full h-[44px] flex items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] text-[15px] font-semibold text-ivory-100 hover:bg-[#dfba73]/10 whitespace-nowrap"
                  >
                    <User className="w-4 h-4 text-[#dfba73]" />
                    <span className="whitespace-nowrap">{t.nav.login}</span>
                  </button>
                  <button
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onOpenAuth('register');
                    }}
                    className="w-full h-[44px] flex items-center justify-center gap-2 rounded-xl bg-gold-metallic text-[15px] font-bold text-[#070709] shadow-gold-sm whitespace-nowrap"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span className="whitespace-nowrap">{t.nav.createAccount}</span>
                  </button>
                </>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
};