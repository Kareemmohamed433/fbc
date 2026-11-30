import React, { useState } from 'react';
import { X, User, Phone, Mail, Lock, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { Language, translations } from '../i18n/translations';
import { PrimaryButton } from './ui/Buttons';

interface AuthModalProps {
  isOpen: boolean;
  initialMode: 'login' | 'register';
  lang: Language;
  onClose: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  initialMode,
  lang,
  onClose
}) => {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const t = translations[lang];

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    setTimeout(() => {
      setTimeout(() => {
        setSubmitted(false);
        onClose();
      }, 2500);
    }, 500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#070709]/85 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-md rounded-2xl bg-[#0c0c10] border border-[var(--border-subtle)] shadow-dark-card overflow-hidden">
        {/* Top Metallic Border */}
        <div className="h-1 bg-gold-metallic w-full" />

        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 inset-inline-end-4 p-2 rounded-xl text-ivory-400 hover:text-[#dfba73] hover:bg-[#dfba73]/10 transition-colors"
          title={t.auth.close}
        >
          <X className="w-5 h-5" />
        </button>

        {/* Content Container */}
        <div className="p-6 sm:p-8">
          {/* Brand header */}
          <div className="flex items-center gap-3 mb-6">
            <img
              src="/logo.jpeg"
              alt="F.B.C Logo"
              className="w-10 h-10 object-contain rounded-xl border border-[#dfba73]/40"
            />
            <div className="text-start">
              <h3 className="title-card font-bold text-ivory-100 font-heading">
                {mode === 'login' ? t.auth.loginTitle : t.auth.registerTitle}
              </h3>
              <p className="text-xs text-[#dfba73]/90 mt-0.5">
                {mode === 'login' ? t.auth.loginSubtitle : t.auth.registerSubtitle}
              </p>
            </div>
          </div>

          {/* Tab Selector */}
          <div className="flex rounded-xl bg-[#070709] p-1 border border-[var(--border-subtle)] mb-6">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setSubmitted(false);
              }}
              className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all ${
                mode === 'login'
                  ? 'bg-gold-metallic text-[#070709] shadow-sm'
                  : 'text-ivory-300 hover:text-[#dfba73]'
              }`}
            >
              {t.auth.loginTitle}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setSubmitted(false);
              }}
              className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all ${
                mode === 'register'
                  ? 'bg-gold-metallic text-[#070709] shadow-sm'
                  : 'text-ivory-300 hover:text-[#dfba73]'
              }`}
            >
              {t.auth.registerTitle}
            </button>
          </div>

          {submitted ? (
            <div className="py-8 text-center flex flex-col items-center">
              <div className="w-14 h-14 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 mb-4 animate-bounce">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h4 className="title-card font-bold text-ivory-100 mb-2 font-heading">
                {mode === 'register' ? 'Account Registration Prepared' : 'Welcome Back'}
              </h4>
              <p className="text-sm text-paragraph max-w-xs leading-relaxed">
                {t.auth.phaseNote}
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4 text-start">
              {mode === 'register' && (
                <>
                  {/* Full Name */}
                  <div>
                    <label className="block text-xs font-medium text-ivory-200 mb-1.5">
                      {t.auth.fullName}
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-accent-gold absolute inset-inline-start-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder={t.auth.fullNamePlaceholder}
                        className="w-full bg-[#070709] border border-[var(--border-subtle)] rounded-xl py-2.5 ps-10 pe-4 text-sm text-ivory-100 placeholder:text-ivory-400/40 focus:border-[#dfba73] focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* Phone / WhatsApp */}
                  <div>
                    <label className="block text-xs font-medium text-ivory-200 mb-1.5">
                      {t.auth.phone}
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-accent-gold absolute inset-inline-start-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder={t.auth.phonePlaceholder}
                        className="w-full bg-[#070709] border border-[var(--border-subtle)] rounded-xl py-2.5 ps-10 pe-4 text-sm text-ivory-100 placeholder:text-ivory-400/40 focus:border-[#dfba73] focus:outline-none"
                        dir="ltr"
                      />
                    </div>
                  </div>
                </>
              )}

              {/* Email Address */}
              <div>
                <label className="block text-xs font-medium text-ivory-200 mb-1.5">
                  {t.auth.email}
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-accent-gold absolute inset-inline-start-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={t.auth.emailPlaceholder}
                    className="w-full bg-[#070709] border border-[var(--border-subtle)] rounded-xl py-2.5 ps-10 pe-4 text-sm text-ivory-100 placeholder:text-ivory-400/40 focus:border-[#dfba73] focus:outline-none"
                    dir="ltr"
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label className="block text-xs font-medium text-ivory-200 mb-1.5">
                  {t.auth.password}
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-accent-gold absolute inset-inline-start-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-[#070709] border border-[var(--border-subtle)] rounded-xl py-2.5 ps-10 pe-4 text-sm text-ivory-100 placeholder:text-ivory-400/40 focus:border-[#dfba73] focus:outline-none"
                    dir="ltr"
                  />
                </div>
              </div>

              {/* Confirm Password (only register) */}
              {mode === 'register' && (
                <div>
                  <label className="block text-xs font-medium text-ivory-200 mb-1.5">
                    {t.auth.confirmPassword}
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-accent-gold absolute inset-inline-start-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full bg-[#070709] border border-[var(--border-subtle)] rounded-xl py-2.5 ps-10 pe-4 text-sm text-ivory-100 placeholder:text-ivory-400/40 focus:border-[#dfba73] focus:outline-none"
                      dir="ltr"
                    />
                  </div>
                </div>
              )}

              {/* Submit Button */}
              <PrimaryButton
                type="submit"
                icon={ShieldCheck}
                className="w-full mt-2"
              >
                {mode === 'login' ? t.auth.submitLogin : t.auth.submitRegister}
              </PrimaryButton>
            </form>
          )}

          {/* Phase clarification note */}
          <div className="mt-6 pt-4 border-t border-[var(--border-subtle)] text-center">
            <p className="text-xs text-paragraph leading-relaxed">
              {t.auth.phaseNote}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
