import type {
  BackgroundPatternId,
  EventType,
  FontPairingId,
  LayoutId,
  ThemeId,
  ThemePreset,
} from '../types/invite';

export interface LayoutMeta {
  id: LayoutId;
  name: string;
  tagline: string;
  bestFor: string;
}

/**
 * Six genuinely distinct structural page layouts that users can pair with any
 * color palette, font, or theme preset.
 */
export const LAYOUT_OPTIONS: LayoutMeta[] = [
  {
    id: 'classic-centered',
    name: 'Classic Framed',
    tagline: 'Double-border card & centered hero',
    bestFor: 'Traditional Weddings',
  },
  {
    id: 'editorial-split',
    name: 'Editorial Split',
    tagline: 'Magazine 2-column hero & ruled strip',
    bestFor: 'Engagements & Galas',
  },
  {
    id: 'fullbleed-hero',
    name: 'Cinematic Hero',
    tagline: 'Full-width banner & overlapping sheet',
    bestFor: 'Destination Events',
  },
  {
    id: 'minimal-grid',
    name: 'Swiss Poster Grid',
    tagline: 'Giant date numeral & sharp architecture',
    bestFor: 'Modern & Minimal',
  },
  {
    id: 'ticket-pass',
    name: 'VIP Ticket Pass',
    tagline: 'Perforated tear stub & barcode strip',
    bestFor: 'Parties & Black-Tie',
  },
  {
    id: 'bento-modern',
    name: 'Bento Showcase',
    tagline: 'Modular rounded tile dashboard',
    bestFor: 'Birthdays & Showers',
  },
  {
    id: 'polaroid-scrapbook',
    name: 'Polaroid Scrapbook',
    tagline: 'Tilted taped card with gentle sway',
    bestFor: 'Casual & Sweet Parties',
  },
  {
    id: 'magazine-cover',
    name: 'Magazine Cover',
    tagline: 'Bold masthead & cover callouts',
    bestFor: 'Editorial & Chic Events',
  },
  {
    id: 'envelope-seal',
    name: 'Envelope & Wax Seal',
    tagline: 'Interactive tap-to-open animated seal',
    bestFor: 'Weddings & Formal Galas',
  },
  {
    id: 'timeline-story',
    name: 'Story Spine',
    tagline: 'Vertical milestone spine with pulse nodes',
    bestFor: 'Anniversaries & Journeys',
  },
  {
    id: 'curtain-reveal',
    name: 'Velvet Curtain Reveal',
    tagline: 'Tap to part pleated theatre curtains',
    bestFor: 'Grand Weddings & Galas',
  },
  {
    id: 'gift-box-ribbon',
    name: 'Gift Box & Ribbon',
    tagline: 'Interactive ribbon bow unwrap animation',
    bestFor: 'Birthdays & Showers',
  },
  {
    id: 'passport-stamp',
    name: 'Travel Passport',
    tagline: 'Tap to stamp & open booklet invite',
    bestFor: 'Destination Weddings',
  },
  {
    id: 'vinyl-record',
    name: 'Spinning Vinyl Sleeve',
    tagline: 'Animated spinning record gatefold reveal',
    bestFor: 'Parties & Milestone Nights',
  },
];

export interface FontPairingMeta {
  id: FontPairingId;
  label: string;
  headingClass: string;
  bodyClass: string;
  sample: string;
}

export const FONT_PAIRINGS: Record<FontPairingId, FontPairingMeta> = {
  'royal-serif': {
    id: 'royal-serif',
    label: 'Royal Serif (Cormorant + Jakarta)',
    headingClass: 'font-cormorant',
    bodyClass: 'font-jakarta',
    sample: 'Cormorant Garamond',
  },
  editorial: {
    id: 'editorial',
    label: 'Editorial (DM Serif + Jakarta)',
    headingClass: 'font-dmserif',
    bodyClass: 'font-jakarta',
    sample: 'DM Serif Display',
  },
  'playful-rounded': {
    id: 'playful-rounded',
    label: 'Playful Rounded (Fredoka + Nunito)',
    headingClass: 'font-fredoka',
    bodyClass: 'font-nunito',
    sample: 'Fredoka Rounded',
  },
  'clean-sans': {
    id: 'clean-sans',
    label: 'Clean Minimal (Space Grotesk + Inter)',
    headingClass: 'font-space',
    bodyClass: 'font-inter',
    sample: 'Space Grotesk',
  },
};

export const BACKGROUND_PATTERNS: { id: BackgroundPatternId; label: string; className: string }[] = [
  { id: 'none', label: 'None', className: '' },
  { id: 'floral-dots', label: 'Floral Dots', className: 'pattern-floral-dots' },
  { id: 'arch', label: 'Subtle Arch', className: 'pattern-arch' },
  { id: 'grid', label: 'Fine Grid', className: 'pattern-grid' },
  { id: 'stars', label: 'Starlight', className: 'pattern-stars' },
  { id: 'confetti-bg', label: 'Confetti Dots', className: 'pattern-confetti-bg' },
];

export const EVENT_TYPE_LABELS: Record<EventType, string> = {
  wedding: 'Wedding',
  engagement: 'Engagement',
  birthday: 'Birthday',
  anniversary: 'Anniversary',
  other: 'Celebration',
};

/**
 * Determines whether a hex background color is dark so cards, countdown tiles,
 * and RSVP inputs automatically switch to legible high-contrast surfaces.
 */
export function isDarkHex(hex: string): boolean {
  const cleaned = hex.replace('#', '').trim();
  const full =
    cleaned.length === 3
      ? cleaned
          .split('')
          .map((c) => c + c)
          .join('')
      : cleaned;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return false;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance < 0.45;
}

/**
 * Ten curated visual designs covering weddings, engagements, birthdays,
 * anniversaries, garden brunches, coastal parties, and black-tie soirées.
 * Switching designs never alters user event content or uploaded photos.
 */
export const THEME_PRESETS: Record<ThemeId, ThemePreset> = {
  'royal-wedding': {
    id: 'royal-wedding',
    name: 'Royal Wedding',
    subtitle: 'Ivory, Burgundy & Gold',
    recommendedFor: 'wedding',
    description: 'Ivory canvas, antique gold dividers, serif display typography, and arched framing.',
    swatches: ['#FAF6F0', '#6B1D2E', '#C59B38'],
    style: {
      layoutId: 'classic-centered',
      primaryColor: '#6B1D2E',
      accentColor: '#C59B38',
      backgroundColor: '#FAF6F0',
      textColor: '#2B1D1D',
      fontPairing: 'royal-serif',
      pattern: 'floral-dots',
      overlayIntensity: 18,
      confettiEnabled: false,
      musicUrl: '',
      musicEnabled: false,
    },
  },
  'emerald-botanical': {
    id: 'emerald-botanical',
    name: 'Emerald Botanical',
    subtitle: 'Sage & Forest Green',
    recommendedFor: 'wedding',
    description: 'Fresh garden serenity with forest-green typography, botanical dividers, and soft sage tones.',
    swatches: ['#F3F7F4', '#1B4332', '#74A57F'],
    style: {
      layoutId: 'editorial-split',
      primaryColor: '#1B4332',
      accentColor: '#6A9B76',
      backgroundColor: '#F3F7F4',
      textColor: '#1C2D25',
      fontPairing: 'royal-serif',
      pattern: 'floral-dots',
      overlayIntensity: 16,
      confettiEnabled: false,
      musicUrl: '',
      musicEnabled: false,
    },
  },
  'sunset-terracotta': {
    id: 'sunset-terracotta',
    name: 'Sunset Terracotta',
    subtitle: 'Warm Boho & Amber',
    recommendedFor: 'wedding',
    description: 'Sun-baked clay, golden amber highlights, and desert-arch warmth for destination celebrations.',
    swatches: ['#FDF6EE', '#9A3412', '#D97706'],
    style: {
      layoutId: 'fullbleed-hero',
      primaryColor: '#9A3412',
      accentColor: '#D97706',
      backgroundColor: '#FDF6EE',
      textColor: '#3B2314',
      fontPairing: 'editorial',
      pattern: 'arch',
      overlayIntensity: 14,
      confettiEnabled: false,
      musicUrl: '',
      musicEnabled: false,
    },
  },
  'engagement-gala': {
    id: 'engagement-gala',
    name: 'Engagement Gala',
    subtitle: 'Champagne & Blush',
    recommendedFor: 'engagement',
    description: 'Minimalist editorial layout with soft blush tones, hairline rules, and champagne accents.',
    swatches: ['#FBF5F3', '#5C3B3E', '#D4A394'],
    style: {
      layoutId: 'editorial-split',
      primaryColor: '#5C3B3E',
      accentColor: '#C98F7C',
      backgroundColor: '#FBF5F3',
      textColor: '#2F2324',
      fontPairing: 'editorial',
      pattern: 'arch',
      overlayIntensity: 12,
      confettiEnabled: false,
      musicUrl: '',
      musicEnabled: false,
    },
  },
  'rose-gold-luxe': {
    id: 'rose-gold-luxe',
    name: 'Rose Gold Luxe',
    subtitle: 'Dusty Rose & Shimmer',
    recommendedFor: 'anniversary',
    description: 'Romantic blush-pearl canvas paired with deep rose typography and shimmering rose-gold details.',
    swatches: ['#FCF6F6', '#7F3944', '#C08088'],
    style: {
      layoutId: 'classic-centered',
      primaryColor: '#7F3944',
      accentColor: '#C08088',
      backgroundColor: '#FCF6F6',
      textColor: '#382226',
      fontPairing: 'editorial',
      pattern: 'stars',
      overlayIntensity: 18,
      confettiEnabled: false,
      musicUrl: '',
      musicEnabled: false,
    },
  },
  'midnight-soiree': {
    id: 'midnight-soiree',
    name: 'Midnight Soirée',
    subtitle: 'Dark Luxury & Gold',
    recommendedFor: 'other',
    description: 'Sleek obsidian night canvas with luminous champagne gold accents and starlight texture.',
    swatches: ['#0F1117', '#F5D076', '#94A3B8'],
    style: {
      layoutId: 'ticket-pass',
      primaryColor: '#F0C75E',
      accentColor: '#C59B38',
      backgroundColor: '#0F1117',
      textColor: '#F3EFE6',
      fontPairing: 'royal-serif',
      pattern: 'stars',
      overlayIntensity: 26,
      confettiEnabled: false,
      musicUrl: '',
      musicEnabled: false,
    },
  },
  'vibrant-birthday': {
    id: 'vibrant-birthday',
    name: 'Vibrant Birthday',
    subtitle: 'Bold Gradients & Confetti',
    recommendedFor: 'birthday',
    description: 'Playful rounded typography, energetic violet-coral gradients, and animated confetti.',
    swatches: ['#FFF7ED', '#6D28D9', '#EC4899'],
    style: {
      layoutId: 'bento-modern',
      primaryColor: '#6D28D9',
      accentColor: '#EC4899',
      backgroundColor: '#FFF7ED',
      textColor: '#1E1B4B',
      fontPairing: 'playful-rounded',
      pattern: 'confetti-bg',
      overlayIntensity: 20,
      confettiEnabled: true,
      musicUrl: '',
      musicEnabled: false,
    },
  },
  'lavender-dream': {
    id: 'lavender-dream',
    name: 'Lavender Dream',
    subtitle: 'Soft Lilac & Plum',
    recommendedFor: 'birthday',
    description: 'Airy pastel violet palette with soft curves for bridal showers, sweet 16s, and spring parties.',
    swatches: ['#F8F5FF', '#5B21B6', '#A78BFA'],
    style: {
      layoutId: 'bento-modern',
      primaryColor: '#5B21B6',
      accentColor: '#A78BFA',
      backgroundColor: '#F8F5FF',
      textColor: '#2E1065',
      fontPairing: 'playful-rounded',
      pattern: 'floral-dots',
      overlayIntensity: 18,
      confettiEnabled: false,
      musicUrl: '',
      musicEnabled: false,
    },
  },
  'ocean-breeze': {
    id: 'ocean-breeze',
    name: 'Ocean Breeze',
    subtitle: 'Coastal Navy & Sky',
    recommendedFor: 'other',
    description: 'Crisp sunlit blues and deep nautical navy for beach weddings, yacht days, and pool parties.',
    swatches: ['#F0F7FC', '#0C4A6E', '#0EA5E9'],
    style: {
      layoutId: 'fullbleed-hero',
      primaryColor: '#0C4A6E',
      accentColor: '#0284C7',
      backgroundColor: '#F0F7FC',
      textColor: '#0F2940',
      fontPairing: 'clean-sans',
      pattern: 'arch',
      overlayIntensity: 14,
      confettiEnabled: false,
      musicUrl: '',
      musicEnabled: false,
    },
  },
  'classic-minimal': {
    id: 'classic-minimal',
    name: 'Classic Minimal',
    subtitle: 'Monochrome & Slate',
    recommendedFor: 'anniversary',
    description: 'Clean Swiss-inspired grid, high-contrast slate typography, and calm negative space.',
    swatches: ['#F8FAFC', '#0F172A', '#64748B'],
    style: {
      layoutId: 'minimal-grid',
      primaryColor: '#0F172A',
      accentColor: '#64748B',
      backgroundColor: '#F8FAFC',
      textColor: '#0F172A',
      fontPairing: 'clean-sans',
      pattern: 'grid',
      overlayIntensity: 10,
      confettiEnabled: false,
      musicUrl: '',
      musicEnabled: false,
    },
  },
};

export const THEME_LIST: ThemePreset[] = Object.values(THEME_PRESETS);

export const THEME_FILTER_OPTIONS: { id: 'all' | EventType; label: string }[] = [
  { id: 'all', label: 'All Designs' },
  { id: 'wedding', label: 'Wedding' },
  { id: 'engagement', label: 'Engagement' },
  { id: 'birthday', label: 'Birthday' },
  { id: 'anniversary', label: 'Anniversary' },
  { id: 'other', label: 'Gala & Party' },
];

export const FOCAL_POINT_CLASS: Record<string, string> = {
  center: 'object-center',
  top: 'object-top',
  bottom: 'object-bottom',
  left: 'object-left',
  right: 'object-right',
};
