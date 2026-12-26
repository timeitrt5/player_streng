import { memo, useEffect, useState } from 'react';
import { Disc3 } from 'lucide-react';

interface CoverArtProps {
  src?: string;
  alt: string;
  accentColor?: string;
  className?: string;
  iconClassName?: string;
}

export const CoverArt = memo(function CoverArt({
  src,
  alt,
  accentColor = '#2A2D34',
  className = 'w-12 h-12 rounded-md',
  iconClassName = 'w-5 h-5',
}: CoverArtProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const useCustomRadius = !className.includes('rounded-full');

  if (!src || failed) {
    return (
      <div
        className={`relative overflow-hidden flex items-center justify-center bg-[var(--v-surface-alt)] border border-[var(--v-border)] shrink-0 ${className}`}
        style={{
          backgroundImage: `radial-gradient(circle at 30% 25%, ${accentColor}55, var(--v-surface-alt) 75%)`,
          ...(useCustomRadius ? { borderRadius: 'var(--v-cover-radius, 10px)' } : {}),
        }}
        aria-label={alt}
      >
        <Disc3 className={`text-[var(--v-text)]/40 ${iconClassName}`} strokeWidth={1.5} />
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden bg-[var(--v-surface-alt)] shrink-0 ${className}`}
      style={useCustomRadius ? { borderRadius: 'var(--v-cover-radius, 10px)' } : undefined}
    >
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        loading="lazy"
        decoding="async"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover block"
      />
    </div>
  );
});
