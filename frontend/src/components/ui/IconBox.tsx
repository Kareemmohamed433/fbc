import React from 'react';
import { LucideIcon } from 'lucide-react';

interface IconBoxProps {
  icon: LucideIcon;
  className?: string;
}

export const IconBox: React.FC<IconBoxProps> = ({ icon: Icon, className = '' }) => {
  return (
    <div className={`fbc-iconbox ${className}`}>
      <Icon className="w-6 h-6" strokeWidth={1.75} />
    </div>
  );
};
