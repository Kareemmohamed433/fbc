import React from 'react';
import { LucideIcon } from 'lucide-react';

interface BadgeProps {
  icon?: LucideIcon;
  children: React.ReactNode;
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({ icon: Icon, children, className = '' }) => {
  return (
    <div className={`fbc-badge ${className}`}>
      {Icon && <Icon className="w-3.5 h-3.5 text-accent-gold" strokeWidth={2} />}
      <span>{children}</span>
    </div>
  );
};
