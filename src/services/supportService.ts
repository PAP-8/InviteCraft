import { collection, deleteDoc, doc, getDocs, setDoc, updateDoc } from 'firebase/firestore';
import type { SupportQuery, SupportStatus } from '../types/admin';
import { generateId } from '../utils/slug';
import { db, isFirebaseConfigured } from './firebase';

export const SUPPORT_EMAIL = 'pap280409@gmail.com';
export const SUPPORT_WHATSAPP_NUMBER = '8625823199';
export const DEFAULT_WHATSAPP_GREETING =
  'Hi InviteCraft Support! I have a question regarding my invitation.';

/**
 * Converts a stored phone number into a valid `https://wa.me/...` URL.
 * Automatically prepends India's country code (`91`) when a bare 10-digit
 * number is entered so admins can type either `8625823199` or `+91 8625823199`.
 */
export function buildSupportWhatsAppLink(
  rawNumber: string,
  message = DEFAULT_WHATSAPP_GREETING
): string {
  const digits = rawNumber.replace(/\D/g, '');
  const normalized = digits.length === 10 ? `91${digits}` : digits || `91${SUPPORT_WHATSAPP_NUMBER}`;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

/**
 * Formats a WhatsApp number for clean display (`+91 8625823199` for 10-digit numbers).
 */
export function formatSupportWhatsApp(rawNumber: string): string {
  const trimmed = rawNumber.trim();
  if (!trimmed) return `+91 ${SUPPORT_WHATSAPP_NUMBER}`;
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length === 10) return `+91 ${digits}`;
  return trimmed.startsWith('+') ? trimmed : `+${digits || SUPPORT_WHATSAPP_NUMBER}`;
}

export const SUPPORT_WHATSAPP_LINK = buildSupportWhatsAppLink(SUPPORT_WHATSAPP_NUMBER);

const QUERIES_STORAGE_KEY = 'invitecraft:supportQueries:v1';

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

function loadLocalQueries(): SupportQuery[] {
  try {
    const raw = localStorage.getItem(QUERIES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SupportQuery[]) : [];
  } catch {
    return [];
  }
}

function saveLocalQueries(list: SupportQuery[]): void {
  try {
    localStorage.setItem(QUERIES_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Ignore localStorage quota issues.
  }
}

/**
 * Submits a user help query into Firestore `supportQueries/{id}` (with local
 * backup) so admins immediately see it inside the Admin Panel Queries tab.
 */
export async function submitSupportQuery(
  payload: Omit<SupportQuery, 'id' | 'status' | 'createdAt'>
): Promise<{ record: SupportQuery; mode: 'firestore' | 'local' }> {
  const record: SupportQuery = {
    ...payload,
    id: generateId('qry'),
    status: 'open',
    createdAt: new Date().toISOString(),
  };

  saveLocalQueries([record, ...loadLocalQueries()]);

  if (!isFirebaseConfigured || !db) {
    return { record, mode: 'local' };
  }

  try {
    await withTimeout(setDoc(doc(db, 'supportQueries', record.id), record), 4000);
    return { record, mode: 'firestore' };
  } catch {
    return { record, mode: 'local' };
  }
}

export async function fetchSupportQueries(): Promise<{
  queries: SupportQuery[];
  source: 'firestore' | 'local';
}> {
  const local = loadLocalQueries();
  if (!isFirebaseConfigured || !db) {
    return { queries: local, source: 'local' };
  }
  try {
    const snap = await withTimeout(getDocs(collection(db, 'supportQueries')), 4000);
    const remote = snap.docs.map((d) => ({ ...(d.data() as SupportQuery), id: d.id }));
    const merged = new Map<string, SupportQuery>();
    local.forEach((q) => merged.set(q.id, q));
    remote.forEach((q) => merged.set(q.id, q));
    const list = Array.from(merged.values()).sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );
    saveLocalQueries(list);
    return { queries: list, source: 'firestore' };
  } catch {
    return { queries: local, source: 'local' };
  }
}

export async function updateSupportQueryStatus(
  id: string,
  status: SupportStatus
): Promise<void> {
  const next = loadLocalQueries().map((q) => (q.id === id ? { ...q, status } : q));
  saveLocalQueries(next);
  if (isFirebaseConfigured && db) {
    try {
      await withTimeout(updateDoc(doc(db, 'supportQueries', id), { status }), 3500);
    } catch {
      // Updated locally.
    }
  }
}

export async function deleteSupportQuery(id: string): Promise<void> {
  saveLocalQueries(loadLocalQueries().filter((q) => q.id !== id));
  if (isFirebaseConfigured && db) {
    try {
      await withTimeout(deleteDoc(doc(db, 'supportQueries', id)), 3500);
    } catch {
      // Removed locally.
    }
  }
}
