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

  if (themeId === 'engagement-gala') {
    return (
      <div className={`flex items-center justify-center gap-3 my-6 ${className}`} aria-hidden="true">
        <span className="h-px w-16 sm:w-24" style={{ backgroundColor: `${color}66` }} />
        <span className="h-1.5 w-1.5 rotate-45" style={{ backgroundColor: color }} />
        <span className="h-px w-16 sm:w-24" style={{ backgroundColor: `${color}66` }} />
      </div>
    );
  }

  if (themeId === 'vibrant-birthday') {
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
