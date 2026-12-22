import type { RsvpRecord } from '../types/invite';

/**
 * Neutralizes spreadsheet formula injection (CSV cells starting with =, +, -, @)
 * and applies RFC 4180 quoting so exported RSVP sheets open safely in Excel and
 * Google Sheets.
 */
function escapeCsvCell(raw: string | number | undefined): string {
  const value = String(raw ?? '');
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  const escaped = safe.replace(/"/g, '""');
  return `"${escaped}"`;
}

export function exportRsvpsToCsv(inviteSlug: string, rsvps: RsvpRecord[]): void {
  const headers = [
    'Name',
    'Status',
    'Guest Count',
    'Dietary Preference',
    'Email',
    'Phone',
    'Wish / Note',
    'Submitted At',
  ];

  const rows = rsvps.map((r) =>
    [
      r.name,
      r.status,
      r.guestCount,
      r.dietaryPreference,
      r.email ?? '',
      r.phone ?? '',
      r.wish,
      r.createdAt,
    ]
      .map(escapeCsvCell)
      .join(',')
  );

  const csv = [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${inviteSlug || 'event'}-rsvps.csv`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
