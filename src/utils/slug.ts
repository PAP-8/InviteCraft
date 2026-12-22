import type { InviteConfig } from '../types/invite';
import { formatEventDate, formatEventTime } from './calendar';

/**
 * Converts arbitrary titles/names into a URL-safe slug suitable for `/i/:slug`
 * and Firestore document IDs.
 */
export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

/**
 * Generates a unique slug by appending an incrementing numeric suffix when a
 * collision exists among existing invitations.
 */
export function ensureUniqueSlug(baseSlug: string, existingSlugs: string[]): string {
  const cleaned = slugify(baseSlug) || `invite-${Date.now().toString(36)}`;
  if (!existingSlugs.includes(cleaned)) return cleaned;
  let counter = 2;
  while (existingSlugs.includes(`${cleaned}-${counter}`)) {
    counter += 1;
  }
  return `${cleaned}-${counter}`;
}

/**
 * Generates a globally collision-resistant slug by appending a short random
 * suffix so two different users creating a "Wedding" invite never collide on
 * `/i/wedding-invitation`.
 */
export function generateUniqueSlug(baseSlug: string, existingSlugs: string[] = []): string {
  const cleaned = slugify(baseSlug) || 'invite';
  const suffix =
    typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function'
      ? Array.from(crypto.getRandomValues(new Uint8Array(4)), (b) => b.toString(36).slice(-1)).join('')
      : Math.random().toString(36).slice(2, 7);
  const candidate = `${cleaned}-${suffix}`.slice(0, 64);
  if (!existingSlugs.includes(candidate)) return candidate;
  return ensureUniqueSlug(candidate, existingSlugs);
}

export function buildGuestShareUrl(slug: string): string {
  if (typeof window === 'undefined') return `/i/${slug}`;
  return `${window.location.origin}/i/${encodeURIComponent(slug)}`;
}

/**
 * Constructs a prefilled WhatsApp share link so hosts can distribute invites
 * over WhatsApp groups in a single tap.
 */
export function buildWhatsAppShareUrl(invite: InviteConfig): string {
  const shareUrl = buildGuestShareUrl(invite.slug);
  const dateText = formatEventDate(invite.content.date);
  const timeText = formatEventTime(invite.content.time);
  const lines = [
    `You're invited to ${invite.content.honorees} — ${invite.content.title}!`,
    `${dateText}${timeText ? ` at ${timeText}` : ''}`,
    invite.content.venueName ? `Venue: ${invite.content.venueName}` : '',
    '',
    `View the invitation & RSVP here: ${shareUrl}`,
  ].filter(Boolean);

  return `https://wa.me/?text=${encodeURIComponent(lines.join('\n'))}`;
}

export function generateId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}
