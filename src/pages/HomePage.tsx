import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CopyPlus,
  ExternalLink,
  HelpCircle,
  Lock,
  Plus,
  RotateCcw,
  Shield,
  Sparkles,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import { BrandWatermark } from '../components/BrandWatermark';
import { GoogleIcon, HostAuthModal } from '../components/HostAuthModal';
import { LayoutWireframe } from '../components/LayoutWireframe';
import {
  BACKGROUND_PATTERNS,
  EVENT_TYPE_LABELS,
  FONT_PAIRINGS,
  LAYOUT_OPTIONS,
  THEME_FILTER_OPTIONS,
  THEME_LIST,
  THEME_PRESETS,
} from '../data/themes';
import { fetchAppSettings } from '../services/adminService';
import { useAuth } from '../services/AuthContext';
import {
  SUPPORT_EMAIL,
  SUPPORT_WHATSAPP_NUMBER,
  buildSupportWhatsAppLink,
} from '../services/supportService';
import type { AppSettings } from '../types/admin';
import {
  deletePublishedInvite,
  fetchInvitesByOwner,
  loadLocalInvites,
  resetSampleInvites,
  upsertLocalInvite,
} from '../services/inviteService';
import type { EventType, InviteConfig, LayoutId, ThemeId } from '../types/invite';
import { formatEventDate } from '../utils/calendar';
import { ensureUniqueSlug, generateId, generateUniqueSlug } from '../utils/slug';
import { createBlankInvite, normalizeInviteConfig } from '../utils/validation';

const INTERACTIVE_LAYOUT_IDS: LayoutId[] = [
  'envelope-seal',
  'curtain-reveal',
  'gift-box-ribbon',
  'passport-stamp',
  'vinyl-record',
];

/**
 * InviteCraft Home Hub (`/`).
 * Lets hosts start a new invitation from any of the 14 animated page layouts or
 * 10 color/style presets, import a JSON backup, manage saved/sample invites, or
 * jump straight into the Builder Studio, Guest View, or RSVP Dashboard.
 */
export function HomePage() {
  const navigate = useNavigate();
  const { user, isAdmin, isConfigured } = useAuth();
  const importRef = useRef<HTMLInputElement | null>(null);
  const [appSettings, setAppSettings] = useState<AppSettings | null>(null);

  const [invites, setInvites] = useState<InviteConfig[]>(() =>
    loadLocalInvites().filter((item) => item.id.startsWith('sample-'))
  );
  const [invitesLoading, setInvitesLoading] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<InviteConfig | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [designFilter, setDesignFilter] = useState<'all' | EventType>('all');
  const [designView, setDesignView] = useState<'layouts' | 'palettes'>('layouts');
  const [layoutFilter, setLayoutFilter] = useState<'all' | 'interactive' | 'editorial'>('all');
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    document.title = 'InviteCraft — Digital Invitation Studio';
    fetchAppSettings().then(setAppSettings).catch(() => {});
  }, []);

  // Load strictly the signed-in user's own invitations (excluding demo samples),
  // or show the 3 demo samples only when signed out so visitors can preview.
  useEffect(() => {
    let active = true;
    if (!user) {
      setInvites(loadLocalInvites().filter((item) => item.id.startsWith('sample-')));
      setInvitesLoading(false);
      return;
    }
    setInvitesLoading(true);
    fetchInvitesByOwner(user.uid, user.email)
      .then((owned) => {
        if (active) setInvites(owned);
      })
      .finally(() => {
        if (active) setInvitesLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user]);

  // Allow Escape to cancel the delete confirmation modal.
  useEffect(() => {
    if (!deleteTarget) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !deleting) setDeleteTarget(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [deleteTarget, deleting]);

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2800);
  };

  /**
   * Ensures a user is signed in with Google before creating, editing,
   * importing, duplicating, or deleting invitations.
   */
  const requireGoogleAuth = (action: () => void) => {
    if (!user) {
      setPendingAction(() => action);
      setAuthOpen(true);
      notify('Please sign in with Google to continue.');
      return;
    }
    action();
  };

  const handleCreateFromTheme = (themeId: ThemeId, eventType: EventType) => {
    requireGoogleAuth(() => {
      const fresh = createBlankInvite(themeId, eventType);
      const existingSlugs = invites.map((i) => i.slug);
      fresh.slug = generateUniqueSlug(`${eventType}-invitation`, existingSlugs);
      if (user) {
        fresh.ownerUid = user.uid;
        fresh.ownerEmail = user.email ?? undefined;
      }
      const next = upsertLocalInvite(fresh);
      setInvites(next);
      navigate(`/edit/${fresh.slug}`);
    });
  };

  const handleCreateFromLayout = (layoutId: LayoutId) => {
    requireGoogleAuth(() => {
      const fresh = createBlankInvite('royal-wedding', 'wedding');
      fresh.style.layoutId = layoutId;
      const existingSlugs = invites.map((i) => i.slug);
      fresh.slug = generateUniqueSlug(`${layoutId}-invite`, existingSlugs);
      if (user) {
        fresh.ownerUid = user.uid;
        fresh.ownerEmail = user.email ?? undefined;
      }
      const next = upsertLocalInvite(fresh);
      setInvites(next);
      navigate(`/edit/${fresh.slug}`);
    });
  };

  const handleDuplicate = (invite: InviteConfig) => {
    requireGoogleAuth(() => {
      const existingSlugs = invites.map((i) => i.slug);
      const nextSlug = generateUniqueSlug(`${invite.slug.slice(0, 40)}-copy`, existingSlugs);
      const copy: InviteConfig = {
        ...invite,
        id: generateId('inv'),
        slug: nextSlug,
        ownerUid: user?.uid,
        ownerEmail: user?.email ?? undefined,
        status: 'draft',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        content: { ...invite.content, honorees: `${invite.content.honorees} (Copy)` },
      };
      const next = upsertLocalInvite(copy);
      setInvites(
        user
          ? next.filter(
              (item) =>
                !item.id.startsWith('sample-') &&
                (item.ownerUid === user.uid ||
                  (user.email && item.ownerEmail?.toLowerCase() === user.email.toLowerCase()))
            )
          : next.filter((item) => item.id.startsWith('sample-'))
      );
      notify(`Duplicated as /i/${copy.slug}`);
    });
  };

  const requestDelete = (invite: InviteConfig) => {
    requireGoogleAuth(() => setDeleteTarget(invite));
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setDeleting(true);
    try {
      // Optimistically remove from the UI immediately so local deletion feels instant
      // and never appears stuck waiting on a slow or unreachable Firestore server.
      const resPromise = deletePublishedInvite(target.slug, target.status);
      setInvites((prev) => prev.filter((item) => item.slug !== target.slug));
      setDeleteTarget(null);
      const res = await resPromise;
      notify(
        res.remoteDeleted
          ? `"${target.content.honorees}" deleted from cloud and device.`
          : `"${target.content.honorees}" deleted.`
      );
    } catch {
      notify(`"${target.content.honorees}" removed from device.`);
    } finally {
      setDeleting(false);
    }
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = normalizeInviteConfig(JSON.parse(text));
      const existingSlugs = invites.map((i) => i.slug);
      parsed.slug = ensureUniqueSlug(parsed.slug, existingSlugs);
      if (user) {
        parsed.ownerUid = user.uid;
        parsed.ownerEmail = user.email ?? undefined;
      }
      setInvites(upsertLocalInvite(parsed));
      notify(`Imported "${parsed.content.honorees}".`);
      navigate(`/edit/${parsed.slug}`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Invalid JSON config file.');
    } finally {
      if (importRef.current) importRef.current.value = '';
    }
  };

  const handleResetSamples = () => {
    setInvites(resetSampleInvites());
    notify('Restored 3 sample invitations.');
  };

  return (
    <div className="min-h-[100dvh] w-full overflow-x-hidden bg-slate-50 text-slate-900">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8 py-3">
          <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0">
            <Link to="/" className="flex items-center gap-2.5 min-w-0">
              <img
                src="/logo-mark.png"
                alt="InviteCraft logo"
                className="h-10 w-10 shrink-0 object-contain drop-shadow-sm"
              />
              <div className="min-w-0">
                <span className="block text-base font-bold tracking-tight text-slate-900">
                  InviteCraft
                </span>
                <span className="block text-[10px] sm:text-[11px] text-slate-500 md:hidden truncate">
                  &lt;/&gt; by Pushkar Patil
                </span>
                <span className="hidden md:block text-[11px] text-slate-500">
                  Digital Invitation Studio
                </span>
              </div>
            </Link>
            <span className="hidden md:block h-6 w-px bg-slate-200 shrink-0" aria-hidden="true" />
            <BrandWatermark className="hidden md:inline-flex shrink-0" />
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/help"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
              title="Help & Support"
            >
              <HelpCircle className="h-4 w-4" />
              <span className="hidden md:inline">Help</span>
            </Link>
            {isAdmin && (
              <Link
                to="/admin"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-3.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 transition"
                title="Open Admin Panel"
              >
                <Shield className="h-4 w-4" />
                <span className="hidden sm:inline">Admin</span>
              </Link>
            )}
            <button
              type="button"
              onClick={() => {
                setPendingAction(null);
                setAuthOpen(true);
              }}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
            >
              {user ? (
                <>
                  {user.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt={user.displayName || 'Google user'}
                      className="h-5 w-5 rounded-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <GoogleIcon className="h-4 w-4" />
                  )}
                  <span className="hidden sm:inline max-w-[140px] truncate">
                    {user.displayName?.split(' ')[0] || user.email}
                  </span>
                </>
              ) : (
                <>
                  <GoogleIcon className="h-4 w-4" />
                  <span className="hidden sm:inline">Sign in with Google</span>
                  <span className="sm:hidden">Sign in</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => handleCreateFromTheme('royal-wedding', 'wedding')}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-slate-900 px-4 text-xs sm:text-sm font-semibold text-white shadow-sm hover:bg-slate-800"
            >
              <Plus className="h-4 w-4" /> New Invite
            </button>
          </div>
        </div>
      </header>

      {/* Optional site-wide announcement banner configured in Admin Panel */}
      {appSettings?.announcementEnabled && appSettings.announcementMessage && (
        <div className="bg-slate-900 px-4 py-2 text-center text-xs font-medium text-amber-200">
          {appSettings.announcementMessage}
        </div>
      )}

      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-14">
        {/* Hero */}
        <section className="relative overflow-hidden rounded-[2rem] bg-slate-900 px-6 py-12 sm:px-10 sm:py-16 lg:px-14 text-white shadow-xl animate-fade-up">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-amber-400/20 blur-3xl animate-ambient-drift"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-rose-500/20 blur-3xl animate-ambient-drift anim-delay-400"
          />
          <div className="relative max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1 text-xs font-semibold text-amber-200 border border-white/15">
              <Sparkles className="h-3.5 w-3.5" /> Zero-code digital invitations
            </span>
            <h1 className="mt-5 text-[clamp(2rem,5.5vw,3.75rem)] font-bold leading-[1.08] tracking-tight font-playfair">
              Craft unforgettable invites for every celebration.
            </h1>
            <p className="mt-4 text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl">
              Design weddings, engagements, birthdays, and anniversaries from one studio. Preview
              Mobile, Tablet, and Desktop live, collect RSVPs, export `.ics` calendars, and share via
              WhatsApp in seconds.
            </p>
            <div className="mt-7 flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={() => handleCreateFromTheme('royal-wedding', 'wedding')}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-amber-400 px-6 text-sm font-bold text-slate-950 hover:bg-amber-300 transition"
              >
                Open Builder Studio <ArrowRight className="h-4 w-4" />
              </button>
              <input
                ref={importRef}
                type="file"
                accept="application/json"
                onChange={handleImport}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => requireGoogleAuth(() => importRef.current?.click())}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full border border-white/25 bg-white/5 px-6 text-sm font-semibold text-white hover:bg-white/15 transition"
              >
                <Upload className="h-4 w-4" /> Import JSON Config
              </button>
            </div>
          </div>
        </section>

        {/* Saved Invitations (strictly user's own when signed in; demo samples when signed out) */}
        <section className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                {user ? 'Your Invitations' : 'Sample Invitations (Preview)'}
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                {user
                  ? isConfigured
                    ? `Signed in as ${user.email}. Only invitations you create appear here.`
                    : 'Running offline in localStorage Draft Mode.'
                  : 'Preview our demo invitations below, or sign in with Google to create your own.'}
              </p>
            </div>
            {!user && invites.length === 0 && (
              <button
                type="button"
                onClick={handleResetSamples}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                <RotateCcw className="h-4 w-4" /> Restore Samples
              </button>
            )}
          </div>

          {invitesLoading ? (
            <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
              Loading your invitations...
            </div>
          ) : invites.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center space-y-3">
              <p className="text-sm font-semibold text-slate-800">
                {user ? "You haven't created any invitations yet." : 'No sample invitations available.'}
              </p>
              <p className="text-xs text-slate-500">
                {user
                  ? 'Pick a design below or click New Invite to create your first celebration.'
                  : 'Restore the demo previews or sign in with Google to start designing.'}
              </p>
              {user && (
                <button
                  type="button"
                  onClick={() => handleCreateFromTheme('royal-wedding', 'wedding')}
                  className="mt-1 inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-slate-900 px-5 text-xs font-semibold text-white hover:bg-slate-800 transition"
                >
                  <Plus className="h-4 w-4" /> Create Your First Invitation
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {invites.map((item, idx) => {
                const preset = THEME_PRESETS[item.themeId] ?? THEME_PRESETS['royal-wedding'];
                const cover = item.media.coverPhoto;
                return (
                  <article
                    key={item.id}
                    style={{ animationDelay: `${Math.min(idx * 80, 360)}ms` }}
                    className="card-lift animate-fade-up flex flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm"
                  >
                    {cover ? (
                      <div
                        className="group relative aspect-[16/9] w-full overflow-hidden"
                        style={{ backgroundColor: item.style.backgroundColor }}
                      >
                        <img
                          src={cover.url}
                          alt={item.content.honorees}
                          className="h-full w-full object-cover object-center transition duration-500 group-hover:scale-105"
                        />
                        <div className="absolute top-3 left-3 flex items-center gap-1.5">
                          <span className="rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-slate-800 backdrop-blur-sm">
                            {EVENT_TYPE_LABELS[item.eventType]}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ${
                              item.status === 'published'
                                ? 'bg-emerald-600/90 text-white'
                                : 'bg-amber-400/95 text-slate-900'
                            }`}
                          >
                            {item.status}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div
                          className="h-1.5 w-full"
                          style={{
                            background: `linear-gradient(90deg, ${item.style.primaryColor}, ${item.style.accentColor})`,
                          }}
                        />
                        <div className="flex items-center gap-1.5 px-5 pt-4">
                          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700">
                            {EVENT_TYPE_LABELS[item.eventType]}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ${
                              item.status === 'published'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {item.status}
                          </span>
                        </div>
                      </>
                    )}

                    <div className="flex flex-1 flex-col p-5 space-y-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                            {preset.name}
                          </span>
                          <span className="text-slate-300">•</span>
                          <span className="text-[11px] font-medium text-slate-600">
                            {LAYOUT_OPTIONS.find(
                              (l) =>
                                l.id ===
                                (item.style.layoutId ?? preset.style.layoutId ?? 'classic-centered')
                            )?.name ?? 'Classic Framed'}
                          </span>
                        </div>
                        <h3 className="mt-1 text-lg font-bold text-slate-900 break-words">
                          {item.content.honorees}
                        </h3>
                        <p className="mt-1 text-xs text-slate-600">
                          {formatEventDate(item.content.date)}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] font-mono text-slate-400">
                          /i/{item.slug}
                        </p>
                      </div>

                      <div className="mt-auto pt-3 border-t border-slate-100 grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => requireGoogleAuth(() => navigate(`/edit/${item.slug}`))}
                          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3 text-xs font-semibold text-white hover:bg-slate-800 transition"
                        >
                          {!user && <Lock className="h-3.5 w-3.5 opacity-80" />}
                          Edit in Studio
                        </button>
                        <Link
                          to={`/i/${item.slug}`}
                          className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-xl border border-slate-300 px-3 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                        >
                          Preview <ExternalLink className="h-3.5 w-3.5" />
                        </Link>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <Link
                          to={`/rsvp/${item.slug}`}
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                        >
                          <Users className="h-3.5 w-3.5" /> RSVPs
                        </Link>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleDuplicate(item)}
                            title="Duplicate invitation"
                            aria-label={`Duplicate ${item.content.honorees}`}
                            className="inline-flex min-h-[40px] items-center gap-1 rounded-lg px-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition"
                          >
                            <CopyPlus className="h-3.5 w-3.5" />
                            <span className="hidden sm:inline">Copy</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => requestDelete(item)}
                            title="Delete invitation"
                            aria-label={`Delete ${item.content.honorees}`}
                            className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-rose-200 bg-rose-50/70 px-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Design Gallery: Both all 14 Structural Page Layouts AND all 10 Color Presets */}
        <section className="space-y-5">
          <div className="flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                  Choose Your Design
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Pick any of the {LAYOUT_OPTIONS.length} animated page layouts or{' '}
                  {THEME_LIST.length} color &amp; style presets — mix and match anytime.
                </p>
              </div>
              <div className="inline-flex rounded-full border border-slate-300 bg-white p-1 self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => setDesignView('layouts')}
                  className={`min-h-[40px] rounded-full px-4 text-xs font-semibold transition ${
                    designView === 'layouts'
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Page Layouts ({LAYOUT_OPTIONS.length})
                </button>
                <button
                  type="button"
                  onClick={() => setDesignView('palettes')}
                  className={`min-h-[40px] rounded-full px-4 text-xs font-semibold transition ${
                    designView === 'palettes'
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Color Presets ({THEME_LIST.length})
                </button>
              </div>
            </div>

            {designView === 'layouts' ? (
              <>
                <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
                  {(
                    [
                      { id: 'all', label: `All Layouts (${LAYOUT_OPTIONS.length})` },
                      {
                        id: 'interactive',
                        label: `Interactive Reveal (${INTERACTIVE_LAYOUT_IDS.length})`,
                      },
                      {
                        id: 'editorial',
                        label: `Classic & Editorial (${LAYOUT_OPTIONS.length - INTERACTIVE_LAYOUT_IDS.length})`,
                      },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setLayoutFilter(opt.id)}
                      className={`min-h-[40px] rounded-full px-3.5 text-xs font-semibold shrink-0 transition ${
                        layoutFilter === opt.id
                          ? 'bg-slate-900 text-white shadow-sm'
                          : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {LAYOUT_OPTIONS.filter((layout) => {
                    const isInteractive = INTERACTIVE_LAYOUT_IDS.includes(layout.id);
                    if (layoutFilter === 'interactive') return isInteractive;
                    if (layoutFilter === 'editorial') return !isInteractive;
                    return true;
                  }).map((layout, idx) => {
                    const isInteractive = INTERACTIVE_LAYOUT_IDS.includes(layout.id);
                    return (
                      <button
                        key={layout.id}
                        type="button"
                        style={{ animationDelay: `${Math.min(idx * 45, 320)}ms` }}
                        onClick={() => handleCreateFromLayout(layout.id)}
                        className="card-lift animate-fade-up group flex flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white text-left shadow-sm hover:border-slate-400"
                      >
                        <div className="relative flex aspect-[16/10] w-full flex-col items-center justify-center bg-slate-50 p-4 border-b border-slate-100">
                          {isInteractive && (
                            <span className="absolute top-3 right-3 rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-800">
                              Interactive
                            </span>
                          )}
                          <div className="rounded-2xl bg-white p-2.5 shadow-sm border border-slate-200/80 transition duration-300 group-hover:scale-105">
                            <LayoutWireframe layoutId={layout.id} active />
                          </div>
                        </div>
                        <div className="flex flex-1 flex-col justify-between p-4">
                          <div>
                            <h3 className="text-sm font-bold text-slate-900">{layout.name}</h3>
                            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                              {layout.tagline}
                            </p>
                            <p className="mt-1.5 text-[11px] font-medium text-slate-400">
                              Best for: {layout.bestFor}
                            </p>
                          </div>
                          <span className="mt-3.5 inline-flex items-center gap-1 text-xs font-bold text-slate-900 group-hover:gap-2 transition-all">
                            {!user && <Lock className="h-3 w-3 opacity-70" />}
                            Use Layout <ArrowRight className="h-3.5 w-3.5" />
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </>
            ) : (
              <>
                <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
                  {THEME_FILTER_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setDesignFilter(opt.id)}
                      className={`min-h-[40px] rounded-full px-3.5 text-xs font-semibold shrink-0 transition ${
                        designFilter === opt.id
                          ? 'bg-slate-900 text-white shadow-sm'
                          : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {THEME_LIST.filter(
                    (preset) => designFilter === 'all' || preset.recommendedFor === designFilter
                  ).map((preset, idx) => {
                    const font = FONT_PAIRINGS[preset.style.fontPairing];
                    const pat = BACKGROUND_PATTERNS.find((p) => p.id === preset.style.pattern);
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        style={{ animationDelay: `${Math.min(idx * 55, 350)}ms` }}
                        onClick={() => handleCreateFromTheme(preset.id, preset.recommendedFor)}
                        className="card-lift animate-fade-up group flex flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white text-left shadow-sm hover:border-slate-400"
                      >
                        <div
                          className="relative flex aspect-[4/3] w-full flex-col items-center justify-center overflow-hidden p-4 text-center"
                          style={{
                            backgroundColor: preset.style.backgroundColor,
                            color: preset.style.textColor,
                          }}
                        >
                          {pat?.className && (
                            <div
                              aria-hidden="true"
                              className={`pointer-events-none absolute inset-0 ${pat.className}`}
                              style={{
                                color: preset.style.accentColor,
                                opacity: Math.max(0.08, preset.style.overlayIntensity / 100),
                              }}
                            />
                          )}
                          <div className="relative z-10 w-full flex flex-col items-center gap-2 transition duration-300 group-hover:scale-[1.04]">
                            <div className="rounded-xl bg-white/90 p-1.5 shadow-sm border border-black/5">
                              <LayoutWireframe
                                layoutId={preset.style.layoutId ?? 'classic-centered'}
                                active
                              />
                            </div>
                            <span
                              className={`${font.headingClass} text-sm font-bold leading-none`}
                              style={{ color: preset.style.primaryColor }}
                            >
                              {LAYOUT_OPTIONS.find((l) => l.id === preset.style.layoutId)?.name ??
                                'Classic Framed'}
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-1 flex-col justify-between p-4">
                          <div>
                            <div className="flex items-center justify-between gap-2 mb-1.5">
                              <h3 className="text-sm font-bold text-slate-900 truncate">
                                {preset.name}
                              </h3>
                              <div className="flex items-center gap-1 shrink-0">
                                {preset.swatches.map((hex) => (
                                  <span
                                    key={hex}
                                    className="h-3.5 w-3.5 rounded-full border border-black/15"
                                    style={{ backgroundColor: hex }}
                                  />
                                ))}
                              </div>
                            </div>
                            <p className="text-[11px] font-medium text-slate-500">
                              {preset.subtitle}
                            </p>
                            <p className="mt-1.5 text-[11px] text-slate-600 leading-relaxed">
                              {preset.description}
                            </p>
                          </div>
                          <span className="mt-3.5 inline-flex items-center gap-1 text-xs font-bold text-slate-900 group-hover:gap-2 transition-all">
                            {!user && <Lock className="h-3 w-3 opacity-70" />}
                            Use Preset <ArrowRight className="h-3.5 w-3.5" />
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white py-6 text-center text-xs text-slate-500 px-4">
        <div className="flex flex-col items-center gap-2">
          <img
            src="/logo-mark.png"
            alt="InviteCraft logo"
            className="h-7 w-7 object-contain opacity-90"
          />
          <p>
            InviteCraft — Built with React, Vite, Tailwind CSS &amp; Firebase. Works offline out of
            the box.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 text-[11px] font-medium text-slate-600">
            <Link to="/help" className="hover:text-slate-900 underline underline-offset-2">
              Help &amp; Support
            </Link>
            <span className="text-slate-300">•</span>
            <a
              href={`mailto:${appSettings?.supportEmail || SUPPORT_EMAIL}`}
              className="hover:text-slate-900 underline underline-offset-2"
            >
              {appSettings?.supportEmail || SUPPORT_EMAIL}
            </a>
            <span className="text-slate-300">•</span>
            <a
              href={buildSupportWhatsAppLink(appSettings?.supportWhatsApp || SUPPORT_WHATSAPP_NUMBER)}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-emerald-700 underline underline-offset-2"
            >
              WhatsApp: {appSettings?.supportWhatsApp || SUPPORT_WHATSAPP_NUMBER}
            </a>
          </div>
          <BrandWatermark className="mt-1" />
        </div>
      </footer>

      <HostAuthModal
        open={authOpen}
        onClose={() => {
          setAuthOpen(false);
          setPendingAction(null);
        }}
        onAuthenticated={() => {
          const action = pendingAction;
          setPendingAction(null);
          if (action) action();
        }}
      />

      {/* In-App Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-invite-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm animate-fade-in"
          onClick={() => !deleting && setDeleteTarget(null)}
        >
          <div
            className="w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl animate-scale-in space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-100 text-rose-600">
              <Trash2 className="h-6 w-6" />
            </div>
            <div className="text-center">
              <h2 id="delete-invite-title" className="text-lg font-bold text-slate-900">
                Delete Invitation?
              </h2>
              <p className="mt-1.5 text-sm text-slate-600 leading-relaxed break-words">
                Are you sure you want to delete{' '}
                <strong>{deleteTarget.content.honorees}</strong> (
                <code className="rounded bg-slate-100 px-1 py-0.5 text-xs">
                  /i/{deleteTarget.slug}
                </code>
                )? This will remove it from your device
                {deleteTarget.status === 'published' ? ' and cloud database' : ''}.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="min-h-[44px] rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={confirmDelete}
                className="min-h-[44px] rounded-xl bg-rose-600 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
              >
                {deleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div
          role="status"
          className="fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-full bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white shadow-xl"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
