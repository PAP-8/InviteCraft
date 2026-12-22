import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  CloudUpload,
  Copy,
  CopyPlus,
  Download,
  ExternalLink,
  Eye,
  FileJson,
  FileText,
  HelpCircle,
  Image as ImageIcon,
  LayoutTemplate,
  Link2,
  ListChecks,
  Loader2,
  Monitor,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Printer,
  Save,
  Share2,
  Smartphone,
  Sparkles,
  Tablet,
  Trash2,
  Type,
  Upload,
  Users,
} from 'lucide-react';
import { GoogleIcon } from '../components/HostAuthModal';
import { InvitationView } from '../components/InvitationView';
import { LayoutWireframe } from '../components/LayoutWireframe';
import { PhotoUploader } from '../components/PhotoUploader';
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
import type { AppSettings } from '../types/admin';
import { isFirebaseConfigured } from '../services/firebase';
import {
  checkSlugAvailability,
  fetchInviteBySlug,
  loadLocalInvites,
  publishInvite,
  uploadInviteImage,
  upsertLocalInvite,
  type SlugAvailabilityStatus,
} from '../services/inviteService';
import type {
  BackgroundPatternId,
  EventDetails,
  EventType,
  FontPairingId,
  ImageAsset,
  InviteConfig,
  PreviewDevice,
  ThemeId,
} from '../types/invite';
import { compressImageFile } from '../utils/imageCompression';
import { downloadInvitePosterPng, printInviteAsPdf } from '../utils/posterExport';
import {
  buildGuestShareUrl,
  buildWhatsAppShareUrl,
  ensureUniqueSlug,
  generateId,
  generateUniqueSlug,
  slugify,
} from '../utils/slug';
import { createBlankInvite, normalizeInviteConfig } from '../utils/validation';

type StudioTab = 'theme' | 'details' | 'sections' | 'media' | 'style' | 'url';

const STUDIO_TABS: { id: StudioTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'theme', label: 'Theme', icon: Sparkles },
  { id: 'details', label: 'Details', icon: Type },
  { id: 'sections', label: 'Sections', icon: ListChecks },
  { id: 'media', label: 'Photos', icon: ImageIcon },
  { id: 'style', label: 'Style', icon: Palette },
  { id: 'url', label: 'URL', icon: Link2 },
];

const PREVIEW_FRAMES: {
  id: PreviewDevice;
  label: string;
  widthLabel: string;
  widthClass: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'mobile', label: 'Mobile', widthLabel: '375px', widthClass: 'w-full max-w-[375px]', icon: Smartphone },
  { id: 'tablet', label: 'Tablet', widthLabel: '768px', widthClass: 'w-full max-w-[768px]', icon: Tablet },
  { id: 'desktop', label: 'Desktop', widthLabel: '100%', widthClass: 'w-full', icon: Monitor },
];

/**
 * Split-screen Builder Studio (`/studio` and `/edit/:slug`).
 * - Desktop: collapsible left customization panel + right live preview frame.
 * - Mobile: clean Edit / Preview mode switcher with 44px touch targets.
 * - Includes explicit Mobile (375px), Tablet (768px), and Desktop (100%)
 *   preview frames so responsive bugs are caught before publishing.
 */
export function StudioPage() {
  const { slug: routeSlug } = useParams<{ slug?: string }>();
  const navigate = useNavigate();
  const {
    user,
    isAdmin,
    isBlocked,
    loading: authLoading,
    isConfigured: authConfigured,
    loginWithGoogle,
  } = useAuth();
  const [appSettings, setAppSettings] = useState<AppSettings | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);

  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [invite, setInvite] = useState<InviteConfig>(() => createBlankInvite('royal-wedding', 'wedding'));
  const [loading, setLoading] = useState(Boolean(routeSlug));
  const [activeTab, setActiveTab] = useState<StudioTab>('theme');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileView, setMobileView] = useState<'edit' | 'preview'>('edit');
  const [device, setDevice] = useState<PreviewDevice>('desktop');
  const [designFilter, setDesignFilter] = useState<'all' | EventType>('all');
  const [slugInput, setSlugInput] = useState('');
  const [slugStatus, setSlugStatus] = useState<'idle' | 'checking' | SlugAvailabilityStatus>('idle');
  const [publishing, setPublishing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [publishShareInfo, setPublishShareInfo] = useState<{
    invite: InviteConfig;
    mode: 'firestore' | 'local';
  } | null>(null);
  const [galleryBusy, setGalleryBusy] = useState(false);
  const [exportingPng, setExportingPng] = useState(false);
  const [toast, setToast] = useState<{ message: string; tone: 'success' | 'error' | 'info' } | null>(null);

  const showToast = (message: string, tone: 'success' | 'error' | 'info' = 'success') => {
    setToast({ message, tone });
    window.setTimeout(() => setToast(null), 3200);
  };

  useEffect(() => {
    document.title = invite.content.honorees
      ? `Editing ${invite.content.honorees} — InviteCraft Studio`
      : 'Builder Studio — InviteCraft';
  }, [invite.content.honorees]);

  useEffect(() => {
    fetchAppSettings().then(setAppSettings).catch(() => {});
  }, []);

  // Real-time debounced check against Firestore whenever the user edits their URL slug.
  useEffect(() => {
    const cleaned = slugify(slugInput);
    if (!cleaned) {
      setSlugStatus('invalid');
      return;
    }
    if (cleaned.length < 3) {
      setSlugStatus('invalid');
      return;
    }
    setSlugStatus('checking');
    let active = true;
    const timer = window.setTimeout(async () => {
      const res = await checkSlugAvailability(cleaned, invite.id, user?.uid);
      if (active) setSlugStatus(res.status);
    }, 400);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [slugInput, invite.id, user?.uid]);

  // Allow Escape to dismiss the Publish & Share modal.
  useEffect(() => {
    if (!publishShareInfo) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPublishShareInfo(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [publishShareInfo]);

  useEffect(() => {
    let active = true;
    async function hydrate() {
      if (!routeSlug) {
        const all = loadLocalInvites();
        const initial = all[0] ?? createBlankInvite('royal-wedding', 'wedding');
        setInvite(initial);
        setSlugInput(initial.slug);
        setLoading(false);
        return;
      }
      setLoading(true);
      const found = await fetchInviteBySlug(routeSlug, false);
      if (!active) return;
      if (found) {
        setInvite(found.invite);
        setSlugInput(found.invite.slug);
      } else {
        const fresh = createBlankInvite('royal-wedding', 'wedding');
        fresh.slug = slugify(routeSlug) || fresh.slug;
        setInvite(fresh);
        setSlugInput(fresh.slug);
        showToast('Starting a new invitation for this URL.', 'info');
      }
      setLoading(false);
    }
    hydrate();
    return () => {
      active = false;
    };
  }, [routeSlug]);

  const currentFrame = useMemo(
    () => PREVIEW_FRAMES.find((f) => f.id === device) ?? PREVIEW_FRAMES[2],
    [device]
  );

  const updateContent = <K extends keyof InviteConfig['content']>(
    field: K,
    value: InviteConfig['content'][K]
  ) => {
    setInvite((prev) => ({
      ...prev,
      content: { ...prev.content, [field]: value },
    }));
  };

  /**
   * Updates structured event-type details (Groom/Bride, Partners, Birthday Age, etc.)
   * and keeps the main `honorees` headline synced automatically when names change.
   */
  const updateEventDetail = <K extends keyof EventDetails>(field: K, value: EventDetails[K]) => {
    setInvite((prev) => {
      const nextDetails: EventDetails = { ...(prev.content.eventDetails ?? {}), [field]: value };
      let nextHonorees = prev.content.honorees;

      if (prev.eventType === 'wedding' && (field === 'groomName' || field === 'brideName')) {
        const g = (nextDetails.groomName ?? '').trim().split(/\s+/)[0] || '';
        const b = (nextDetails.brideName ?? '').trim().split(/\s+/)[0] || '';
        if (g || b) nextHonorees = [g, b].filter(Boolean).join(' & ');
      } else if (
        prev.eventType === 'engagement' &&
        (field === 'partnerOneName' || field === 'partnerTwoName')
      ) {
        const p1 = (nextDetails.partnerOneName ?? '').trim().split(/\s+/)[0] || '';
        const p2 = (nextDetails.partnerTwoName ?? '').trim().split(/\s+/)[0] || '';
        if (p1 || p2) nextHonorees = [p1, p2].filter(Boolean).join(' & ');
      } else if (
        prev.eventType === 'birthday' &&
        (field === 'honoreeName' || field === 'milestoneAge')
      ) {
        const name = (nextDetails.honoreeName ?? '').trim();
        const age = (nextDetails.milestoneAge ?? '').trim();
        if (name) nextHonorees = age ? `${name}'s ${age} Birthday` : name;
      } else if (prev.eventType === 'anniversary' && field === 'coupleNames') {
        const names = (nextDetails.coupleNames ?? '').trim();
        if (names) nextHonorees = names;
      }

      return {
        ...prev,
        content: { ...prev.content, honorees: nextHonorees, eventDetails: nextDetails },
      };
    });
  };

  const updateStyle = <K extends keyof InviteConfig['style']>(
    field: K,
    value: InviteConfig['style'][K]
  ) => {
    setInvite((prev) => ({
      ...prev,
      style: { ...prev.style, [field]: value },
    }));
  };

  const updateSections = <K extends keyof InviteConfig['sections']>(
    field: K,
    value: InviteConfig['sections'][K]
  ) => {
    setInvite((prev) => ({
      ...prev,
      sections: { ...prev.sections, [field]: value },
    }));
  };

  const applyThemePreset = (themeId: ThemeId) => {
    const preset = THEME_PRESETS[themeId];
    setInvite((prev) => ({
      ...prev,
      themeId,
      style: {
        ...preset.style,
        // Preserve the user's chosen structural layout & music across color preset swaps.
        layoutId: prev.style.layoutId ?? preset.style.layoutId,
        musicUrl: prev.style.musicUrl,
        musicEnabled: prev.style.musicEnabled,
      },
    }));
    showToast(`Applied ${preset.name} theme`, 'info');
  };

  const handleSaveDraft = () => {
    try {
      const cleanSlug = slugify(slugInput) || invite.slug;
      const toSave: InviteConfig = {
        ...invite,
        slug: cleanSlug,
        status: invite.status,
        ownerUid: user?.uid ?? invite.ownerUid,
        ownerEmail: user?.email ?? invite.ownerEmail,
      };
      upsertLocalInvite(toSave);
      setInvite(toSave);
      setSlugInput(cleanSlug);
      showToast('Draft saved to localStorage.');
      if (routeSlug && routeSlug !== cleanSlug) {
        navigate(`/edit/${cleanSlug}`, { replace: true });
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not save draft.', 'error');
    }
  };

  const handlePublish = async () => {
    setPublishing(true);
    try {
      const cleanSlug = slugify(slugInput) || ensureUniqueSlug(invite.content.honorees, []);
      const toPublish: InviteConfig = {
        ...invite,
        slug: cleanSlug,
        ownerUid: user?.uid ?? invite.ownerUid,
        ownerEmail: user?.email ?? invite.ownerEmail,
      };
      const res = await publishInvite(toPublish);
      setInvite(res.invite);
      setSlugInput(res.invite.slug);
      setPublishShareInfo({ invite: res.invite, mode: res.mode });
      showToast(
        res.mode === 'firestore'
          ? `Published to Firestore at /i/${res.invite.slug}`
          : `Saved as published locally at /i/${res.invite.slug} (connect Firebase for cloud sync)`
      );
      if (routeSlug !== res.invite.slug) {
        navigate(`/edit/${res.invite.slug}`, { replace: true });
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Publish failed.', 'error');
    } finally {
      setPublishing(false);
    }
  };

  const handleDuplicate = () => {
    const allSlugs = loadLocalInvites().map((i) => i.slug);
    const nextSlug = generateUniqueSlug(`${invite.slug.slice(0, 40)}-copy`, allSlugs);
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
    upsertLocalInvite(copy);
    setInvite(copy);
    setSlugInput(copy.slug);
    navigate(`/edit/${copy.slug}`);
    showToast(`Duplicated as /i/${copy.slug}`);
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(invite, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${invite.slug || 'invite'}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Exported JSON config.');
  };

  const handleDownloadPng = async () => {
    setExportingPng(true);
    try {
      await downloadInvitePosterPng({
        ...invite,
        slug: slugify(slugInput) || invite.slug,
      });
      showToast('Downloaded high-res PNG poster (1080×1350).');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'PNG export failed.', 'error');
    } finally {
      setExportingPng(false);
    }
  };

  const handleExportPdf = () => {
    try {
      printInviteAsPdf({
        ...invite,
        slug: slugify(slugInput) || invite.slug,
      });
      showToast('Opening print-ready PDF preview...');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'PDF export failed.', 'error');
    }
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const normalized = normalizeInviteConfig(parsed);
      upsertLocalInvite(normalized);
      setInvite(normalized);
      setSlugInput(normalized.slug);
      showToast(`Imported "${normalized.content.honorees}".`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Invalid JSON file.', 'error');
    } finally {
      if (importInputRef.current) importInputRef.current.value = '';
    }
  };

  const handleCopyShareLink = async () => {
    const url = buildGuestShareUrl(slugify(slugInput) || invite.slug);
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      showToast('Shareable guest link copied!');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast(url, 'info');
    }
  };

  const handleGalleryUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    setGalleryBusy(true);
    try {
      const added: ImageAsset[] = [];
      for (const file of files.slice(0, 6)) {
        const compressed = await compressImageFile(file, { maxDimension: 1000, quality: 0.78 });
        const uploaded = await uploadInviteImage(
          invite.slug,
          compressed.blob,
          compressed.dataUrl,
          'gallery'
        );
        added.push({
          url: uploaded.url,
          alt: file.name.replace(/\.[^.]+$/, ''),
          fit: 'cover',
          focalPoint: 'center',
          name: file.name,
        });
      }
      setInvite((prev) => ({
        ...prev,
        sections: { ...prev.sections, showGallery: true },
        media: { ...prev.media, gallery: [...prev.media.gallery, ...added] },
      }));
      showToast(`Added ${added.length} gallery photo${added.length > 1 ? 's' : ''}.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gallery upload failed.', 'error');
    } finally {
      setGalleryBusy(false);
      if (galleryInputRef.current) galleryInputRef.current.value = '';
    }
  };

  const addScheduleRow = () => {
    updateSections('schedule', [
      ...invite.sections.schedule,
      { id: generateId('sch'), time: '07:00 PM', title: 'New Moment', location: '', note: '' },
    ]);
  };

  const updateScheduleRow = (id: string, key: 'time' | 'title' | 'location' | 'note', value: string) => {
    updateSections(
      'schedule',
      invite.sections.schedule.map((row) => (row.id === id ? { ...row, [key]: value } : row))
    );
  };

  const removeScheduleRow = (id: string) => {
    updateSections(
      'schedule',
      invite.sections.schedule.filter((row) => row.id !== id)
    );
  };

  if (authLoading || loading) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-slate-50">
        <Loader2 className="h-7 w-7 animate-spin text-slate-900" />
      </div>
    );
  }

  // Require Google sign-in before creating or editing invitations in the Studio.
  if (!user) {
    return (
      <main className="flex min-h-[100dvh] w-full items-center justify-center bg-slate-50 px-4 py-10">
        <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-7 sm:p-8 text-center shadow-sm animate-scale-in space-y-5">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-900 shadow-sm">
            <GoogleIcon className="h-7 w-7" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Sign in to Create Invitations</h1>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Sign in with your Google account to open the Builder Studio, save drafts, and publish
              invitations. Guests can still view invites and RSVP without signing in.
            </p>
          </div>

          {!authConfigured ? (
            <p className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900 leading-relaxed">
              Firebase credentials are missing from <code>.env</code>. Add them and enable the{' '}
              <strong>Google</strong> provider under Firebase Console → Authentication → Sign-in
              method.
            </p>
          ) : (
            <>
              {authError && (
                <p className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 leading-relaxed">
                  {authError}
                </p>
              )}
              <button
                type="button"
                disabled={authBusy}
                onClick={async () => {
                  setAuthError(null);
                  setAuthBusy(true);
                  try {
                    await loginWithGoogle();
                  } catch (err) {
                    setAuthError(err instanceof Error ? err.message : 'Google sign-in failed.');
                  } finally {
                    setAuthBusy(false);
                  }
                }}
                className="w-full min-h-[48px] inline-flex items-center justify-center gap-3 rounded-xl border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-900 shadow-sm transition hover:bg-slate-50 hover:border-slate-400 disabled:opacity-60"
              >
                {authBusy ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <GoogleIcon className="h-5 w-5" />
                )}
                {authBusy ? 'Opening Google...' : 'Continue with Google'}
              </button>
            </>
          )}

          <Link
            to="/"
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Home
          </Link>
        </div>
      </main>
    );
  }

  // Block suspended accounts or non-admins during maintenance mode
  if (isBlocked) {
    return (
      <main className="flex min-h-[100dvh] w-full items-center justify-center bg-slate-50 px-4 py-10">
        <div className="w-full max-w-md rounded-3xl border border-rose-200 bg-white p-8 text-center shadow-sm space-y-4">
          <h1 className="text-2xl font-bold text-slate-900">Account Suspended</h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Your account has been temporarily blocked by an administrator. Please contact the site
            admin if you believe this is a mistake.
          </p>
          <Link
            to="/"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-slate-900 px-6 text-sm font-semibold text-white hover:bg-slate-800"
          >
            <ArrowLeft className="h-4 w-4" /> Back to Home
          </Link>
        </div>
      </main>
    );
  }

  if (appSettings?.maintenanceMode && !isAdmin) {
    return (
      <main className="flex min-h-[100dvh] w-full items-center justify-center bg-slate-50 px-4 py-10">
        <div className="w-full max-w-md rounded-3xl border border-amber-200 bg-white p-8 text-center shadow-sm space-y-4">
          <h1 className="text-2xl font-bold text-slate-900">Studio Under Maintenance</h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            The Builder Studio is temporarily restricted to administrators while updates are in
            progress. Published guest invitations remain live.
          </p>
          <Link
            to="/"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-slate-900 px-6 text-sm font-semibold text-white hover:bg-slate-800"
          >
            <ArrowLeft className="h-4 w-4" /> Back to Home
          </Link>
        </div>
      </main>
    );
  }

  return (
    <div className="flex min-h-[100dvh] flex-col bg-slate-100 text-slate-900 overflow-x-hidden">
      {/* Top Studio Toolbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md">
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 sm:px-5 py-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <Link
              to="/"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100"
              aria-label="Back to InviteCraft Home"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <button
              type="button"
              onClick={() => setSidebarOpen((v) => !v)}
              className="hidden lg:inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100"
              title={sidebarOpen ? 'Collapse editor panel' : 'Expand editor panel'}
              aria-label={sidebarOpen ? 'Collapse editor panel' : 'Expand editor panel'}
            >
              {sidebarOpen ? (
                <PanelLeftClose className="h-4 w-4" />
              ) : (
                <PanelLeftOpen className="h-4 w-4" />
              )}
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-sm sm:text-base font-bold text-slate-900">
                {invite.content.honorees || 'Untitled Invite'}
              </h1>
              <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                <span
                  className={`inline-block h-2 w-2 rounded-full ${
                    invite.status === 'published' ? 'bg-emerald-500' : 'bg-amber-400'
                  }`}
                />
                <span className="capitalize">{invite.status}</span>
                <span className="hidden sm:inline">•</span>
                <span className="hidden sm:inline truncate">/i/{slugInput || invite.slug}</span>
              </div>
            </div>
          </div>

          {/* Primary Actions */}
          <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar">
            <Link
              to="/help"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 shrink-0"
              title="Help & Support"
            >
              <HelpCircle className="h-4 w-4" />
              <span className="hidden md:inline">Help</span>
            </Link>
            <Link
              to={`/rsvp/${invite.slug}`}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 shrink-0"
              title="Open RSVP Dashboard"
            >
              <Users className="h-4 w-4" />
              <span className="hidden md:inline">RSVPs</span>
            </Link>
            <button
              type="button"
              onClick={handleDuplicate}
              className="hidden sm:inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 shrink-0"
              title="Duplicate invite"
            >
              <CopyPlus className="h-4 w-4" />
              <span className="hidden xl:inline">Duplicate</span>
            </button>
            <button
              type="button"
              onClick={handleSaveDraft}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 hover:bg-slate-50 shrink-0"
            >
              <Save className="h-4 w-4" />
              <span className="hidden sm:inline">Save Draft</span>
            </button>
            <button
              type="button"
              onClick={handlePublish}
              disabled={publishing || slugStatus === 'taken'}
              title={slugStatus === 'taken' ? 'Choose a different URL slug before publishing' : undefined}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60 shrink-0"
            >
              {publishing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CloudUpload className="h-4 w-4" />
              )}
              <span>{isFirebaseConfigured ? 'Publish' : 'Publish Local'}</span>
            </button>
          </div>
        </div>

        {/* Mobile Edit / Preview Switcher */}
        <div className="grid grid-cols-2 border-t border-slate-200 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileView('edit')}
            className={`min-h-[44px] inline-flex items-center justify-center gap-2 text-xs font-semibold transition ${
              mobileView === 'edit'
                ? 'bg-slate-900 text-white'
                : 'bg-white text-slate-600'
            }`}
          >
            <LayoutTemplate className="h-4 w-4" /> Customize
          </button>
          <button
            type="button"
            onClick={() => setMobileView('preview')}
            className={`min-h-[44px] inline-flex items-center justify-center gap-2 text-xs font-semibold transition ${
              mobileView === 'preview'
                ? 'bg-slate-900 text-white'
                : 'bg-white text-slate-600'
            }`}
          >
            <Eye className="h-4 w-4" /> Live Preview
          </button>
        </div>
      </header>

      {/* Main Split-Screen Body */}
      <div className="flex flex-1 min-h-0">
        {/* Left Collapsible Customization Panel */}
        <aside
          className={`${
            mobileView === 'edit' ? 'flex' : 'hidden'
          } lg:flex ${
            sidebarOpen ? 'lg:w-[400px] xl:w-[420px]' : 'lg:hidden'
          } w-full shrink-0 flex-col border-r border-slate-200 bg-white lg:h-[calc(100dvh-65px)] lg:sticky lg:top-[65px]`}
        >
          {/* Section Tabs */}
          <nav className="grid grid-cols-6 border-b border-slate-200 bg-slate-50/70">
            {STUDIO_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex min-h-[54px] flex-col items-center justify-center gap-1 text-[11px] font-semibold transition border-b-2 ${
                    active
                      ? 'border-slate-900 bg-white text-slate-900'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Scrollable Editor Form Area */}
          <div className="flex-1 overflow-y-auto studio-scroll p-4 sm:p-5 space-y-5">
            {activeTab === 'theme' && (
              <div className="space-y-5">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-2">
                    Event Type
                  </label>
                  <select
                    value={invite.eventType}
                    onChange={(e) =>
                      setInvite((prev) => ({ ...prev, eventType: e.target.value as EventType }))
                    }
                    className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm font-medium"
                  >
                    {Object.entries(EVENT_TYPE_LABELS).map(([key, label]) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Structural Page Layout Picker (Independent of colors!) */}
                <div className="space-y-2.5">
                  <span className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Page Layout Design ({LAYOUT_OPTIONS.length} Structures)
                  </span>
                  <div className="grid grid-cols-1 gap-2">
                    {LAYOUT_OPTIONS.map((layout) => {
                      const currentLayout =
                        invite.style.layoutId ??
                        THEME_PRESETS[invite.themeId]?.style.layoutId ??
                        'classic-centered';
                      const active = currentLayout === layout.id;
                      return (
                        <button
                          key={layout.id}
                          type="button"
                          onClick={() => updateStyle('layoutId', layout.id)}
                          className={`flex w-full min-h-[44px] items-center gap-3 rounded-2xl border p-2.5 text-left transition ${
                            active
                              ? 'border-slate-900 bg-slate-50 ring-1 ring-slate-900'
                              : 'border-slate-200 bg-white hover:border-slate-400'
                          }`}
                        >
                          <LayoutWireframe layoutId={layout.id} active={active} />
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-slate-900">{layout.name}</p>
                            <p className="text-[11px] text-slate-500 leading-snug">
                              {layout.tagline}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                      Color &amp; Style Presets ({THEME_LIST.length})
                    </span>
                  </div>
                  <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                    {THEME_FILTER_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setDesignFilter(opt.id)}
                        className={`min-h-[34px] rounded-full px-3 text-[11px] font-semibold shrink-0 transition ${
                          designFilter === opt.id
                            ? 'bg-slate-900 text-white'
                            : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-1 gap-2.5">
                    {THEME_LIST.filter(
                      (preset) => designFilter === 'all' || preset.recommendedFor === designFilter
                    ).map((preset) => {
                      const active = invite.themeId === preset.id;
                      const font = FONT_PAIRINGS[preset.style.fontPairing];
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => applyThemePreset(preset.id)}
                          className={`w-full overflow-hidden rounded-2xl border text-left transition min-h-[44px] flex items-stretch ${
                            active
                              ? 'border-slate-900 bg-slate-50 ring-1 ring-slate-900'
                              : 'border-slate-200 bg-white hover:border-slate-400'
                          }`}
                        >
                          <div
                            className="flex w-16 shrink-0 flex-col items-center justify-center border-r px-1 text-center"
                            style={{
                              backgroundColor: preset.style.backgroundColor,
                              borderColor: `${preset.style.accentColor}44`,
                            }}
                          >
                            <span
                              className={`${font.headingClass} text-base font-bold leading-none`}
                              style={{ color: preset.style.primaryColor }}
                            >
                              Aa
                            </span>
                            <span
                              className="mt-1.5 h-1 w-6 rounded-full"
                              style={{ backgroundColor: preset.style.accentColor }}
                            />
                          </div>
                          <div className="min-w-0 flex-1 p-3">
                            <div className="flex items-center justify-between gap-2">
                              <span className="truncate text-sm font-bold text-slate-900">
                                {preset.name}
                              </span>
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
                            <p className="mt-0.5 text-[11px] font-medium text-slate-500">
                              {preset.subtitle}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'details' && (
              <div className="space-y-4">
                {/* Event-Type Specific Format Section */}
                <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-3.5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                      {EVENT_TYPE_LABELS[invite.eventType]} Format Details
                    </span>
                    <select
                      aria-label="Event Type"
                      value={invite.eventType}
                      onChange={(e) =>
                        setInvite((prev) => ({ ...prev, eventType: e.target.value as EventType }))
                      }
                      className="min-h-[34px] rounded-lg border border-slate-300 bg-white px-2 text-xs font-semibold"
                    >
                      {Object.entries(EVENT_TYPE_LABELS).map(([key, label]) => (
                        <option key={key} value={key}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {invite.eventType === 'wedding' && (
                    <div className="space-y-3">
                      <Field label="Groom's Full Name">
                        <input
                          type="text"
                          value={invite.content.eventDetails?.groomName ?? ''}
                          onChange={(e) => updateEventDetail('groomName', e.target.value)}
                          placeholder="e.g., Rohan Sharma"
                          className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm"
                        />
                      </Field>
                      <Field label="Groom's Parents / Family">
                        <input
                          type="text"
                          value={invite.content.eventDetails?.groomParents ?? ''}
                          onChange={(e) => updateEventDetail('groomParents', e.target.value)}
                          placeholder="Son of Mr. Rajesh Sharma & Mrs. Sunita Sharma"
                          className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm"
                        />
                      </Field>
                      <Field label="Bride's Full Name">
                        <input
                          type="text"
                          value={invite.content.eventDetails?.brideName ?? ''}
                          onChange={(e) => updateEventDetail('brideName', e.target.value)}
                          placeholder="e.g., Ananya Verma"
                          className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm"
                        />
                      </Field>
                      <Field label="Bride's Parents / Family">
                        <input
                          type="text"
                          value={invite.content.eventDetails?.brideParents ?? ''}
                          onChange={(e) => updateEventDetail('brideParents', e.target.value)}
                          placeholder="Daughter of Mr. Anil Verma & Mrs. Meera Verma"
                          className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm"
                        />
                      </Field>
                      <Field label="Muhurtham / Ceremony Timing">
                        <input
                          type="text"
                          value={invite.content.eventDetails?.muhurthamTime ?? ''}
                          onChange={(e) => updateEventDetail('muhurthamTime', e.target.value)}
                          placeholder="e.g., Auspicious Muhurtham: 7:15 PM"
                          className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm"
                        />
                      </Field>
                      <Field label="Family Blessings Line">
                        <input
                          type="text"
                          value={invite.content.eventDetails?.blessingsNote ?? ''}
                          onChange={(e) => updateEventDetail('blessingsNote', e.target.value)}
                          placeholder="With the blessings of our elders & grandparents"
                          className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm"
                        />
                      </Field>
                    </div>
                  )}

                  {invite.eventType === 'engagement' && (
                    <div className="space-y-3">
                      <Field label="Partner 1 Full Name">
                        <input
                          type="text"
                          value={invite.content.eventDetails?.partnerOneName ?? ''}
                          onChange={(e) => updateEventDetail('partnerOneName', e.target.value)}
                          placeholder="e.g., Maya Nair"
                          className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm"
                        />
                      </Field>
                      <Field label="Partner 1 Parents / Family">
                        <input
                          type="text"
                          value={invite.content.eventDetails?.partnerOneParents ?? ''}
                          onChange={(e) => updateEventDetail('partnerOneParents', e.target.value)}
                          placeholder="Daughter of Mr. Sanjay Nair & Mrs. Kavita Nair"
                          className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm"
                        />
                      </Field>
                      <Field label="Partner 2 Full Name">
                        <input
                          type="text"
                          value={invite.content.eventDetails?.partnerTwoName ?? ''}
                          onChange={(e) => updateEventDetail('partnerTwoName', e.target.value)}
                          placeholder="e.g., Dev Kapoor"
                          className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm"
                        />
                      </Field>
                      <Field label="Partner 2 Parents / Family">
                        <input
                          type="text"
                          value={invite.content.eventDetails?.partnerTwoParents ?? ''}
                          onChange={(e) => updateEventDetail('partnerTwoParents', e.target.value)}
                          placeholder="Son of Mr. Vikram Kapoor & Mrs. Ritu Kapoor"
                          className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm"
                        />
                      </Field>
                      <Field label="Ring Ceremony Time">
                        <input
                          type="text"
                          value={invite.content.eventDetails?.ringCeremonyTime ?? ''}
                          onChange={(e) => updateEventDetail('ringCeremonyTime', e.target.value)}
                          placeholder="e.g., Ring Exchange & Toasts: 8:30 PM"
                          className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm"
                        />
                      </Field>
                    </div>
                  )}

                  {invite.eventType === 'birthday' && (
                    <div className="space-y-3">
                      <Field label="Birthday Honoree Name">
                        <input
                          type="text"
                          value={invite.content.eventDetails?.honoreeName ?? ''}
                          onChange={(e) => updateEventDetail('honoreeName', e.target.value)}
                          placeholder="e.g., Aarav Kulkarni"
                          className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm"
                        />
                      </Field>
                      <Field label="Milestone Age">
                        <input
                          type="text"
                          value={invite.content.eventDetails?.milestoneAge ?? ''}
                          onChange={(e) => updateEventDetail('milestoneAge', e.target.value)}
                          placeholder="e.g., 1st, 18th, 30th, 50th"
                          className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm"
                        />
                      </Field>
                      <Field label="Party Theme">
                        <input
                          type="text"
                          value={invite.content.eventDetails?.partyTheme ?? ''}
                          onChange={(e) => updateEventDetail('partyTheme', e.target.value)}
                          placeholder="e.g., Sunset Disco & Vinyl"
                          className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm"
                        />
                      </Field>
                      <Field label="Hosted By">
                        <input
                          type="text"
                          value={invite.content.eventDetails?.hostedBy ?? ''}
                          onChange={(e) => updateEventDetail('hostedBy', e.target.value)}
                          placeholder="e.g., Hosted with love by Family & Friends"
                          className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm"
                        />
                      </Field>
                    </div>
                  )}

                  {invite.eventType === 'anniversary' && (
                    <div className="space-y-3">
                      <Field label="Couple Names">
                        <input
                          type="text"
                          value={invite.content.eventDetails?.coupleNames ?? ''}
                          onChange={(e) => updateEventDetail('coupleNames', e.target.value)}
                          placeholder="e.g., Vikram & Priya"
                          className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm"
                        />
                      </Field>
                      <Field label="Anniversary Milestone">
                        <input
                          type="text"
                          value={invite.content.eventDetails?.milestoneYears ?? ''}
                          onChange={(e) => updateEventDetail('milestoneYears', e.target.value)}
                          placeholder="e.g., 25th Silver Jubilee"
                          className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm"
                        />
                      </Field>
                      <Field label="Wedding Year / Since">
                        <input
                          type="text"
                          value={invite.content.eventDetails?.weddingYear ?? ''}
                          onChange={(e) => updateEventDetail('weddingYear', e.target.value)}
                          placeholder="e.g., Together Since 2001"
                          className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm"
                        />
                      </Field>
                      <Field label="Hosted By">
                        <input
                          type="text"
                          value={invite.content.eventDetails?.hostedBy ?? ''}
                          onChange={(e) => updateEventDetail('hostedBy', e.target.value)}
                          placeholder="e.g., Hosted with love by their children"
                          className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm"
                        />
                      </Field>
                    </div>
                  )}

                  {invite.eventType === 'other' && (
                    <div className="space-y-3">
                      <Field label="Celebration Type">
                        <input
                          type="text"
                          value={invite.content.eventDetails?.celebrationType ?? ''}
                          onChange={(e) => updateEventDetail('celebrationType', e.target.value)}
                          placeholder="e.g., Housewarming, Baby Shower, Graduation"
                          className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm"
                        />
                      </Field>
                      <Field label="Hosted By">
                        <input
                          type="text"
                          value={invite.content.eventDetails?.hostedBy ?? ''}
                          onChange={(e) => updateEventDetail('hostedBy', e.target.value)}
                          placeholder="e.g., The Kapoor Family"
                          className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm"
                        />
                      </Field>
                      <Field label="Special Note">
                        <input
                          type="text"
                          value={invite.content.eventDetails?.specialNote ?? ''}
                          onChange={(e) => updateEventDetail('specialNote', e.target.value)}
                          placeholder="e.g., Dinner & refreshments provided"
                          className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm"
                        />
                      </Field>
                    </div>
                  )}
                </div>

                <Field label="Event Title">
                  <input
                    type="text"
                    value={invite.content.title}
                    onChange={(e) => updateContent('title', e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm"
                  />
                </Field>
                <Field label="Host / Couple / Honoree Names">
                  <input
                    type="text"
                    value={invite.content.honorees}
                    onChange={(e) => updateContent('honorees', e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm"
                  />
                </Field>
                <Field label="Tagline">
                  <input
                    type="text"
                    value={invite.content.tagline}
                    onChange={(e) => updateContent('tagline', e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm"
                  />
                </Field>
                <Field label="Welcome Message">
                  <textarea
                    rows={3}
                    value={invite.content.description}
                    onChange={(e) => updateContent('description', e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </Field>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Field label="Date">
                    <input
                      type="date"
                      value={invite.content.date}
                      onChange={(e) => updateContent('date', e.target.value)}
                      className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm"
                    />
                  </Field>
                  <Field label="Timezone">
                    <input
                      type="text"
                      value={invite.content.timezone}
                      onChange={(e) => updateContent('timezone', e.target.value)}
                      className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm"
                      placeholder="Asia/Kolkata"
                    />
                  </Field>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Start Time">
                    <input
                      type="time"
                      value={invite.content.time}
                      onChange={(e) => updateContent('time', e.target.value)}
                      className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm"
                    />
                  </Field>
                  <Field label="End Time">
                    <input
                      type="time"
                      value={invite.content.endTime}
                      onChange={(e) => updateContent('endTime', e.target.value)}
                      className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm"
                    />
                  </Field>
                </div>
                <Field label="Venue Name">
                  <input
                    type="text"
                    value={invite.content.venueName}
                    onChange={(e) => updateContent('venueName', e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm"
                  />
                </Field>
                <Field label="Full Address">
                  <textarea
                    rows={2}
                    value={invite.content.address}
                    onChange={(e) => updateContent('address', e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </Field>
                <Field label="Google Maps Link">
                  <input
                    type="url"
                    value={invite.content.googleMapsUrl}
                    onChange={(e) => updateContent('googleMapsUrl', e.target.value)}
                    placeholder="https://maps.google.com/..."
                    className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm"
                  />
                </Field>
                <Field label="Host Contact (optional)">
                  <input
                    type="text"
                    value={invite.content.hostContact}
                    onChange={(e) => updateContent('hostContact', e.target.value)}
                    placeholder="+91 98xxx xxxxx or email"
                    className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm"
                  />
                </Field>
              </div>
            )}

            {activeTab === 'sections' && (
              <div className="space-y-4">
                <div className="space-y-2 rounded-2xl border border-slate-200 p-3.5 bg-slate-50/70">
                  <span className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                    Visible Sections
                  </span>
                  {(
                    [
                      ['showCountdown', 'Live Countdown Timer'],
                      ['showSchedule', 'Schedule / Events Timeline'],
                      ['showDressCode', 'Dress Code Card'],
                      ['showGiftNote', 'Gift / Registry Note'],
                      ['showGallery', 'Photo Gallery'],
                      ['showRsvp', 'Guest RSVP Form'],
                    ] as [keyof InviteConfig['sections'], string][]
                  ).map(([key, label]) => (
                    <label
                      key={key}
                      className="flex min-h-[44px] items-center justify-between gap-2 rounded-xl bg-white px-3 border border-slate-200 cursor-pointer"
                    >
                      <span className="text-sm font-medium text-slate-800">{label}</span>
                      <input
                        type="checkbox"
                        checked={Boolean(invite.sections[key])}
                        onChange={(e) => updateSections(key, e.target.checked)}
                        className="h-5 w-5 accent-slate-900"
                      />
                    </label>
                  ))}
                </div>

                {/* Schedule Items */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                      Schedule Timeline
                    </span>
                    <button
                      type="button"
                      onClick={addScheduleRow}
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-slate-900 px-2.5 text-xs font-semibold text-white hover:bg-slate-800"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add Item
                    </button>
                  </div>
                  {invite.sections.schedule.map((row) => (
                    <div
                      key={row.id}
                      className="rounded-xl border border-slate-200 bg-white p-3 space-y-2"
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={row.time}
                          onChange={(e) => updateScheduleRow(row.id, 'time', e.target.value)}
                          placeholder="07:00 PM"
                          className="w-28 min-h-[40px] rounded-lg border border-slate-300 px-2.5 text-xs font-semibold"
                        />
                        <input
                          type="text"
                          value={row.title}
                          onChange={(e) => updateScheduleRow(row.id, 'title', e.target.value)}
                          placeholder="Event title"
                          className="flex-1 min-h-[40px] rounded-lg border border-slate-300 px-2.5 text-xs"
                        />
                        <button
                          type="button"
                          aria-label="Remove schedule item"
                          onClick={() => removeScheduleRow(row.id)}
                          className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <input
                        type="text"
                        value={row.location}
                        onChange={(e) => updateScheduleRow(row.id, 'location', e.target.value)}
                        placeholder="Location (optional)"
                        className="w-full min-h-[38px] rounded-lg border border-slate-200 px-2.5 text-xs"
                      />
                      <input
                        type="text"
                        value={row.note}
                        onChange={(e) => updateScheduleRow(row.id, 'note', e.target.value)}
                        placeholder="Short note (optional)"
                        className="w-full min-h-[38px] rounded-lg border border-slate-200 px-2.5 text-xs"
                      />
                    </div>
                  ))}
                </div>

                {/* Dress Code */}
                <div className="space-y-2.5 rounded-2xl border border-slate-200 p-3.5">
                  <span className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Dress Code
                  </span>
                  <input
                    type="text"
                    value={invite.sections.dressCode.title}
                    onChange={(e) =>
                      updateSections('dressCode', {
                        ...invite.sections.dressCode,
                        title: e.target.value,
                      })
                    }
                    placeholder="Dress code title"
                    className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm"
                  />
                  <textarea
                    rows={2}
                    value={invite.sections.dressCode.description}
                    onChange={(e) =>
                      updateSections('dressCode', {
                        ...invite.sections.dressCode,
                        description: e.target.value,
                      })
                    }
                    placeholder="Attire suggestions..."
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                {/* Gift / Registry Note */}
                <div className="space-y-2.5 rounded-2xl border border-slate-200 p-3.5">
                  <span className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Gift / Registry Note
                  </span>
                  <input
                    type="text"
                    value={invite.sections.giftNote.title}
                    onChange={(e) =>
                      updateSections('giftNote', {
                        ...invite.sections.giftNote,
                        title: e.target.value,
                      })
                    }
                    className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm"
                  />
                  <textarea
                    rows={2}
                    value={invite.sections.giftNote.message}
                    onChange={(e) =>
                      updateSections('giftNote', {
                        ...invite.sections.giftNote,
                        message: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                  <input
                    type="url"
                    value={invite.sections.giftNote.registryUrl}
                    onChange={(e) =>
                      updateSections('giftNote', {
                        ...invite.sections.giftNote,
                        registryUrl: e.target.value,
                      })
                    }
                    placeholder="Registry link (optional)"
                    className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm"
                  />
                </div>
              </div>
            )}

            {activeTab === 'media' && (
              <div className="space-y-6">
                <PhotoUploader
                  slug={invite.slug}
                  label="Cover Photo"
                  helperText="Compressed automatically in your browser (JPG/PNG/WebP)."
                  asset={invite.media.coverPhoto}
                  onChange={(coverPhoto) =>
                    setInvite((prev) => ({ ...prev, media: { ...prev.media, coverPhoto } }))
                  }
                />

                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                      Gallery Photos ({invite.media.gallery.length})
                    </span>
                    <input
                      ref={galleryInputRef}
                      type="file"
                      multiple
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleGalleryUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={galleryBusy}
                      onClick={() => galleryInputRef.current?.click()}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-slate-900 px-3 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
                    >
                      {galleryBusy ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Plus className="h-3.5 w-3.5" />
                      )}
                      Add Photos
                    </button>
                  </div>

                  {invite.media.gallery.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-slate-300 p-4 text-center text-xs text-slate-500">
                      No gallery photos yet. Upload up to 6 photos per batch.
                    </p>
                  ) : (
                    <div className="grid grid-cols-2 gap-2.5">
                      {invite.media.gallery.map((photo, idx) => (
                        <div
                          key={`${photo.name ?? 'gal'}-${idx}`}
                          className="rounded-xl border border-slate-200 bg-white p-2 space-y-2"
                        >
                          <div className="relative aspect-[4/5] w-full overflow-hidden rounded-lg bg-slate-100">
                            <img
                              src={photo.url}
                              alt={photo.alt}
                              className={`h-full w-full ${
                                photo.fit === 'contain' ? 'object-contain' : 'object-cover'
                              } ${
                                photo.focalPoint === 'top'
                                  ? 'object-top'
                                  : photo.focalPoint === 'bottom'
                                    ? 'object-bottom'
                                    : 'object-center'
                              }`}
                            />
                            <button
                              type="button"
                              aria-label="Remove gallery photo"
                              onClick={() =>
                                setInvite((prev) => ({
                                  ...prev,
                                  media: {
                                    ...prev.media,
                                    gallery: prev.media.gallery.filter((_, i) => i !== idx),
                                  },
                                }))
                              }
                              className="absolute top-1.5 right-1.5 flex h-8 w-8 items-center justify-center rounded-full bg-black/65 text-white hover:bg-rose-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <select
                            value={photo.focalPoint}
                            onChange={(e) =>
                              setInvite((prev) => ({
                                ...prev,
                                media: {
                                  ...prev.media,
                                  gallery: prev.media.gallery.map((g, i) =>
                                    i === idx
                                      ? { ...g, focalPoint: e.target.value as ImageAsset['focalPoint'] }
                                      : g
                                  ),
                                },
                              }))
                            }
                            className="w-full min-h-[34px] rounded-lg border border-slate-200 px-2 text-[11px]"
                          >
                            <option value="top">Focus: Top</option>
                            <option value="center">Focus: Center</option>
                            <option value="bottom">Focus: Bottom</option>
                          </select>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'style' && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <ColorField
                    label="Primary Color"
                    value={invite.style.primaryColor}
                    onChange={(v) => updateStyle('primaryColor', v)}
                  />
                  <ColorField
                    label="Accent Color"
                    value={invite.style.accentColor}
                    onChange={(v) => updateStyle('accentColor', v)}
                  />
                  <ColorField
                    label="Background"
                    value={invite.style.backgroundColor}
                    onChange={(v) => updateStyle('backgroundColor', v)}
                  />
                  <ColorField
                    label="Body Text"
                    value={invite.style.textColor}
                    onChange={(v) => updateStyle('textColor', v)}
                  />
                </div>

                <Field label="Font Pairing">
                  <select
                    value={invite.style.fontPairing}
                    onChange={(e) => updateStyle('fontPairing', e.target.value as FontPairingId)}
                    className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm"
                  >
                    {Object.values(FONT_PAIRINGS).map((fp) => (
                      <option key={fp.id} value={fp.id}>
                        {fp.label}
                      </option>
                    ))}
                  </select>
                </Field>

                <Field label="Background Pattern">
                  <select
                    value={invite.style.pattern}
                    onChange={(e) => updateStyle('pattern', e.target.value as BackgroundPatternId)}
                    className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm"
                  >
                    {BACKGROUND_PATTERNS.map((pat) => (
                      <option key={pat.id} value={pat.id}>
                        {pat.label}
                      </option>
                    ))}
                  </select>
                </Field>

                <Field label={`Pattern Overlay Intensity (${invite.style.overlayIntensity}%)`}>
                  <input
                    type="range"
                    min={0}
                    max={60}
                    value={invite.style.overlayIntensity}
                    onChange={(e) => updateStyle('overlayIntensity', Number(e.target.value))}
                    className="w-full accent-slate-900 min-h-[44px]"
                  />
                </Field>

                <label className="flex min-h-[44px] items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 cursor-pointer">
                  <span className="text-sm font-medium text-slate-800">Celebration Confetti</span>
                  <input
                    type="checkbox"
                    checked={invite.style.confettiEnabled}
                    onChange={(e) => updateStyle('confettiEnabled', e.target.checked)}
                    className="h-5 w-5 accent-slate-900"
                  />
                </label>

                <div className="rounded-2xl border border-slate-200 p-3.5 space-y-3">
                  <label className="flex min-h-[40px] items-center justify-between cursor-pointer">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                      Background Music
                    </span>
                    <input
                      type="checkbox"
                      checked={invite.style.musicEnabled}
                      onChange={(e) => updateStyle('musicEnabled', e.target.checked)}
                      className="h-5 w-5 accent-slate-900"
                    />
                  </label>
                  <input
                    type="url"
                    value={invite.style.musicUrl}
                    onChange={(e) => updateStyle('musicUrl', e.target.value)}
                    placeholder="Direct MP3/OGG audio URL (https://...)"
                    className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm"
                  />
                </div>
              </div>
            )}

            {activeTab === 'url' && (
              <div className="space-y-5">
                {/* Share & Custom URL Slug box */}
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                      Custom URL Slug
                    </label>
                    <div
                      className={`flex items-center rounded-xl border bg-white overflow-hidden transition ${
                        slugStatus === 'taken' || slugStatus === 'invalid'
                          ? 'border-rose-400 ring-1 ring-rose-300'
                          : slugStatus === 'available' || slugStatus === 'current'
                            ? 'border-emerald-400 ring-1 ring-emerald-200'
                            : 'border-slate-300'
                      }`}
                    >
                      <span className="bg-slate-100 px-2.5 py-2.5 text-xs font-medium text-slate-500 border-r border-slate-200">
                        /i/
                      </span>
                      <input
                        type="text"
                        value={slugInput}
                        onChange={(e) => setSlugInput(slugify(e.target.value))}
                        placeholder="rohan-ananya-wedding"
                        className="w-full min-h-[44px] px-2.5 text-sm font-medium focus:outline-none"
                      />
                    </div>

                    {/* Live Firestore Slug Availability Indicator */}
                    <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 min-h-[20px]">
                      {slugStatus === 'checking' && (
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                          <Loader2 className="h-3 w-3 animate-spin" /> Checking availability...
                        </span>
                      )}
                      {slugStatus === 'available' && (
                        <span className="text-[11px] font-semibold text-emerald-700">
                          ✓ Available
                        </span>
                      )}
                      {slugStatus === 'current' && (
                        <span className="text-[11px] font-semibold text-emerald-700">
                          ✓ Available (your current URL)
                        </span>
                      )}
                      {slugStatus === 'taken' && (
                        <div className="flex flex-wrap items-center justify-between gap-2 w-full">
                          <span className="text-[11px] font-semibold text-rose-600">
                            ✕ Already taken — choose another slug
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setSlugInput(
                                generateUniqueSlug(slugInput || invite.eventType, loadLocalInvites().map((i) => i.slug))
                              )
                            }
                            className="text-[11px] font-bold text-slate-800 underline underline-offset-2 hover:text-slate-950"
                          >
                            Suggest unique
                          </button>
                        </div>
                      )}
                      {slugStatus === 'invalid' && (
                        <span className="text-[11px] font-medium text-rose-600">
                          Use at least 3 letters or numbers
                        </span>
                      )}
                      {slugStatus === 'unknown' && (
                        <span className="text-[11px] font-medium text-amber-700">
                          Could not verify online — will check when publishing
                        </span>
                      )}
                    </div>

                    <p className="mt-1 text-[11px] text-slate-500">
                      Guest link:{' '}
                      <code className="rounded bg-white px-1 py-0.5 text-[10px] break-all">
                        /i/{slugify(slugInput) || invite.slug}
                      </code>
                    </p>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                      Host Edit Key (for RSVP Dashboard)
                    </label>
                    <input
                      type="text"
                      value={invite.editKey}
                      onChange={(e) => setInvite((prev) => ({ ...prev, editKey: e.target.value }))}
                      className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm font-mono"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={handleCopyShareLink}
                      className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 hover:bg-slate-100"
                    >
                      {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
                      {copied ? 'Copied' : 'Copy Link'}
                    </button>
                    <a
                      href={buildWhatsAppShareUrl({
                        ...invite,
                        slug: slugify(slugInput) || invite.slug,
                      })}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      <Share2 className="h-4 w-4" /> WhatsApp
                    </a>
                  </div>
                </div>

                {/* Export Poster PNG & Print-Ready PDF */}
                <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-600">
                    <FileText className="h-4 w-4" /> Export Image &amp; PDF
                  </div>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Download a 1080×1350 PNG poster for WhatsApp/Instagram or open a print-ready A4
                    PDF to save or print.
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={exportingPng}
                      onClick={handleDownloadPng}
                      className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
                    >
                      {exportingPng ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <ImageIcon className="h-4 w-4" />
                      )}
                      {exportingPng ? 'Rendering...' : 'Download PNG'}
                    </button>
                    <button
                      type="button"
                      onClick={handleExportPdf}
                      className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                    >
                      <Printer className="h-4 w-4" /> Export PDF
                    </button>
                  </div>
                </div>

                {/* JSON Config Backup / Import */}
                <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-600">
                    <FileJson className="h-4 w-4" /> JSON Config Backup
                  </div>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Export this invitation as a JSON backup or import an existing config file to
                    clone or restore it anytime.
                  </p>
                  <input
                    ref={importInputRef}
                    type="file"
                    accept="application/json"
                    onChange={handleImportJson}
                    className="hidden"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={handleExportJson}
                      className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                    >
                      <Download className="h-4 w-4" /> Export JSON
                    </button>
                    <button
                      type="button"
                      onClick={() => importInputRef.current?.click()}
                      className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                    >
                      <Upload className="h-4 w-4" /> Import JSON
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </aside>

        {/* Right Live Preview Stage */}
        <section
          className={`${
            mobileView === 'preview' ? 'flex' : 'hidden'
          } lg:flex flex-1 min-w-0 flex-col bg-slate-200/80`}
        >
          {/* Device Viewport Switcher Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-300/80 bg-white/90 px-3 sm:px-5 py-2 backdrop-blur-sm">
            <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1">
              {PREVIEW_FRAMES.map((frame) => {
                const Icon = frame.icon;
                const active = device === frame.id;
                return (
                  <button
                    key={frame.id}
                    type="button"
                    onClick={() => setDevice(frame.id)}
                    className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-2.5 sm:px-3 text-xs font-semibold transition ${
                      active
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span className="hidden sm:inline">{frame.label}</span>
                    <span className="text-[10px] opacity-65">{frame.widthLabel}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                disabled={exportingPng}
                onClick={handleDownloadPng}
                title="Download 1080×1350 PNG poster"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-2.5 sm:px-3 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60"
              >
                {exportingPng ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <ImageIcon className="h-3.5 w-3.5" />
                )}
                <span>PNG</span>
              </button>
              <button
                type="button"
                onClick={handleExportPdf}
                title="Export print-ready PDF"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-2.5 sm:px-3 text-xs font-semibold text-slate-800 hover:bg-slate-50"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>PDF</span>
              </button>
              <Link
                to={`/i/${slugify(slugInput) || invite.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleSaveDraft}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 hover:bg-slate-50"
              >
                <span className="hidden sm:inline">Open Guest View</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          {/* Preview Canvas */}
          <div className="flex-1 overflow-auto p-3 sm:p-6 flex justify-center items-start">
            <div
              className={`${currentFrame.widthClass} transition-all duration-300 ${
                device === 'desktop'
                  ? 'rounded-2xl shadow-lg border border-slate-300/70'
                  : 'rounded-[2rem] shadow-2xl border-[6px] border-slate-900 bg-white'
              } overflow-hidden`}
            >
              {device !== 'desktop' && (
                <div className="flex items-center justify-center bg-slate-900 py-1.5">
                  <span className="h-1.5 w-16 rounded-full bg-slate-700" />
                </div>
              )}
              <InvitationView invite={invite} isPreview />
            </div>
          </div>
        </section>
      </div>

      {/* Publish Success & Share Modal */}
      {publishShareInfo && (() => {
        const shareUrl = buildGuestShareUrl(publishShareInfo.invite.slug);
        const whatsAppUrl = buildWhatsAppShareUrl(publishShareInfo.invite);
        const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

        const handleNativeShare = async () => {
          try {
            await navigator.share({
              title: `${publishShareInfo.invite.content.honorees || 'You are invited'} — ${publishShareInfo.invite.content.title}`,
              text: publishShareInfo.invite.content.tagline || 'View the invitation & RSVP here:',
              url: shareUrl,
            });
          } catch {
            // User cancelled share sheet; ignore cleanly.
          }
        };

        return (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="publish-share-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm animate-fade-in"
            onClick={() => setPublishShareInfo(null)}
          >
            <div
              className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl animate-scale-in space-y-5"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="text-center space-y-2">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600">
                  <Check className="h-6 w-6" />
                </div>
                <h2 id="publish-share-title" className="text-xl font-bold text-slate-900">
                  Invitation Published!
                </h2>
                <p className="text-xs text-slate-500">
                  {publishShareInfo.mode === 'firestore'
                    ? 'Live on Cloud Firestore — ready to share with your guests.'
                    : 'Saved as published locally. Share your link below.'}
                </p>
              </div>

              {/* Copyable Shareable URL */}
              <div className="space-y-1.5">
                <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Shareable Guest Link
                </span>
                <div className="flex items-center gap-2 rounded-xl border border-slate-300 bg-slate-50 p-1.5">
                  <input
                    type="text"
                    readOnly
                    value={shareUrl}
                    onFocus={(e) => e.target.select()}
                    className="w-full min-w-0 bg-transparent px-2 text-xs sm:text-sm font-mono text-slate-800 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleCopyShareLink}
                    className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 text-xs font-semibold text-white hover:bg-slate-800 transition"
                  >
                    {copied ? <Check className="h-4 w-4 text-emerald-300" /> : <Copy className="h-4 w-4" />}
                    {copied ? 'Copied!' : 'Copy URL'}
                  </button>
                </div>
              </div>

              {/* Share Buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <a
                  href={whatsAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700 transition"
                >
                  <Share2 className="h-4 w-4" /> WhatsApp
                </a>
                {canNativeShare ? (
                  <button
                    type="button"
                    onClick={handleNativeShare}
                    className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition"
                  >
                    <Share2 className="h-4 w-4" /> Share...
                  </button>
                ) : (
                  <Link
                    to={`/i/${publishShareInfo.invite.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition"
                  >
                    Open Invite <ExternalLink className="h-4 w-4" />
                  </Link>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={exportingPng}
                  onClick={handleDownloadPng}
                  className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-3 text-xs font-semibold text-slate-800 hover:bg-slate-100 disabled:opacity-60"
                >
                  {exportingPng ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <ImageIcon className="h-4 w-4" />
                  )}
                  Download PNG
                </button>
                <button
                  type="button"
                  onClick={handleExportPdf}
                  className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-3 text-xs font-semibold text-slate-800 hover:bg-slate-100"
                >
                  <Printer className="h-4 w-4" /> Export PDF
                </button>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-100">
                <Link
                  to={`/i/${publishShareInfo.invite.slug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
                >
                  Preview Guest View <ExternalLink className="h-3.5 w-3.5" />
                </Link>
                <button
                  type="button"
                  onClick={() => setPublishShareInfo(null)}
                  className="min-h-[40px] rounded-lg px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Floating Toast Notification */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-full px-5 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-xl transition ${
            toast.tone === 'error'
              ? 'bg-rose-600'
              : toast.tone === 'info'
                ? 'bg-slate-900'
                : 'bg-emerald-600'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
        {label}
      </span>
      {children}
    </label>
  );
}

function ColorField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (hex: string) => void;
}) {
  return (
    <div className="space-y-1.5">
      <span className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
        {label}
      </span>
      <div className="flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-2">
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-7 w-7 cursor-pointer rounded border-0 bg-transparent p-0"
        />
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full text-xs font-mono uppercase focus:outline-none"
        />
      </div>
    </div>
  );
}
