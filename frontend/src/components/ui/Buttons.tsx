import React from 'react';
import { LucideIcon } from 'lucide-react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  icon?: LucideIcon;
  iconPosition?: 'start' | 'end';
  children: React.ReactNode;
  className?: string;
}

export const PrimaryButton: React.FC<ButtonProps> = ({
  icon: Icon,
  iconPosition = 'start',
  children,
  className = '',
  ...props
}) => {
  return (
    <button className={`btn-primary ${className}`} {...props}>
      {Icon && iconPosition === 'start' && <Icon className="w-4 h-4 rtl:rotate-180" />}
      <span>{children}</span>
      {Icon && iconPosition === 'end' && <Icon className="w-4 h-4 rtl:rotate-180" />}
    </button>
  );
};

export const SecondaryButton: React.FC<ButtonProps> = ({
  icon: Icon,
  iconPosition = 'start',
  children,
  className = '',
  ...props
}) => {
  return (
    <button className={`btn-secondary ${className}`} {...props}>
      {Icon && iconPosition === 'start' && <Icon className="w-4 h-4 text-accent-gold rtl:rotate-180" />}
      <span>{children}</span>
      {Icon && iconPosition === 'end' && <Icon className="w-4 h-4 text-accent-gold rtl:rotate-180" />}
    </button>
  );
};
