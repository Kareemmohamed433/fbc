import React from 'react';
import { Phone, Mail, Globe, ArrowUp, ShieldCheck, Sparkles } from 'lucide-react';
import { Language, translations } from '../i18n/translations';
import { SectionContainer } from './ui/SectionContainer';
import { PrimaryButton, SecondaryButton } from './ui/Buttons';

interface FooterProps {
  lang: Language;
  onOpenAuth: (mode: 'login' | 'register') => void;
  onToggleLang: () => void;
}

export const Footer: React.FC<FooterProps> = ({ lang, onOpenAuth, onToggleLang }) => {
  const t = translations[lang];

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer id="contact" className="relative bg-[#070709] border-t border-[var(--border-subtle)] overflow-hidden">
      {/* FINAL CTA SECTION */}
      <div className="relative py-20 border-b border-[var(--border-subtle)] overflow-hidden">
        {/* Background glow */}
        <div className="absolute inset-0 bg-gold-glow pointer-events-none opacity-40" />

        <div className="section-container text-center relative z-10 max-w-[840px]">
          <div className="fbc-badge mb-6 mx-auto">
            <Sparkles className="w-3.5 h-3.5 text-accent-gold" />
            <span>F.B.C COMMERCIAL INTELLIGENCE</span>
          </div>

          <h2 className="title-h2 font-extrabold text-ivory-100 font-heading mb-4 uppercase leading-tight">
            <span className="text-gold-gradient block mb-1">
              Your Next Stage of Growth
            </span>
            <span>Starts Here.</span>
          </h2>

          <p className="text-paragraph max-w-[640px] mx-auto text-base sm:text-lg mb-10 leading-relaxed">
            {t.cta.description}
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <PrimaryButton
              onClick={() => onOpenAuth('register')}
              icon={ShieldCheck}
              className="w-full sm:w-auto"
            >
              {t.cta.createAccountBtn}
            </PrimaryButton>

            <a
              href="tel:+201015494200"
              className="btn-secondary w-full sm:w-auto flex items-center justify-center gap-2"
            >
              <Phone className="w-4 h-4 text-accent-gold" />
              <span>{t.cta.contactBtn}</span>
            </a>
          </div>
        </div>
      </div>

      {/* FOOTER MAIN CONTENT */}
      <div className="section-container py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10">
          {/* Brand Info (5 cols) */}
          <div className="lg:col-span-5 flex flex-col text-start">
            <div className="flex items-center gap-3 mb-4">
              <img
                src="/logo.jpeg"
                alt="F.B.C Logo"
                className="w-12 h-12 object-contain rounded-xl border border-[#dfba73]/40"
              />
              <div>
                <span className="text-xl font-extrabold tracking-wider text-ivory-100 font-heading block">
                  F.B.C
                </span>
                <p className="text-xs tracking-widest text-[#dfba73]/90 uppercase font-sans whitespace-nowrap">
                  CONSULTING
                </p>
              </div>
            </div>

            <p className="text-sm text-paragraph leading-relaxed mb-4 max-w-sm">
              {t.footer.aboutText}
            </p>

            <p className="text-xs font-mono text-[#dfba73] uppercase tracking-widest" dir="ltr">
              {t.brand.tagline} &bull; {t.brand.keywords}
            </p>
          </div>

          {/* Quick Links (3 cols) */}
          <div className="lg:col-span-3 text-start">
            <h4 className="title-card font-bold text-ivory-100 font-heading mb-4 border-b border-[var(--border-subtle)] pb-2">
              {t.footer.quickLinks}
            </h4>
            <ul className="space-y-3 text-sm text-paragraph">
              <li>
                <a href="#home" className="hover:text-[#dfba73] transition-colors">
                  {t.nav.home}
                </a>
              </li>
              <li>
                <a href="#about" className="hover:text-[#dfba73] transition-colors">
                  {t.nav.about}
                </a>
              </li>
              <li>
                <a href="#expertise" className="hover:text-[#dfba73] transition-colors">
                  {t.nav.expertise}
                </a>
              </li>
              <li>
                <a href="#approach" className="hover:text-[#dfba73] transition-colors">
                  {t.nav.approach}
                </a>
              </li>
              <li>
                <a href="#cgios" className="hover:text-[#dfba73] transition-colors">
                  {t.nav.cgios}
                </a>
              </li>
              <li>
                <a href="#portfolio" className="hover:text-[#dfba73] transition-colors">
                  {t.nav.portfolio}
                </a>
              </li>
            </ul>
          </div>

          {/* Official Contact Info from Document (4 cols) */}
          <div className="lg:col-span-4 text-start">
            <h4 className="title-card font-bold text-ivory-100 font-heading mb-4 border-b border-[var(--border-subtle)] pb-2">
              {t.footer.contactTitle}
            </h4>
            <div className="space-y-3.5 text-sm text-ivory-200">
              <div className="flex items-center gap-3">
                <div className="fbc-iconbox !w-8 !h-8 !rounded-lg shrink-0">
                  <Phone className="w-4 h-4" />
                </div>
                <a href={`tel:${t.footer.phone}`} className="hover:text-[#dfba73] font-mono text-sm" dir="ltr">
                  {t.footer.phone}
                </a>
              </div>

              <div className="flex items-center gap-3">
                <div className="fbc-iconbox !w-8 !h-8 !rounded-lg shrink-0">
                  <Mail className="w-4 h-4" />
                </div>
                <a href={`mailto:${t.footer.email}`} className="hover:text-[#dfba73] font-mono text-sm" dir="ltr">
                  {t.footer.email}
                </a>
              </div>

              <div className="flex items-center gap-3">
                <div className="fbc-iconbox !w-8 !h-8 !rounded-lg shrink-0">
                  <Globe className="w-4 h-4" />
                </div>
                <div className="flex flex-col">
                  <span className="font-mono text-sm text-ivory-200" dir="ltr">{t.footer.portal}</span>
                  <span className="font-mono text-xs text-[#dfba73]/80" dir="ltr">{t.footer.website}</span>
                </div>
              </div>

              <div className="pt-2 text-xs font-mono text-[#dfba73]">
                <span>Social: </span>
                <span className="text-ivory-200" dir="ltr">{t.footer.social}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-12 pt-8 border-t border-[var(--border-subtle)] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-paragraph">
          <p className="text-center sm:text-start">
            {t.footer.rights}
          </p>

          <div className="flex items-center gap-4">
            <button
              onClick={onToggleLang}
              className="text-xs text-[#dfba73] hover:underline font-mono"
            >
              {t.nav.langSwitch}
            </button>

            <button
              onClick={scrollToTop}
              className="p-2.5 rounded-xl bg-[#0c0c10] border border-[var(--border-subtle)] hover:border-[#dfba73] text-[#dfba73] transition-colors"
              title="Back to Top"
            >
              <ArrowUp className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};
