import React from 'react';
import { Sparkles, LucideIcon } from 'lucide-react';

interface SectionHeaderProps {
  badge?: string;
  badgeIcon?: LucideIcon;
  title: string;
  subtitle?: string;
  description?: string;
  lang?: 'ar' | 'en';
  className?: string;
}

export const SectionHeader: React.FC<SectionHeaderProps> = ({
  badge,
  badgeIcon: BadgeIcon = Sparkles,
  title,
  subtitle,
  description,
  lang = 'ar',
  className = ''
}) => {
  return (
    <div className={`text-center max-w-3xl mx-auto mb-16 sm:mb-20 flex flex-col items-center ${className}`}>
      {/* Badge */}
      {badge && (
        <div className="fbc-badge mb-4">
          <BadgeIcon className="w-3.5 h-3.5 text-accent-gold" />
          <span>{badge}</span>
        </div>
      )}

      {/* Main Heading */}
      <h2 className="title-h2 text-ivory-100 font-heading mb-3">
        <span className="text-gold-gradient block">{title}</span>
      </h2>

      {/* Subtitle */}
      {subtitle && (
        <p className="text-ivory-200 text-lg sm:text-xl font-medium tracking-wide mb-4">
          {subtitle}
        </p>
      )}

      {/* Short Description (max-width: 720px) */}
      {description && (
        <p className="text-paragraph max-w-[720px] mx-auto text-center text-sm sm:text-base leading-relaxed">
          {description}
        </p>
      )}
    </div>
  );
};
