import type { ThemeId } from '../types/invite';

interface OrnamentDividerProps {
  themeId: ThemeId;
  color: string;
  className?: string;
}

/**
 * Theme-aware decorative divider drawn as crisp inline SVG so ornaments stay
 * razor-sharp on retina phones and scale cleanly inside narrow containers.
 */
export function OrnamentDivider({ themeId, color, className = '' }: OrnamentDividerProps) {
  if (themeId === 'royal-wedding') {
    return (
      <div className={`flex items-center justify-center gap-3 my-6 ${className}`} aria-hidden="true">
        <span className="h-px w-12 sm:w-20" style={{ backgroundColor: `${color}80` }} />
        <svg className="animate-soft-float" width="42" height="18" viewBox="0 0 42 18" fill="none">
          <path d="M21 1L25 9L21 17L17 9L21 1Z" stroke={color} strokeWidth="1.2" fill={`${color}30`} />
          <circle cx="9" cy="9" r="2.2" fill={color} />
          <circle cx="33" cy="9" r="2.2" fill={color} />
          <path d="M1 9H6M36 9H41" stroke={color} strokeWidth="1.2" strokeLinecap="round" />
        </svg>
        <span className="h-px w-12 sm:w-20" style={{ backgroundColor: `${color}80` }} />
      </div>
    );
  }

  if (themeId === 'emerald-botanical') {
    return (
      <div className={`flex items-center justify-center gap-3 my-6 ${className}`} aria-hidden="true">
        <span className="h-px w-12 sm:w-20" style={{ backgroundColor: `${color}70` }} />
        <svg className="animate-soft-float" width="44" height="18" viewBox="0 0 44 18" fill="none">
          <path
            d="M22 15C22 15 16 10 15 4C19 4 22 7 22 11C22 7 25 4 29 4C28 10 22 15 22 15Z"
            stroke={color}
            strokeWidth="1.25"
            fill={`${color}26`}
          />
          <circle cx="8" cy="9" r="2" fill={color} opacity="0.6" />
          <circle cx="36" cy="9" r="2" fill={color} opacity="0.6" />
        </svg>
        <span className="h-px w-12 sm:w-20" style={{ backgroundColor: `${color}70` }} />
      </div>
    );
  }

  if (themeId === 'midnight-soiree' || themeId === 'rose-gold-luxe') {
    return (
      <div className={`flex items-center justify-center gap-3 my-6 ${className}`} aria-hidden="true">
        <span className="h-px w-12 sm:w-20" style={{ backgroundColor: `${color}80` }} />
        <svg className="animate-soft-float" width="38" height="18" viewBox="0 0 38 18" fill="none">
          <path
            d="M19 1L21 7L27 9L21 11L19 17L17 11L11 9L17 7L19 1Z"
            fill={color}
            opacity="0.9"
          />
          <circle cx="5" cy="9" r="1.4" fill={color} opacity="0.55" />
          <circle cx="33" cy="9" r="1.4" fill={color} opacity="0.55" />
        </svg>
        <span className="h-px w-12 sm:w-20" style={{ backgroundColor: `${color}80` }} />
      </div>
    );
  }

  if (themeId === 'ocean-breeze') {
    return (
      <div className={`flex items-center justify-center my-6 ${className}`} aria-hidden="true">
        <svg width="96" height="14" viewBox="0 0 96 14" fill="none">
          <path
            d="M2 7C12 1 22 13 32 7C42 1 52 13 62 7C72 1 82 13 94 7"
            stroke={color}
            strokeWidth="1.5"
            strokeLinecap="round"
            opacity="0.7"
          />
        </svg>
      </div>
    );
  }

  if (themeId === 'sunset-terracotta') {
    return (
      <div className={`flex items-center justify-center gap-3 my-6 ${className}`} aria-hidden="true">
        <span className="h-px w-12 sm:w-20" style={{ backgroundColor: `${color}70` }} />
        <svg width="36" height="16" viewBox="0 0 36 16" fill="none">
          <path d="M8 14A10 10 0 0 1 28 14" stroke={color} strokeWidth="1.4" fill={`${color}24`} />
          <line x1="18" y1="1" x2="18" y2="3" stroke={color} strokeWidth="1.3" strokeLinecap="round" />
          <line x1="2" y1="14" x2="34" y2="14" stroke={color} strokeWidth="1.2" opacity="0.7" />
        </svg>
        <span className="h-px w-12 sm:w-20" style={{ backgroundColor: `${color}70` }} />
      </div>
    );
  }

  if (themeId === 'engagement-gala') {
    return (
      <div className={`flex items-center justify-center gap-3 my-6 ${className}`} aria-hidden="true">
        <span className="h-px w-16 sm:w-24" style={{ backgroundColor: `${color}66` }} />
        <span className="h-1.5 w-1.5 rotate-45" style={{ backgroundColor: color }} />
        <span className="h-px w-16 sm:w-24" style={{ backgroundColor: `${color}66` }} />
      </div>
    );
  }

  if (themeId === 'vibrant-birthday' || themeId === 'lavender-dream') {
    return (
      <div className={`flex items-center justify-center gap-2 my-6 ${className}`} aria-hidden="true">
        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} />
        <span className="h-2 w-8 rounded-full" style={{ backgroundColor: color, opacity: 0.65 }} />
        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: color, opacity: 0.4 }} />
      </div>
    );
  }

  return (
    <div className={`flex items-center justify-center my-6 ${className}`} aria-hidden="true">
      <span className="h-px w-full max-w-[120px]" style={{ backgroundColor: `${color}55` }} />
    </div>
  );
}
