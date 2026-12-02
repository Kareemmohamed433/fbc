import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { Language } from '../types';

interface LanguageContextValue {
  lang: Language;
  isRtl: boolean;
  dir: 'rtl' | 'ltr';
  setLang: (next: Language) => void;
  toggleLang: () => void;
  bi: (ar: string, en: string) => string;
  formatDate: (value?: string | Date | null, options?: Intl.DateTimeFormatOptions) => string;
  formatDateTime: (value?: string | Date | null) => string;
  formatNumber: (value?: number | null) => string;
  formatCurrency: (amount?: number | null, currencyCode?: string) => string;
}

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

const STORAGE_KEY = 'fbc_lang';

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved === 'en' || saved === 'ar' ? saved : 'ar';
    } catch {
      return 'ar';
    }
  });

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {}
  }, [lang]);

  const setLang = useCallback((next: Language) => {
    setLangState(next);
  }, []);

  const toggleLang = useCallback(() => {
    setLangState((prev) => (prev === 'ar' ? 'en' : 'ar'));
  }, []);

  const bi = useCallback(
    (ar: string, en: string) => (lang === 'ar' ? ar : en),
    [lang]
  );

  const formatDate = useCallback(
    (value?: string | Date | null, options?: Intl.DateTimeFormatOptions) => {
      if (!value) return '—';
      const d = value instanceof Date ? value : new Date(value);
      if (Number.isNaN(d.getTime())) return String(value);
      return new Intl.DateTimeFormat(
        lang === 'ar' ? 'ar-EG' : 'en-US',
        options || { year: 'numeric', month: 'short', day: 'numeric' }
      ).format(d);
    },
    [lang]
  );

  const formatDateTime = useCallback(
    (value?: string | Date | null) => {
      if (!value) return '—';
      const d = value instanceof Date ? value : new Date(value);
      if (Number.isNaN(d.getTime())) return String(value);
      return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(d);
    },
    [lang]
  );

  const formatNumber = useCallback(
    (value?: number | null) => {
      if (value === null || value === undefined || Number.isNaN(Number(value))) return '0';
      return new Intl.NumberFormat(lang === 'ar' ? 'ar-EG' : 'en-US').format(Number(value));
    },
    [lang]
  );

  const formatCurrency = useCallback(
    (amount?: number | null, currencyCode = 'EGP') => {
      if (amount === null || amount === undefined || Number.isNaN(Number(amount))) return '—';
      const formatted = new Intl.NumberFormat(lang === 'ar' ? 'ar-EG' : 'en-US', {
        maximumFractionDigits: 2,
      }).format(Number(amount));
      return `${formatted} ${currencyCode}`;
    },
    [lang]
  );

  return (
    <LanguageContext.Provider
      value={{
        lang,
        isRtl: lang === 'ar',
        dir: lang === 'ar' ? 'rtl' : 'ltr',
        setLang,
        toggleLang,
        bi,
        formatDate,
        formatDateTime,
        formatNumber,
        formatCurrency,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = (): LanguageContextValue => {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used inside LanguageProvider');
  }
  return ctx;
};
