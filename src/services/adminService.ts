import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import type { AppSettings, UserAccount, UserRole, UserStatus } from '../types/admin';
import type { InviteConfig } from '../types/invite';
import { normalizeInviteConfig } from '../utils/validation';
import { isDefaultAdminEmail } from './adminConfig';
import { db, isFirebaseConfigured } from './firebase';
import { loadLocalInvites } from './inviteService';
import { SUPPORT_EMAIL, SUPPORT_WHATSAPP_NUMBER } from './supportService';

const USERS_STORAGE_KEY = 'invitecraft:users:v1';
const SETTINGS_STORAGE_KEY = 'invitecraft:settings:v1';

export const DEFAULT_APP_SETTINGS: AppSettings = {
  announcementEnabled: false,
  announcementMessage: '',
  maintenanceMode: false,
  allowNewInvitations: true,
  supportEmail: SUPPORT_EMAIL,
  supportWhatsApp: SUPPORT_WHATSAPP_NUMBER,
  updatedAt: new Date().toISOString(),
};

function withTimeout<T>(promise: Promise<T>, ms = 3500): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error('Request timed out.')), ms);
    promise.then(
      (value) => {
        window.clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        window.clearTimeout(timer);
        reject(err);
      }
    );
  });
}

function loadLocalUsers(): UserAccount[] {
  try {
    const raw = localStorage.getItem(USERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as UserAccount[]) : [];
  } catch {
    return [];
  }
}

function saveLocalUsers(users: UserAccount[]): void {
  try {
    localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
  } catch {
    // Ignore storage quota issues for user cache.
  }
}

function upsertLocalUser(account: UserAccount): UserAccount[] {
  const existing = loadLocalUsers();
  const idx = existing.findIndex(
    (u) => u.uid === account.uid || u.email.toLowerCase() === account.email.toLowerCase()
  );
  const next =
    idx >= 0 ? existing.map((u, i) => (i === idx ? account : u)) : [account, ...existing];
  saveLocalUsers(next);
  return next;
}

/**
 * Syncs a Google-authenticated user's profile into Firestore `users/{uid}` and
 * localStorage. Automatically assigns `super-admin` to protected default admin
 * emails while preserving any existing admin/blocked flags on regular accounts.
 */
export async function syncUserProfile(user: User): Promise<UserAccount> {
  const email = (user.email ?? '').trim().toLowerCase();
  const now = new Date().toISOString();
  const isDefaultSuperAdmin = isDefaultAdminEmail(email);

  let existing: UserAccount | undefined = loadLocalUsers().find(
    (u) => u.uid === user.uid || u.email.toLowerCase() === email
  );

  if (isFirebaseConfigured && db) {
    try {
      const snap = await withTimeout(getDoc(doc(db, 'users', user.uid)), 3500);
      if (snap.exists()) {
        existing = snap.data() as UserAccount;
      }
    } catch {
      // Fall back to local profile record when offline or rules aren't deployed yet.
    }
  }

  const role: UserRole = isDefaultSuperAdmin
    ? 'super-admin'
    : existing?.role === 'admin' || existing?.role === 'super-admin'
      ? existing.role
      : 'user';

  const status: UserStatus = isDefaultSuperAdmin
    ? 'active'
    : existing?.status === 'blocked'
      ? 'blocked'
      : 'active';

  const account: UserAccount = {
    uid: user.uid,
    email: user.email ?? '',
    displayName: user.displayName || user.email?.split('@')[0] || 'User',
    photoURL: user.photoURL ?? undefined,
    role,
    status,
    createdAt: existing?.createdAt ?? now,
    lastLoginAt: now,
  };

  upsertLocalUser(account);

  if (isFirebaseConfigured && db) {
    try {
      await withTimeout(setDoc(doc(db, 'users', user.uid), account, { merge: true }), 3500);
    } catch {
      // Keep local profile intact if remote write times out or is denied.
    }
  }

  return account;
}

export async function fetchAllUsers(): Promise<{
  users: UserAccount[];
  source: 'firestore' | 'local';
}> {
  const localUsers = loadLocalUsers();
  if (isFirebaseConfigured && db) {
    try {
      const snap = await withTimeout(getDocs(collection(db, 'users')), 4000);
      const remoteUsers = snap.docs.map((d) => d.data() as UserAccount);
      const mergedMap = new Map<string, UserAccount>();
      [...localUsers, ...remoteUsers].forEach((u) => {
        mergedMap.set(u.uid, {
          ...u,
          role: isDefaultAdminEmail(u.email) ? 'super-admin' : u.role,
          status: isDefaultAdminEmail(u.email) ? 'active' : u.status,
        });
      });
      const merged = Array.from(mergedMap.values()).sort((a, b) =>
        b.lastLoginAt.localeCompare(a.lastLoginAt)
      );
      saveLocalUsers(merged);
      return { users: merged, source: 'firestore' };
    } catch {
      return { users: localUsers, source: 'local' };
    }
  }
  return { users: localUsers, source: 'local' };
}

export async function updateUserRole(
  target: UserAccount,
  role: 'admin' | 'user'
): Promise<UserAccount> {
  if (isDefaultAdminEmail(target.email)) {
    throw new Error('Default Super Admin accounts cannot be demoted.');
  }
  const updated: UserAccount = { ...target, role };
  upsertLocalUser(updated);
  if (isFirebaseConfigured && db) {
    try {
      await withTimeout(updateDoc(doc(db, 'users', target.uid), { role }), 3500);
    } catch {
      // Updated locally; remote sync will follow when Firestore rules allow.
    }
  }
  return updated;
}

export async function updateUserStatus(
  target: UserAccount,
  status: UserStatus
): Promise<UserAccount> {
  if (isDefaultAdminEmail(target.email)) {
    throw new Error('Default Super Admin accounts cannot be blocked.');
  }
  const updated: UserAccount = { ...target, status };
  upsertLocalUser(updated);
  if (isFirebaseConfigured && db) {
    try {
      await withTimeout(updateDoc(doc(db, 'users', target.uid), { status }), 3500);
    } catch {
      // Updated locally; remote sync will follow when Firestore rules allow.
    }
  }
  return updated;
}

/**
 * Fetches all invitations across Firestore and localStorage for the Admin Panel.
 */
export async function fetchAllInvitesAdmin(): Promise<{
  invites: InviteConfig[];
  source: 'firestore' | 'local';
}> {
  const localInvites = loadLocalInvites();
  if (isFirebaseConfigured && db) {
    try {
      const snap = await withTimeout(getDocs(collection(db, 'invitations')), 4000);
      const remoteInvites = snap.docs.map((d) => normalizeInviteConfig(d.data()));
      const bySlug = new Map<string, InviteConfig>();
      localInvites.forEach((i) => bySlug.set(i.slug, i));
      remoteInvites.forEach((i) => bySlug.set(i.slug, i));
      return {
        invites: Array.from(bySlug.values()).sort((a, b) =>
          b.updatedAt.localeCompare(a.updatedAt)
        ),
        source: 'firestore',
      };
    } catch {
      return { invites: localInvites, source: 'local' };
    }
  }
  return { invites: localInvites, source: 'local' };
}

export function loadLocalAppSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_APP_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      ...DEFAULT_APP_SETTINGS,
      ...parsed,
      supportEmail: parsed.supportEmail?.trim() || SUPPORT_EMAIL,
      supportWhatsApp: parsed.supportWhatsApp?.trim() || SUPPORT_WHATSAPP_NUMBER,
    };
  } catch {
    return DEFAULT_APP_SETTINGS;
  }
}

export async function fetchAppSettings(): Promise<AppSettings> {
  const local = loadLocalAppSettings();
  if (isFirebaseConfigured && db) {
    try {
      const snap = await withTimeout(getDoc(doc(db, 'appConfig', 'settings')), 3500);
      if (snap.exists()) {
        const remote = snap.data() as Partial<AppSettings>;
        const merged: AppSettings = {
          ...DEFAULT_APP_SETTINGS,
          ...remote,
          supportEmail: remote.supportEmail?.trim() || SUPPORT_EMAIL,
          supportWhatsApp: remote.supportWhatsApp?.trim() || SUPPORT_WHATSAPP_NUMBER,
        };
        localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(merged));
        return merged;
      }
    } catch {
      // Fall back cleanly to local settings.
    }
  }
  return local;
}

export async function saveAppSettings(
  next: Omit<AppSettings, 'updatedAt'>,
  updatedBy?: string
): Promise<{ settings: AppSettings; remoteSaved: boolean }> {
  const record: AppSettings = {
    ...next,
    updatedAt: new Date().toISOString(),
    updatedBy,
  };
  localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(record));
  if (isFirebaseConfigured && db) {
    try {
      await withTimeout(setDoc(doc(db, 'appConfig', 'settings'), record, { merge: true }), 3500);
      return { settings: record, remoteSaved: true };
    } catch {
      return { settings: record, remoteSaved: false };
    }
  }
  return { settings: record, remoteSaved: false };
}
