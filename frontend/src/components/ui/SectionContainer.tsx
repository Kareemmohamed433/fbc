import React from 'react';

interface SectionContainerProps {
  id?: string;
  className?: string;
  children: React.ReactNode;
}

export const SectionContainer: React.FC<SectionContainerProps> = ({ id, className = '', children }) => {
  return (
    <section id={id} className={`section-spacing relative overflow-hidden ${className}`}>
      <div className="section-container relative z-10">
        {children}
      </div>
    </section>
  );
};
