import React from 'react';
import { Globe } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';

interface LanguageSwitcherProps {
  compact?: boolean;
  className?: string;
}

export const LanguageSwitcher: React.FC<LanguageSwitcherProps> = ({
  compact = false,
  className = '',
}) => {
  const { lang, setLang } = useLanguage();

  return (
    <div
      className={`inline-flex items-center rounded-xl bg-[#101010] border border-[#C6A15B]/30 p-0.5 ${className}`}
      role="group"
      aria-label="Language switcher"
    >
      <span className="px-1.5 text-[#C6A15B] hidden sm:inline-flex items-center">
        <Globe className="w-3.5 h-3.5" />
      </span>
      <button
        type="button"
        onClick={() => setLang('ar')}
        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors ${
          lang === 'ar'
            ? 'bg-[#C6A15B] text-[#070709]'
            : 'text-neutral-400 hover:text-white'
        }`}
      >
        {compact ? 'ع' : 'العربية'}
      </button>
      <button
        type="button"
        onClick={() => setLang('en')}
        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors ${
          lang === 'en'
            ? 'bg-[#C6A15B] text-[#070709]'
            : 'text-neutral-400 hover:text-white'
        }`}
      >
        {compact ? 'EN' : 'English'}
      </button>
    </div>
  );
};
