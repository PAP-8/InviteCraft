import { THEME_PRESETS } from '../data/themes';
import type { EventType, InviteConfig, ThemeId } from '../types/invite';
import { generateId, slugify } from './slug';

const VALID_THEMES = Object.keys(THEME_PRESETS) as ThemeId[];

const VALID_EVENT_TYPES: EventType[] = [
  'wedding',
  'engagement',
  'birthday',
  'anniversary',
  'other',
];

export function createBlankInvite(
  themeId: ThemeId = 'royal-wedding',
  eventType: EventType = 'wedding'
): InviteConfig {
  const preset = THEME_PRESETS[themeId] ?? THEME_PRESETS['royal-wedding'];
  const future = new Date();
  future.setDate(future.getDate() + 30);
  const dateStr = `${future.getFullYear()}-${String(future.getMonth() + 1).padStart(2, '0')}-${String(
    future.getDate()
  ).padStart(2, '0')}`;
  const now = new Date().toISOString();

  return {
    id: generateId('inv'),
    slug: `new-celebration-${Math.random().toString(36).slice(2, 6)}`,
    editKey: Math.random().toString(36).slice(2, 8),
    eventType,
    themeId,
    status: 'draft',
    createdAt: now,
    updatedAt: now,
    content: {
      title: 'Join Us to Celebrate',
      honorees: 'Your Names Here',
      tagline: 'An unforgettable evening filled with joy, music, and warm company',
      description:
        'We would love for you to be part of this special milestone. Please check the details below and share your RSVP so we can prepare a warm welcome.',
      eventDetails:
        eventType === 'wedding'
          ? {
              groomName: '',
              brideName: '',
              groomParents: '',
              brideParents: '',
              muhurthamTime: '',
              blessingsNote: 'With the blessings of our elders & loved ones',
            }
          : {},
      date: dateStr,
      time: '18:30',
      endTime: '22:30',
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata',
      venueName: 'The Garden Pavilion',
      address: '123 Celebration Avenue, City Center',
      googleMapsUrl: '',
      hostContact: '',
    },
    media: {
      coverPhoto: null,
      gallery: [],
    },
    sections: {
      showCountdown: true,
      showSchedule: true,
      showDressCode: true,
      showGiftNote: false,
      showGallery: false,
      showRsvp: true,
      schedule: [
        {
          id: generateId('sch'),
          time: '06:30 PM',
          title: 'Guest Arrival & Welcome Drinks',
          location: 'Main Entrance',
          note: '',
        },
        {
          id: generateId('sch'),
          time: '07:30 PM',
          title: 'Main Ceremony & Toasts',
          location: 'Celebration Hall',
          note: '',
        },
        {
          id: generateId('sch'),
          time: '08:30 PM',
          title: 'Dinner & Dancing',
          location: 'Garden Terrace',
          note: '',
        },
      ],
      dressCode: {
        title: 'Smart Festive',
        description: 'Dress comfortably to celebrate and dance the night away.',
        paletteHints: [preset.style.primaryColor, preset.style.accentColor, preset.style.backgroundColor],
      },
      giftNote: {
        title: 'With Love',
        message: 'Your presence and blessings mean everything to us.',
        registryUrl: '',
        registryLabel: 'View Registry',
      },
    },
    style: { ...preset.style },
  };
}

/**
 * Safely hydrates partial or imported JSON into a complete `InviteConfig` object.
 * This prevents crashes when importing older backups or editing hand-crafted JSON.
 */
export function normalizeInviteConfig(raw: unknown): InviteConfig {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Invitation JSON must be an object.');
  }

  const input = raw as Partial<InviteConfig>;
  const themeId: ThemeId = VALID_THEMES.includes(input.themeId as ThemeId)
    ? (input.themeId as ThemeId)
    : 'royal-wedding';
  const eventType: EventType = VALID_EVENT_TYPES.includes(input.eventType as EventType)
    ? (input.eventType as EventType)
    : 'wedding';

  const base = createBlankInvite(themeId, eventType);
  const content = {
    ...base.content,
    ...(input.content ?? {}),
    eventDetails: input.content?.eventDetails ? { ...input.content.eventDetails } : undefined,
  };
  const slugCandidate = slugify(input.slug || `${content.honorees}-${content.title}`) || base.slug;

  return {
    id: typeof input.id === 'string' && input.id.trim() ? input.id : base.id,
    slug: slugCandidate,
    editKey:
      typeof input.editKey === 'string' && input.editKey.trim()
        ? input.editKey.trim()
        : base.editKey,
    ownerUid: typeof input.ownerUid === 'string' ? input.ownerUid : undefined,
    ownerEmail: typeof input.ownerEmail === 'string' ? input.ownerEmail : undefined,
    eventType,
    themeId,
    status: input.status === 'published' ? 'published' : 'draft',
    createdAt: typeof input.createdAt === 'string' ? input.createdAt : base.createdAt,
    updatedAt: new Date().toISOString(),
    content,
    media: {
      coverPhoto: input.media?.coverPhoto?.url ? input.media.coverPhoto : null,
      gallery: Array.isArray(input.media?.gallery)
        ? input.media.gallery.filter((item) => item && typeof item.url === 'string' && item.url)
        : [],
    },
    sections: {
      ...base.sections,
      ...(input.sections ?? {}),
      schedule: Array.isArray(input.sections?.schedule)
        ? input.sections.schedule.map((item) => ({
            id: item.id || generateId('sch'),
            time: item.time || '',
            title: item.title || '',
            location: item.location || '',
            note: item.note || '',
          }))
        : base.sections.schedule,
      dressCode: {
        ...base.sections.dressCode,
        ...(input.sections?.dressCode ?? {}),
        paletteHints: Array.isArray(input.sections?.dressCode?.paletteHints)
          ? input.sections.dressCode.paletteHints
          : base.sections.dressCode.paletteHints,
      },
      giftNote: {
        ...base.sections.giftNote,
        ...(input.sections?.giftNote ?? {}),
      },
    },
    style: {
      ...base.style,
      ...(input.style ?? {}),
      overlayIntensity: Math.max(
        0,
        Math.min(80, Number(input.style?.overlayIntensity ?? base.style.overlayIntensity))
      ),
    },
  };
}

/**
 * Sanitizes external links so only http/https URLs are ever rendered in hrefs.
 */
export function safeExternalUrl(url: string | undefined): string | null {
  if (!url || !url.trim()) return null;
  try {
    const parsed = new URL(url.trim());
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}
