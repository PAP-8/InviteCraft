import type {
  BackgroundPatternId,
  EventType,
  FontPairingId,
  ThemeId,
  ThemePreset,
} from '../types/invite';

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
 * Four distinct visual presets that control palette, typography, pattern, and
 * ornament style without altering any of the user's event content.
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
  'engagement-gala': {
    id: 'engagement-gala',
    name: 'Engagement Gala',
    subtitle: 'Champagne & Blush',
    recommendedFor: 'engagement',
    description: 'Minimalist editorial layout with soft blush tones, hairline rules, and champagne accents.',
    swatches: ['#FBF5F3', '#5C3B3E', '#D4A394'],
    style: {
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
  'vibrant-birthday': {
    id: 'vibrant-birthday',
    name: 'Vibrant Birthday',
    subtitle: 'Bold Gradients & Confetti',
    recommendedFor: 'birthday',
    description: 'Playful rounded typography, energetic violet-coral gradients, and animated confetti.',
    swatches: ['#FFF7ED', '#6D28D9', '#EC4899'],
    style: {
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
  'classic-minimal': {
    id: 'classic-minimal',
    name: 'Classic Minimal',
    subtitle: 'Monochrome & Slate',
    recommendedFor: 'anniversary',
    description: 'Clean Swiss-inspired grid, high-contrast slate typography, and calm negative space.',
    swatches: ['#F8FAFC', '#0F172A', '#64748B'],
    style: {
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

export const FOCAL_POINT_CLASS: Record<string, string> = {
  center: 'object-center',
  top: 'object-top',
  bottom: 'object-bottom',
  left: 'object-left',
  right: 'object-right',
};
