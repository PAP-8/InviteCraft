import type { LayoutId } from '../types/invite';

interface LayoutWireframeProps {
  layoutId: LayoutId;
  active?: boolean;
}

/**
 * Compact inline SVG wireframes illustrating each structural layout so users
 * immediately recognize page architecture independent of color palette.
 */
export function LayoutWireframe({ layoutId, active = false }: LayoutWireframeProps) {
  const stroke = active ? '#0f172a' : '#64748b';
  const fill = active ? '#0f172a' : '#94a3b8';
  const soft = active ? '#e2e8f0' : '#f1f5f9';

  if (layoutId === 'editorial-split') {
    return (
      <svg viewBox="0 0 80 54" className="h-11 w-16 shrink-0" aria-hidden="true">
        <rect x="2" y="2" width="76" height="50" rx="5" fill={soft} stroke={stroke} strokeWidth="1.5" />
        <rect x="7" y="8" width="26" height="28" rx="3" fill={fill} opacity="0.7" />
        <rect x="39" y="12" width="32" height="5" rx="2" fill={fill} />
        <rect x="39" y="20" width="22" height="3" rx="1.5" fill={fill} opacity="0.5" />
        <rect x="39" y="26" width="26" height="3" rx="1.5" fill={fill} opacity="0.4" />
        <line x1="7" y1="42" x2="73" y2="42" stroke={stroke} strokeWidth="1" opacity="0.5" />
        <rect x="7" y="45" width="28" height="3" rx="1.5" fill={fill} opacity="0.45" />
        <rect x="43" y="45" width="28" height="3" rx="1.5" fill={fill} opacity="0.45" />
      </svg>
    );
  }

  if (layoutId === 'fullbleed-hero') {
    return (
      <svg viewBox="0 0 80 54" className="h-11 w-16 shrink-0" aria-hidden="true">
        <rect x="2" y="2" width="76" height="50" rx="5" fill={soft} stroke={stroke} strokeWidth="1.5" />
        <rect x="2" y="2" width="76" height="26" rx="4" fill={fill} opacity="0.82" />
        <rect x="18" y="11" width="44" height="5" rx="2" fill="#ffffff" />
        <rect x="26" y="19" width="28" height="2.5" rx="1" fill="#ffffff" opacity="0.75" />
        <rect x="8" y="24" width="64" height="24" rx="4" fill="#ffffff" stroke={stroke} strokeWidth="1" />
        <rect x="18" y="32" width="44" height="3" rx="1.5" fill={fill} opacity="0.55" />
        <rect x="26" y="39" width="28" height="5" rx="2.5" fill={fill} opacity="0.8" />
      </svg>
    );
  }

  if (layoutId === 'minimal-grid') {
    return (
      <svg viewBox="0 0 80 54" className="h-11 w-16 shrink-0" aria-hidden="true">
        <rect x="2" y="2" width="76" height="50" rx="0" fill="#ffffff" stroke={stroke} strokeWidth="1.5" />
        <line x1="2" y1="11" x2="78" y2="11" stroke={stroke} strokeWidth="1" />
        <line x1="28" y1="11" x2="28" y2="38" stroke={stroke} strokeWidth="1" />
        <line x1="2" y1="38" x2="78" y2="38" stroke={stroke} strokeWidth="1" />
        <text x="15" y="28" textAnchor="middle" fontSize="11" fontWeight="700" fill={fill}>
          24
        </text>
        <rect x="34" y="17" width="38" height="5" fill={fill} />
        <rect x="34" y="26" width="26" height="3" fill={fill} opacity="0.45" />
        <rect x="8" y="43" width="64" height="3" fill={fill} opacity="0.4" />
      </svg>
    );
  }

  if (layoutId === 'ticket-pass') {
    return (
      <svg viewBox="0 0 80 54" className="h-11 w-16 shrink-0" aria-hidden="true">
        <rect x="2" y="6" width="76" height="42" rx="5" fill={soft} stroke={stroke} strokeWidth="1.5" />
        <circle cx="2" cy="27" r="4.5" fill="#ffffff" stroke={stroke} strokeWidth="1.5" />
        <circle cx="78" cy="27" r="4.5" fill="#ffffff" stroke={stroke} strokeWidth="1.5" />
        <line x1="52" y1="8" x2="52" y2="46" stroke={stroke} strokeWidth="1.2" strokeDasharray="3 2" />
        <rect x="11" y="15" width="34" height="5" rx="2" fill={fill} />
        <rect x="11" y="24" width="24" height="3" rx="1.5" fill={fill} opacity="0.5" />
        <rect x="11" y="34" width="32" height="6" rx="1" fill={fill} opacity="0.7" />
        <rect x="57" y="15" width="14" height="12" rx="2" fill={fill} opacity="0.8" />
        <rect x="57" y="32" width="14" height="8" rx="1" fill={fill} opacity="0.4" />
      </svg>
    );
  }

  if (layoutId === 'bento-modern') {
    return (
      <svg viewBox="0 0 80 54" className="h-11 w-16 shrink-0" aria-hidden="true">
        <rect x="3" y="4" width="46" height="28" rx="6" fill={fill} opacity="0.8" />
        <rect x="10" y="13" width="32" height="5" rx="2" fill="#ffffff" />
        <rect x="10" y="21" width="20" height="2.5" rx="1" fill="#ffffff" opacity="0.75" />
        <rect x="53" y="4" width="24" height="16" rx="5" fill={soft} stroke={stroke} strokeWidth="1.4" />
        <rect x="53" y="24" width="24" height="26" rx="5" fill={soft} stroke={stroke} strokeWidth="1.4" />
        <rect x="3" y="36" width="22" height="14" rx="5" fill={soft} stroke={stroke} strokeWidth="1.4" />
        <rect x="29" y="36" width="20" height="14" rx="5" fill={soft} stroke={stroke} strokeWidth="1.4" />
      </svg>
    );
  }

  if (layoutId === 'polaroid-scrapbook') {
    return (
      <svg viewBox="0 0 80 54" className="h-11 w-16 shrink-0" aria-hidden="true">
        <rect x="2" y="2" width="76" height="50" rx="5" fill={soft} stroke={stroke} strokeWidth="1.2" opacity="0.7" />
        <g transform="rotate(-4 40 27)">
          <rect x="18" y="6" width="44" height="42" rx="2" fill="#ffffff" stroke={stroke} strokeWidth="1.4" />
          <rect x="22" y="10" width="36" height="24" fill={fill} opacity="0.7" />
          <rect x="26" y="38" width="28" height="3.5" rx="1.5" fill={fill} opacity="0.65" />
          <rect x="33" y="3" width="14" height="6" rx="1" fill="#eab308" opacity="0.75" />
        </g>
      </svg>
    );
  }

  if (layoutId === 'magazine-cover') {
    return (
      <svg viewBox="0 0 80 54" className="h-11 w-16 shrink-0" aria-hidden="true">
        <rect x="14" y="2" width="52" height="50" rx="2" fill="#ffffff" stroke={stroke} strokeWidth="1.5" />
        <rect x="18" y="6" width="44" height="7" fill={fill} />
        <line x1="18" y1="16" x2="62" y2="16" stroke={stroke} strokeWidth="1" />
        <rect x="18" y="20" width="28" height="4.5" rx="1" fill={fill} opacity="0.85" />
        <rect x="18" y="27" width="20" height="3" rx="1" fill={fill} opacity="0.45" />
        <rect x="49" y="20" width="13" height="22" rx="1" fill={soft} stroke={stroke} strokeWidth="1" />
        <rect x="18" y="36" width="26" height="10" rx="1" fill={fill} opacity="0.22" />
      </svg>
    );
  }

  if (layoutId === 'envelope-seal') {
    return (
      <svg viewBox="0 0 80 54" className="h-11 w-16 shrink-0" aria-hidden="true">
        <rect x="6" y="10" width="68" height="36" rx="4" fill={soft} stroke={stroke} strokeWidth="1.5" />
        <path d="M7 12L40 31L73 12" fill="none" stroke={stroke} strokeWidth="1.5" />
        <circle cx="40" cy="30" r="8" fill={fill} />
        <circle cx="40" cy="30" r="5" fill="none" stroke="#ffffff" strokeWidth="1" opacity="0.8" />
      </svg>
    );
  }

  if (layoutId === 'timeline-story') {
    return (
      <svg viewBox="0 0 80 54" className="h-11 w-16 shrink-0" aria-hidden="true">
        <rect x="2" y="2" width="76" height="50" rx="5" fill={soft} stroke={stroke} strokeWidth="1.4" />
        <line x1="16" y1="8" x2="16" y2="46" stroke={stroke} strokeWidth="1.6" />
        <circle cx="16" cy="13" r="3.5" fill={fill} />
        <circle cx="16" cy="27" r="3.5" fill={fill} />
        <circle cx="16" cy="41" r="3.5" fill={fill} />
        <rect x="25" y="9" width="44" height="8" rx="3" fill="#ffffff" stroke={stroke} strokeWidth="1" />
        <rect x="25" y="23" width="38" height="8" rx="3" fill="#ffffff" stroke={stroke} strokeWidth="1" />
        <rect x="25" y="37" width="44" height="8" rx="3" fill="#ffffff" stroke={stroke} strokeWidth="1" />
      </svg>
    );
  }

  if (layoutId === 'curtain-reveal') {
    return (
      <svg viewBox="0 0 80 54" className="h-11 w-16 shrink-0" aria-hidden="true">
        <rect x="2" y="2" width="76" height="50" rx="5" fill="#ffffff" stroke={stroke} strokeWidth="1.4" />
        <rect x="2" y="2" width="24" height="50" rx="4" fill={fill} opacity="0.85" />
        <rect x="54" y="2" width="24" height="50" rx="4" fill={fill} opacity="0.85" />
        <line x1="10" y1="2" x2="10" y2="52" stroke="#ffffff" strokeWidth="1" opacity="0.4" />
        <line x1="18" y1="2" x2="18" y2="52" stroke="#ffffff" strokeWidth="1" opacity="0.4" />
        <line x1="62" y1="2" x2="62" y2="52" stroke="#ffffff" strokeWidth="1" opacity="0.4" />
        <line x1="70" y1="2" x2="70" y2="52" stroke="#ffffff" strokeWidth="1" opacity="0.4" />
        <circle cx="40" cy="27" r="6" fill={fill} opacity="0.35" />
      </svg>
    );
  }

  if (layoutId === 'gift-box-ribbon') {
    return (
      <svg viewBox="0 0 80 54" className="h-11 w-16 shrink-0" aria-hidden="true">
        <rect x="14" y="16" width="52" height="32" rx="4" fill={soft} stroke={stroke} strokeWidth="1.5" />
        <rect x="36" y="16" width="8" height="32" fill={fill} opacity="0.8" />
        <rect x="14" y="28" width="52" height="7" fill={fill} opacity="0.8" />
        <ellipse cx="34" cy="12" rx="7" ry="4.5" transform="rotate(-18 34 12)" fill="none" stroke={stroke} strokeWidth="1.6" />
        <ellipse cx="46" cy="12" rx="7" ry="4.5" transform="rotate(18 46 12)" fill="none" stroke={stroke} strokeWidth="1.6" />
      </svg>
    );
  }

  if (layoutId === 'passport-stamp') {
    return (
      <svg viewBox="0 0 80 54" className="h-11 w-16 shrink-0" aria-hidden="true">
        <rect x="18" y="3" width="44" height="48" rx="4" fill={fill} opacity="0.85" stroke={stroke} strokeWidth="1.4" />
        <rect x="23" y="8" width="34" height="38" rx="2" fill="none" stroke="#ffffff" strokeWidth="0.9" opacity="0.55" />
        <circle cx="40" cy="25" r="9" fill="none" stroke="#ffffff" strokeWidth="1.2" opacity="0.9" />
        <line x1="31" y1="25" x2="49" y2="25" stroke="#ffffff" strokeWidth="0.9" opacity="0.8" />
        <rect x="29" y="38" width="22" height="3" rx="1" fill="#ffffff" opacity="0.8" />
      </svg>
    );
  }

  if (layoutId === 'vinyl-record') {
    return (
      <svg viewBox="0 0 80 54" className="h-11 w-16 shrink-0" aria-hidden="true">
        <circle cx="52" cy="27" r="19" fill={fill} stroke={stroke} strokeWidth="1.2" />
        <circle cx="52" cy="27" r="11" fill="none" stroke="#ffffff" strokeWidth="0.7" opacity="0.35" />
        <circle cx="52" cy="27" r="6" fill={soft} />
        <circle cx="52" cy="27" r="1.8" fill={stroke} />
        <rect x="10" y="7" width="38" height="40" rx="3" fill={soft} stroke={stroke} strokeWidth="1.5" />
        <rect x="16" y="16" width="26" height="4.5" rx="1.5" fill={fill} />
        <rect x="16" y="24" width="18" height="3" rx="1" fill={fill} opacity="0.5" />
      </svg>
    );
  }

  // classic-centered
  return (
    <svg viewBox="0 0 80 54" className="h-11 w-16 shrink-0" aria-hidden="true">
      <rect x="4" y="2" width="72" height="50" rx="6" fill={soft} stroke={stroke} strokeWidth="1.5" />
      <rect x="8" y="6" width="64" height="42" rx="4" fill="none" stroke={stroke} strokeWidth="0.9" opacity="0.6" />
      <path d="M31 24V16a9 9 0 0 1 18 0v8H31z" fill={fill} opacity="0.65" />
      <rect x="19" y="29" width="42" height="4.5" rx="2" fill={fill} />
      <rect x="27" y="36" width="26" height="2.5" rx="1" fill={fill} opacity="0.5" />
      <rect x="30" y="42" width="20" height="3" rx="1.5" fill={fill} opacity="0.75" />
    </svg>
  );
}
