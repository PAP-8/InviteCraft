import type { InviteConfig } from '../types/invite';

/**
 * Escapes text per RFC 5545 §3.3.11 so commas, semicolons, backslashes, and
 * newlines in venue addresses or descriptions don't break calendar imports.
 */
function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function formatIcsLocalDateTime(date: Date): string {
  return (
    `${date.getFullYear()}${pad2(date.getMonth() + 1)}${pad2(date.getDate())}` +
    `T${pad2(date.getHours())}${pad2(date.getMinutes())}00`
  );
}

function formatIcsUtcStamp(date: Date): string {
  return (
    `${date.getUTCFullYear()}${pad2(date.getUTCMonth() + 1)}${pad2(date.getUTCDate())}` +
    `T${pad2(date.getUTCHours())}${pad2(date.getUTCMinutes())}${pad2(date.getUTCSeconds())}Z`
  );
}

/**
 * Parses invite date + time into local Date objects with sensible 3-hour
 * default duration when endTime is missing or earlier than startTime.
 */
export function getInviteEventDates(invite: InviteConfig): { start: Date; end: Date } | null {
  const { date, time, endTime } = invite.content;
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;

  const [y, m, d] = date.split('-').map(Number);
  const [sh, sm] = (time && /^\d{2}:\d{2}$/.test(time) ? time : '18:00').split(':').map(Number);
  const start = new Date(y, m - 1, d, sh, sm, 0);
  if (Number.isNaN(start.getTime())) return null;

  let end = new Date(start.getTime() + 3 * 60 * 60 * 1000);
  if (endTime && /^\d{2}:\d{2}$/.test(endTime)) {
    const [eh, em] = endTime.split(':').map(Number);
    const candidate = new Date(y, m - 1, d, eh, em, 0);
    if (candidate.getTime() > start.getTime()) {
      end = candidate;
    }
  }
  return { start, end };
}

/**
 * Builds an RFC 5545 `.ics` calendar file string for Apple Calendar, Google
 * Calendar, and Outlook desktop/mobile imports.
 */
export function buildIcsContent(invite: InviteConfig, inviteUrl?: string): string {
  const dates = getInviteEventDates(invite);
  if (!dates) {
    throw new Error('Event date is missing or invalid.');
  }

  const summary = `${invite.content.honorees} — ${invite.content.title}`;
  const locationParts = [invite.content.venueName, invite.content.address].filter(Boolean);
  const descParts = [invite.content.tagline, invite.content.description];
  if (invite.content.googleMapsUrl) {
    descParts.push(`Map: ${invite.content.googleMapsUrl}`);
  }
  if (inviteUrl) {
    descParts.push(`Invitation: ${inviteUrl}`);
  }

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//InviteCraft//Digital Invitations//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${invite.slug}@invitecraft.app`,
    `DTSTAMP:${formatIcsUtcStamp(new Date())}`,
    `DTSTART:${formatIcsLocalDateTime(dates.start)}`,
    `DTEND:${formatIcsLocalDateTime(dates.end)}`,
    `SUMMARY:${escapeIcsText(summary)}`,
    `DESCRIPTION:${escapeIcsText(descParts.filter(Boolean).join('\n\n'))}`,
    locationParts.length ? `LOCATION:${escapeIcsText(locationParts.join(', '))}` : '',
    'BEGIN:VALARM',
    'TRIGGER:-P1D',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeIcsText(`Reminder: ${summary}`)}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].filter(Boolean);

  return lines.join('\r\n');
}

/**
 * Triggers a browser download of the generated `.ics` calendar invite.
 */
export function downloadInviteIcs(invite: InviteConfig, inviteUrl?: string): void {
  const content = buildIcsContent(invite, inviteUrl);
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${invite.slug || 'event'}.ics`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

/**
 * Formats YYYY-MM-DD and HH:mm into a readable, locale-friendly display string.
 */
export function formatEventDate(dateStr: string): string {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return 'Date to be announced';
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export function formatEventTime(timeStr: string): string {
  if (!timeStr || !/^\d{2}:\d{2}$/.test(timeStr)) return '';
  const [h, m] = timeStr.split(':').map(Number);
  const date = new Date(2000, 0, 1, h, m);
  return date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
}
