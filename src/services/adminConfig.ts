/**
 * Default protected Super Admin email addresses.
 * Always compared case-insensitively so casing differences (e.g., Ppatil2804@gmail.com)
 * match reliably across Firebase Auth providers and Firestore rules.
 */
export const DEFAULT_ADMIN_EMAILS = [
  'pushkar28042009@gmail.com',
  'ppatil2804@gmail.com',
] as const;

export function isDefaultAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return (DEFAULT_ADMIN_EMAILS as readonly string[]).includes(email.trim().toLowerCase());
}
