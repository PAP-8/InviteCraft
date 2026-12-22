/**
 * Strict schema for InviteCraft user accounts and platform admin settings.
 */

export type UserRole = 'super-admin' | 'admin' | 'user';

export type UserStatus = 'active' | 'blocked';

export interface UserAccount {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  role: UserRole;
  status: UserStatus;
  createdAt: string;
  lastLoginAt: string;
}

export interface AppSettings {
  /** Optional site-wide announcement shown as a slim banner on the Home Hub. */
  announcementEnabled: boolean;
  announcementMessage: string;
  /** When enabled, only admins can open Builder Studio or publish invites. */
  maintenanceMode: boolean;
  /** Allows new users to create invitations (admins are always allowed). */
  allowNewInvitations: boolean;
  /** Public support email displayed on Help & Support and site footer. */
  supportEmail: string;
  /** Public WhatsApp support number displayed on Help & Support and site footer. */
  supportWhatsApp: string;
  updatedAt: string;
  updatedBy?: string;
}

export type SupportStatus = 'open' | 'resolved';

export interface SupportQuery {
  id: string;
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  status: SupportStatus;
  userUid?: string;
  createdAt: string;
}
