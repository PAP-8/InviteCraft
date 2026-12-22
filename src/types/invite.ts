/**
 * Strict TypeScript schema for InviteCraft invitations and RSVPs.
 * Every optional section and visual control carries safe defaults so switching
 * themes or importing older JSON configs never crashes the renderer.
 */

export type EventType = 'wedding' | 'engagement' | 'birthday' | 'anniversary' | 'other';

export type ThemeId =
  | 'royal-wedding'
  | 'engagement-gala'
  | 'vibrant-birthday'
  | 'classic-minimal'
  | 'emerald-botanical'
  | 'midnight-soiree'
  | 'sunset-terracotta'
  | 'lavender-dream'
  | 'ocean-breeze'
  | 'rose-gold-luxe';

export type LayoutId =
  | 'classic-centered'
  | 'editorial-split'
  | 'fullbleed-hero'
  | 'minimal-grid'
  | 'ticket-pass'
  | 'bento-modern'
  | 'polaroid-scrapbook'
  | 'magazine-cover'
  | 'envelope-seal'
  | 'timeline-story'
  | 'curtain-reveal'
  | 'gift-box-ribbon'
  | 'passport-stamp'
  | 'vinyl-record';

export type FontPairingId =
  | 'royal-serif'
  | 'editorial'
  | 'playful-rounded'
  | 'clean-sans';

export type BackgroundPatternId =
  | 'none'
  | 'floral-dots'
  | 'grid'
  | 'stars'
  | 'confetti-bg'
  | 'arch';

export type ImageFitMode = 'cover' | 'contain';

export type FocalPoint = 'center' | 'top' | 'bottom' | 'left' | 'right';

export type RsvpStatus = 'attending' | 'maybe' | 'declined';

export interface ImageAsset {
  /** Compressed Data URL (local/draft mode) or Firebase Storage HTTPS URL. */
  url: string;
  alt: string;
  fit: ImageFitMode;
  /** CSS object-position focal anchor so portraits don't slice off faces. */
  focalPoint: FocalPoint;
  name?: string;
}

export interface ScheduleItem {
  id: string;
  time: string;
  title: string;
  location: string;
  note: string;
}

export interface DressCodeSection {
  title: string;
  description: string;
  /** Hex swatches rendered as color chips on the invitation. */
  paletteHints: string[];
}

export interface GiftNoteSection {
  title: string;
  message: string;
  registryUrl: string;
  registryLabel: string;
}

export interface EventDetails {
  // Wedding format
  groomName?: string;
  brideName?: string;
  groomParents?: string;
  brideParents?: string;
  muhurthamTime?: string;
  blessingsNote?: string;
  // Engagement format
  partnerOneName?: string;
  partnerTwoName?: string;
  partnerOneParents?: string;
  partnerTwoParents?: string;
  ringCeremonyTime?: string;
  // Birthday format
  honoreeName?: string;
  milestoneAge?: string;
  partyTheme?: string;
  // Anniversary format
  coupleNames?: string;
  milestoneYears?: string;
  weddingYear?: string;
  // Shared host / celebration metadata
  hostedBy?: string;
  celebrationType?: string;
  specialNote?: string;
}

export interface InviteContent {
  title: string;
  honorees: string;
  tagline: string;
  description: string;
  /** Structured fields tailored to the selected event type (Wedding, Birthday, etc.). */
  eventDetails?: EventDetails;
  /** ISO date string (YYYY-MM-DD). */
  date: string;
  /** 24-hour local event start time (HH:mm). */
  time: string;
  /** Optional 24-hour local event end time (HH:mm) for .ics exports. */
  endTime: string;
  timezone: string;
  venueName: string;
  address: string;
  googleMapsUrl: string;
  hostContact: string;
}

export interface InviteMedia {
  coverPhoto: ImageAsset | null;
  gallery: ImageAsset[];
}

export interface InviteSections {
  showCountdown: boolean;
  showSchedule: boolean;
  showDressCode: boolean;
  showGiftNote: boolean;
  showGallery: boolean;
  showRsvp: boolean;
  schedule: ScheduleItem[];
  dressCode: DressCodeSection;
  giftNote: GiftNoteSection;
}

export interface InviteStyle {
  /** Structural page composition independent of color palette. */
  layoutId?: LayoutId;
  primaryColor: string;
  accentColor: string;
  backgroundColor: string;
  textColor: string;
  fontPairing: FontPairingId;
  pattern: BackgroundPatternId;
  /** Overlay tint opacity percentage (0–80) placed over background pattern/photo. */
  overlayIntensity: number;
  confettiEnabled: boolean;
  musicUrl: string;
  musicEnabled: boolean;
}

export interface InviteConfig {
  id: string;
  slug: string;
  /** Simple passcode allowing the host to open the RSVP dashboard without Firebase Auth. */
  editKey: string;
  /** Firebase Auth UID of the Google account that owns this invitation. */
  ownerUid?: string;
  /** Email address of the invitation owner (displayed in Studio/dashboard). */
  ownerEmail?: string;
  eventType: EventType;
  themeId: ThemeId;
  status: 'draft' | 'published';
  createdAt: string;
  updatedAt: string;
  content: InviteContent;
  media: InviteMedia;
  sections: InviteSections;
  style: InviteStyle;
}

export interface RsvpRecord {
  id: string;
  inviteSlug: string;
  name: string;
  email?: string;
  phone?: string;
  guestCount: number;
  dietaryPreference: string;
  status: RsvpStatus;
  wish: string;
  createdAt: string;
}

export interface ThemePreset {
  id: ThemeId;
  name: string;
  subtitle: string;
  recommendedFor: EventType;
  description: string;
  swatches: [string, string, string];
  style: InviteStyle;
}

export type PreviewDevice = 'mobile' | 'tablet' | 'desktop';
