import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  setDoc,
  where,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { SAMPLE_INVITES, SAMPLE_RSVPS } from '../data/samples';
import type { InviteConfig, RsvpRecord } from '../types/invite';
import { generateId } from '../utils/slug';
import { normalizeInviteConfig } from '../utils/validation';
import { db, isFirebaseConfigured, storage } from './firebase';

const INVITES_STORAGE_KEY = 'invitecraft:invites:v1';
const RSVPS_STORAGE_KEY = 'invitecraft:rsvps:v1';
const SEEDED_KEY = 'invitecraft:seeded:v1';

/**
 * Reads all saved invitations from localStorage, seeding 3 ready-to-test sample
 * invitations on first launch so the builder studio works immediately.
 */
export function loadLocalInvites(): InviteConfig[] {
  try {
    const raw = localStorage.getItem(INVITES_STORAGE_KEY);
    if (!raw) {
      if (!localStorage.getItem(SEEDED_KEY)) {
        saveLocalInvites(SAMPLE_INVITES);
        saveAllLocalRsvps(SAMPLE_RSVPS);
        localStorage.setItem(SEEDED_KEY, 'true');
        return [...SAMPLE_INVITES];
      }
      return [];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((item) => normalizeInviteConfig(item));
  } catch {
    return [...SAMPLE_INVITES];
  }
}

export function saveLocalInvites(invites: InviteConfig[]): void {
  try {
    localStorage.setItem(INVITES_STORAGE_KEY, JSON.stringify(invites));
  } catch (error) {
    throw new Error(
      error instanceof Error && error.name === 'QuotaExceededError'
        ? 'Browser storage is full. Remove a few large photos or export your JSON backup.'
        : 'Could not save invitation draft to local storage.'
    );
  }
}

export function upsertLocalInvite(invite: InviteConfig): InviteConfig[] {
  const existing = loadLocalInvites();
  const nextInvite: InviteConfig = { ...invite, updatedAt: new Date().toISOString() };
  const idx = existing.findIndex((item) => item.slug === nextInvite.slug || item.id === nextInvite.id);
  const next =
    idx >= 0
      ? existing.map((item, i) => (i === idx ? nextInvite : item))
      : [nextInvite, ...existing];
  saveLocalInvites(next);
  return next;
}

export function deleteLocalInvite(slug: string): InviteConfig[] {
  const next = loadLocalInvites().filter((item) => item.slug !== slug);
  saveLocalInvites(next);
  return next;
}

export function resetSampleInvites(): InviteConfig[] {
  saveLocalInvites(SAMPLE_INVITES);
  saveAllLocalRsvps(SAMPLE_RSVPS);
  localStorage.setItem(SEEDED_KEY, 'true');
  return [...SAMPLE_INVITES];
}

function loadAllLocalRsvps(): Record<string, RsvpRecord[]> {
  try {
    const raw = localStorage.getItem(RSVPS_STORAGE_KEY);
    if (!raw) return { ...SAMPLE_RSVPS };
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, RsvpRecord[]>) : {};
  } catch {
    return {};
  }
}

function saveAllLocalRsvps(all: Record<string, RsvpRecord[]>): void {
  try {
    localStorage.setItem(RSVPS_STORAGE_KEY, JSON.stringify(all));
  } catch {
    // Ignore storage failures silently for RSVP cache.
  }
}

/**
 * Uploads a compressed image blob to Firebase Storage when configured,
 * returning the public download URL. Falls back seamlessly to the compressed
 * base64 Data URL so offline/draft mode always succeeds.
 */
export async function uploadInviteImage(
  slug: string,
  blob: Blob,
  fallbackDataUrl: string,
  label = 'image'
): Promise<{ url: string; storageMode: 'firebase-storage' | 'data-url' }> {
  if (!isFirebaseConfigured || !storage) {
    return { url: fallbackDataUrl, storageMode: 'data-url' };
  }
  try {
    const ext = blob.type.includes('webp') ? 'webp' : 'jpg';
    const fileRef = ref(storage, `invitations/${slug}/${label}-${Date.now()}.${ext}`);
    await uploadBytes(fileRef, blob, { contentType: blob.type || 'image/jpeg' });
    const url = await getDownloadURL(fileRef);
    return { url, storageMode: 'firebase-storage' };
  } catch {
    // Fall back to Data URL when Storage rules/billing aren't enabled yet.
    return { url: fallbackDataUrl, storageMode: 'data-url' };
  }
}

/**
 * Publishes an invitation to Cloud Firestore keyed by its unique URL slug.
 * Always persists a local copy as well so studio edits remain instant and offline-safe.
 */
export async function publishInvite(
  invite: InviteConfig
): Promise<{ invite: InviteConfig; mode: 'firestore' | 'local' }> {
  const published: InviteConfig = {
    ...invite,
    status: 'published',
    updatedAt: new Date().toISOString(),
  };

  if (!isFirebaseConfigured || !db) {
    upsertLocalInvite(published);
    return { invite: published, mode: 'local' };
  }

  // Firestore documents have a 1 MiB ceiling; guard early with a friendly message.
  const payloadSize = new Blob([JSON.stringify(published)]).size;
  if (payloadSize > 950_000) {
    throw new Error(
      'Invitation payload is too large for a single Firestore document (~1 MB limit). Try removing a gallery photo or enabling Firebase Storage.'
    );
  }

  // Prevent overwriting another user's existing invitation with the same URL slug.
  try {
    const existingSnap = await withTimeout(getDoc(doc(db, 'invitations', published.slug)), 3500);
    if (existingSnap.exists()) {
      const existingData = existingSnap.data() as Partial<InviteConfig>;
      if (
        existingData.ownerUid &&
        published.ownerUid &&
        existingData.ownerUid !== published.ownerUid
      ) {
        throw new Error(
          `The URL "/i/${published.slug}" is already used by another invitation. Please choose a different Custom URL Slug in the URL tab.`
        );
      }
    }
  } catch (err) {
    if (err instanceof Error && err.message.includes('already used by another invitation')) {
      throw err;
    }
    // If the check itself timed out or was blocked, proceed carefully to let Firestore rules arbitrate.
  }

  await setDoc(doc(db, 'invitations', published.slug), published, { merge: false });
  upsertLocalInvite(published);
  return { invite: published, mode: 'firestore' };
}

export type SlugAvailabilityStatus =
  | 'available'
  | 'current'
  | 'taken'
  | 'invalid'
  | 'unknown';

/**
 * Real-time availability check for custom `/i/:slug` URLs against both
 * localStorage and Cloud Firestore. A `permission-denied` error from Firestore
 * rules indicates another user's private draft already occupies that slug.
 */
export async function checkSlugAvailability(
  rawSlug: string,
  currentInviteId: string,
  ownerUid?: string
): Promise<{ status: SlugAvailabilityStatus; source: 'firestore' | 'local' }> {
  const cleaned = rawSlug.trim().toLowerCase();
  if (!cleaned || cleaned.length < 3 || !/^[a-z0-9][a-z0-9-]*[a-z0-9]$/.test(cleaned)) {
    return { status: 'invalid', source: 'local' };
  }

  const localConflict = loadLocalInvites().find(
    (item) => item.slug === cleaned && item.id !== currentInviteId
  );
  if (localConflict) {
    return { status: 'taken', source: 'local' };
  }

  if (!isFirebaseConfigured || !db) {
    const isOwnLocal = loadLocalInvites().some(
      (item) => item.slug === cleaned && item.id === currentInviteId
    );
    return { status: isOwnLocal ? 'current' : 'available', source: 'local' };
  }

  try {
    const snap = await withTimeout(getDoc(doc(db, 'invitations', cleaned)), 3500);
    if (!snap.exists()) {
      return { status: 'available', source: 'firestore' };
    }
    const existing = snap.data() as Partial<InviteConfig>;
    if (
      existing.id === currentInviteId ||
      (ownerUid && existing.ownerUid === ownerUid && existing.id === currentInviteId)
    ) {
      return { status: 'current', source: 'firestore' };
    }
    return { status: 'taken', source: 'firestore' };
  } catch (err) {
    const code = (err as { code?: string })?.code ?? '';
    if (code === 'permission-denied') {
      // Rules hide private drafts belonging to other users — treat as taken so we never collide.
      return { status: 'taken', source: 'firestore' };
    }
    return { status: 'unknown', source: 'local' };
  }
}

/**
 * Fetches invitations owned by a specific signed-in user (merging Cloud
 * Firestore + localStorage drafts) and strictly excludes pre-seeded demo
 * sample invitations so new accounts start with a clean personal list.
 */
export async function fetchInvitesByOwner(
  uid: string,
  email?: string | null
): Promise<InviteConfig[]> {
  const emailLower = (email ?? '').trim().toLowerCase();
  const isOwned = (item: InviteConfig) => {
    if (item.id.startsWith('sample-')) return false;
    if (item.ownerUid && item.ownerUid === uid) return true;
    if (emailLower && item.ownerEmail && item.ownerEmail.trim().toLowerCase() === emailLower) {
      return true;
    }
    return false;
  };

  const localOwned = loadLocalInvites().filter(isOwned);
  const bySlug = new Map<string, InviteConfig>();
  localOwned.forEach((item) => bySlug.set(item.slug, item));

  if (isFirebaseConfigured && db) {
    try {
      const q = query(collection(db, 'invitations'), where('ownerUid', '==', uid));
      const snap = await withTimeout(getDocs(q), 4000);
      snap.docs.forEach((d) => {
        const normalized = normalizeInviteConfig(d.data());
        bySlug.set(normalized.slug, normalized);
      });
    } catch {
      // Fall back to local owned drafts when offline or rules/index aren't ready.
    }
  }

  return Array.from(bySlug.values()).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

/**
 * Fetches an invitation by slug, checking localStorage first for instant studio
 * drafts and falling back to Cloud Firestore for shared guest links.
 */
export async function fetchInviteBySlug(
  slug: string,
  preferRemote = false
): Promise<{ invite: InviteConfig; source: 'firestore' | 'local' } | null> {
  const localMatch = loadLocalInvites().find((item) => item.slug === slug);

  if (isFirebaseConfigured && db && (preferRemote || !localMatch)) {
    try {
      const snap = await getDoc(doc(db, 'invitations', slug));
      if (snap.exists()) {
        return { invite: normalizeInviteConfig(snap.data()), source: 'firestore' };
      }
    } catch {
      // Fall back to local match when offline or Firestore rules block read.
    }
  }

  if (localMatch) {
    return { invite: localMatch, source: 'local' };
  }
  return null;
}

/**
 * Races a Firestore network call against a timeout so slow/offline connections
 * never leave buttons stuck in a loading state forever.
 */
function withTimeout<T>(promise: Promise<T>, ms = 3500): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error('Firestore request timed out.')), ms);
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

export async function deletePublishedInvite(
  slug: string,
  status?: 'draft' | 'published'
): Promise<{ remoteDeleted: boolean }> {
  deleteLocalInvite(slug);
  // Clean up cached local RSVPs tied to the deleted invitation slug.
  const allRsvps = loadAllLocalRsvps();
  if (slug in allRsvps) {
    delete allRsvps[slug];
    saveAllLocalRsvps(allRsvps);
  }
  // Drafts only live in localStorage unless explicitly published, so skip remote delete.
  if (status === 'draft') {
    return { remoteDeleted: false };
  }
  if (isFirebaseConfigured && db) {
    try {
      await withTimeout(deleteDoc(doc(db, 'invitations', slug)), 3500);
      return { remoteDeleted: true };
    } catch {
      return { remoteDeleted: false };
    }
  }
  return { remoteDeleted: false };
}

/**
 * Saves a guest RSVP under `invitations/{slug}/rsvps` in Firestore when
 * configured, while also keeping a local backup for offline testing.
 */
export async function submitRsvp(
  slug: string,
  payload: Omit<RsvpRecord, 'id' | 'inviteSlug' | 'createdAt'>
): Promise<{ record: RsvpRecord; mode: 'firestore' | 'local' }> {
  const record: RsvpRecord = {
    ...payload,
    id: generateId('rsvp'),
    inviteSlug: slug,
    createdAt: new Date().toISOString(),
  };

  const all = loadAllLocalRsvps();
  all[slug] = [record, ...(all[slug] ?? [])];
  saveAllLocalRsvps(all);

  if (!isFirebaseConfigured || !db) {
    return { record, mode: 'local' };
  }

  try {
    await setDoc(doc(db, 'invitations', slug, 'rsvps', record.id), record);
    return { record, mode: 'firestore' };
  } catch {
    return { record, mode: 'local' };
  }
}

export async function fetchRsvpsForInvite(
  slug: string
): Promise<{ records: RsvpRecord[]; source: 'firestore' | 'local' }> {
  if (isFirebaseConfigured && db) {
    try {
      const q = query(collection(db, 'invitations', slug, 'rsvps'), orderBy('createdAt', 'desc'));
      const snap = await getDocs(q);
      const records = snap.docs.map((d) => ({ ...(d.data() as RsvpRecord), id: d.id }));
      return { records, source: 'firestore' };
    } catch {
      // Fall back to local cache if unauthenticated or offline.
    }
  }
  const all = loadAllLocalRsvps();
  const records = [...(all[slug] ?? [])].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return { records, source: 'local' };
}

export async function deleteRsvpRecord(slug: string, rsvpId: string): Promise<void> {
  const all = loadAllLocalRsvps();
  all[slug] = (all[slug] ?? []).filter((r) => r.id !== rsvpId);
  saveAllLocalRsvps(all);

  if (isFirebaseConfigured && db) {
    try {
      await deleteDoc(doc(db, 'invitations', slug, 'rsvps', rsvpId));
    } catch {
      // Ignore if unauthenticated or offline.
    }
  }
}
