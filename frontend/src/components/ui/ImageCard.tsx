import React from 'react';

interface ImageCardProps {
  src: string;
  alt: string;
  badge?: string;
  caption?: string;
  className?: string;
  imageClassName?: string;
}

export const ImageCard: React.FC<ImageCardProps> = ({
  src,
  alt,
  badge,
  caption,
  className = '',
  imageClassName = 'h-[460px]'
}) => {
  return (
    <div className={`relative rounded-2xl overflow-hidden border border-[var(--border-subtle)] shadow-dark-card group img-reveal ${className}`}>
      <div className="absolute inset-0 bg-gradient-to-t from-[#070709] via-[#070709]/30 to-transparent z-10 opacity-75 group-hover:opacity-45 transition-opacity duration-500" />
      <img
        src={src}
        alt={alt}
        className={`w-full ${imageClassName} object-cover transform group-hover:scale-105 transition-transform duration-700 ease-out`}
        loading="lazy"
      />
      {(badge || caption) && (
        <div className="absolute bottom-6 inset-x-6 z-20 flex flex-col gap-2">
          {badge && (
            <span className="text-xs font-mono uppercase tracking-widest text-[#dfba73] bg-[#0c0c10]/90 px-3 py-1 rounded-full border border-[var(--border-subtle)] w-fit">
              {badge}
            </span>
          )}
          {caption && (
            <p className="title-card font-heading font-semibold text-ivory-100">
              {caption}
            </p>
          )}
        </div>
      )}
    </div>
  );
};
