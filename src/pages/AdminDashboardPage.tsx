import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Ban,
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  LayoutDashboard,
  Loader2,
  Lock,
  Mail,
  MessageCircle,
  MessageSquare,
  RefreshCw,
  Save,
  Search,
  Settings,
  Shield,
  ShieldCheck,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';
import { BrandWatermark } from '../components/BrandWatermark';
import { GoogleIcon } from '../components/HostAuthModal';
import { EVENT_TYPE_LABELS, THEME_PRESETS } from '../data/themes';
import { DEFAULT_ADMIN_EMAILS, isDefaultAdminEmail } from '../services/adminConfig';
import {
  DEFAULT_APP_SETTINGS,
  fetchAllInvitesAdmin,
  fetchAllUsers,
  fetchAppSettings,
  saveAppSettings,
  updateUserRole,
  updateUserStatus,
} from '../services/adminService';
import { useAuth } from '../services/AuthContext';
import {
  deletePublishedInvite,
  fetchRsvpsForInvite,
  publishInvite,
  upsertLocalInvite,
} from '../services/inviteService';
import {
  SUPPORT_EMAIL,
  SUPPORT_WHATSAPP_NUMBER,
  deleteSupportQuery,
  fetchSupportQueries,
  updateSupportQueryStatus,
} from '../services/supportService';
import type { AppSettings, SupportQuery, UserAccount } from '../types/admin';
import type { InviteConfig } from '../types/invite';
import { formatEventDate } from '../utils/calendar';
import { exportRsvpsToCsv } from '../utils/csv';

type AdminTab = 'overview' | 'users' | 'invitations' | 'queries' | 'settings';

/**
 * Protected Admin Panel (`/admin`).
 * Accessible strictly to default Super Admins (`pushkar28042009@gmail.com` &
 * `Ppatil2804@gmail.com`) and promoted Admins. Includes Overview stats, User
 * Management (promote/demote/block), All Invitations control, RSVP CSV export,
 * and global Platform Settings.
 */
export function AdminDashboardPage() {
  const { user, isAdmin, loading: authLoading, loginWithGoogle } = useAuth();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [invites, setInvites] = useState<InviteConfig[]>([]);
  const [queries, setQueries] = useState<SupportQuery[]>([]);
  const [rsvpCounts, setRsvpCounts] = useState<Record<string, { responses: number; guests: number }>>({});
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_APP_SETTINGS);
  const [dataSource, setDataSource] = useState<'firestore' | 'local'>('local');
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [userSearch, setUserSearch] = useState('');
  const [userFilter, setUserFilter] = useState<'all' | 'admins' | 'users' | 'blocked'>('all');
  const [inviteSearch, setInviteSearch] = useState('');
  const [inviteFilter, setInviteFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [querySearch, setQuerySearch] = useState('');
  const [queryFilter, setQueryFilter] = useState<'all' | 'open' | 'resolved'>('all');
  const [toast, setToast] = useState<{ message: string; tone: 'success' | 'error' } | null>(null);

  const notify = (message: string, tone: 'success' | 'error' = 'success') => {
    setToast({ message, tone });
    window.setTimeout(() => setToast(null), 3200);
  };

  useEffect(() => {
    document.title = 'Admin Panel — InviteCraft';
  }, []);

  const loadDashboard = async () => {
    setLoading(true);
    try {
      const [userRes, inviteRes, loadedSettings, queryRes] = await Promise.all([
        fetchAllUsers(),
        fetchAllInvitesAdmin(),
        fetchAppSettings(),
        fetchSupportQueries(),
      ]);
      setUsers(userRes.users);
      setInvites(inviteRes.invites);
      setQueries(queryRes.queries);
      setDataSource(userRes.source === 'firestore' || inviteRes.source === 'firestore' ? 'firestore' : 'local');
      setSettings(loadedSettings);

      const counts: Record<string, { responses: number; guests: number }> = {};
      await Promise.all(
        inviteRes.invites.map(async (inv) => {
          const r = await fetchRsvpsForInvite(inv.slug);
          const guests = r.records
            .filter((rec) => rec.status === 'attending')
            .reduce((sum, rec) => sum + (Number(rec.guestCount) || 1), 0);
          counts[inv.slug] = { responses: r.records.length, guests };
        })
      );
      setRsvpCounts(counts);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAdmin) {
      loadDashboard();
    } else if (!authLoading) {
      setLoading(false);
    }
  }, [isAdmin, authLoading]);

  const stats = useMemo(() => {
    const published = invites.filter((i) => i.status === 'published').length;
    const drafts = invites.length - published;
    const admins = users.filter((u) => u.role === 'admin' || u.role === 'super-admin').length;
    const blocked = users.filter((u) => u.status === 'blocked').length;
    const totalResponses = Object.values(rsvpCounts).reduce((s, c) => s + c.responses, 0);
    const totalGuests = Object.values(rsvpCounts).reduce((s, c) => s + c.guests, 0);
    return {
      totalUsers: users.length,
      admins,
      blocked,
      totalInvites: invites.length,
      published,
      drafts,
      totalResponses,
      totalGuests,
    };
  }, [users, invites, rsvpCounts]);

  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      if (userFilter === 'admins' && u.role === 'user') return false;
      if (userFilter === 'users' && u.role !== 'user') return false;
      if (userFilter === 'blocked' && u.status !== 'blocked') return false;
      if (!userSearch.trim()) return true;
      const q = userSearch.toLowerCase();
      return (
        u.displayName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q)
      );
    });
  }, [users, userSearch, userFilter]);

  const filteredInvites = useMemo(() => {
    return invites.filter((inv) => {
      if (inviteFilter !== 'all' && inv.status !== inviteFilter) return false;
      if (!inviteSearch.trim()) return true;
      const q = inviteSearch.toLowerCase();
      return (
        inv.content.honorees.toLowerCase().includes(q) ||
        inv.slug.toLowerCase().includes(q) ||
        (inv.ownerEmail ?? '').toLowerCase().includes(q)
      );
    });
  }, [invites, inviteSearch, inviteFilter]);

  const openQueryCount = useMemo(
    () => queries.filter((q) => q.status === 'open').length,
    [queries]
  );

  const filteredQueries = useMemo(() => {
    return queries.filter((q) => {
      if (queryFilter !== 'all' && q.status !== queryFilter) return false;
      if (!querySearch.trim()) return true;
      const term = querySearch.toLowerCase();
      return (
        q.name.toLowerCase().includes(term) ||
        q.email.toLowerCase().includes(term) ||
        q.subject.toLowerCase().includes(term) ||
        q.message.toLowerCase().includes(term)
      );
    });
  }, [queries, querySearch, queryFilter]);

  const handleToggleQueryStatus = async (q: SupportQuery) => {
    const next = q.status === 'open' ? 'resolved' : 'open';
    setBusyAction(q.id);
    try {
      await updateSupportQueryStatus(q.id, next);
      setQueries((prev) => prev.map((item) => (item.id === q.id ? { ...item, status: next } : item)));
      notify(`Marked query as ${next}.`);
    } finally {
      setBusyAction(null);
    }
  };

  const handleDeleteQuery = async (id: string) => {
    if (!window.confirm('Delete this support query?')) return;
    setBusyAction(id);
    try {
      setQueries((prev) => prev.filter((item) => item.id !== id));
      await deleteSupportQuery(id);
      notify('Support query deleted.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleToggleRole = async (account: UserAccount) => {
    const nextRole = account.role === 'admin' ? 'user' : 'admin';
    setBusyAction(account.uid);
    try {
      const updated = await updateUserRole(account, nextRole);
      setUsers((prev) => prev.map((u) => (u.uid === updated.uid ? updated : u)));
      notify(`${account.displayName} is now ${nextRole === 'admin' ? 'an Admin' : 'a regular User'}.`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not update role.', 'error');
    } finally {
      setBusyAction(null);
    }
  };

  const handleToggleStatus = async (account: UserAccount) => {
    const nextStatus = account.status === 'blocked' ? 'active' : 'blocked';
    setBusyAction(account.uid);
    try {
      const updated = await updateUserStatus(account, nextStatus);
      setUsers((prev) => prev.map((u) => (u.uid === updated.uid ? updated : u)));
      notify(`${account.displayName} has been ${nextStatus === 'blocked' ? 'blocked' : 'unblocked'}.`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not update status.', 'error');
    } finally {
      setBusyAction(null);
    }
  };

  const handleToggleInviteStatus = async (inv: InviteConfig) => {
    setBusyAction(inv.slug);
    try {
      if (inv.status === 'published') {
        const next: InviteConfig = { ...inv, status: 'draft', updatedAt: new Date().toISOString() };
        upsertLocalInvite(next);
        setInvites((prev) => prev.map((i) => (i.slug === inv.slug ? next : i)));
        notify(`Moved "/i/${inv.slug}" to Draft.`);
      } else {
        const res = await publishInvite(inv);
        setInvites((prev) => prev.map((i) => (i.slug === inv.slug ? res.invite : i)));
        notify(`Published "/i/${inv.slug}".`);
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not update invite status.', 'error');
    } finally {
      setBusyAction(null);
    }
  };

  const handleDeleteInvite = async (inv: InviteConfig) => {
    if (!window.confirm(`Delete invitation "/i/${inv.slug}" permanently?`)) return;
    setBusyAction(inv.slug);
    try {
      setInvites((prev) => prev.filter((i) => i.slug !== inv.slug));
      await deletePublishedInvite(inv.slug, inv.status);
      notify(`Deleted "/i/${inv.slug}".`);
    } finally {
      setBusyAction(null);
    }
  };

  const handleExportRsvps = async (slug: string) => {
    const res = await fetchRsvpsForInvite(slug);
    exportRsvpsToCsv(slug, res.records);
    notify(`Exported RSVPs for /i/${slug}.`);
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyAction('settings');
    try {
      const res = await saveAppSettings(
        {
          announcementEnabled: settings.announcementEnabled,
          announcementMessage: settings.announcementMessage.trim(),
          maintenanceMode: settings.maintenanceMode,
          allowNewInvitations: settings.allowNewInvitations,
          supportEmail: settings.supportEmail.trim() || SUPPORT_EMAIL,
          supportWhatsApp: settings.supportWhatsApp.trim() || SUPPORT_WHATSAPP_NUMBER,
        },
        user?.email ?? undefined
      );
      setSettings(res.settings);
      notify(
        res.remoteSaved
          ? 'Platform settings saved to cloud and device.'
          : 'Platform settings saved locally.'
      );
    } finally {
      setBusyAction(null);
    }
  };

  if (authLoading) {
    return (
      <main className="flex min-h-[100dvh] items-center justify-center bg-slate-50">
        <Loader2 className="h-7 w-7 animate-spin text-slate-900" />
      </main>
    );
  }

  // Signed-out guard
  if (!user) {
    return (
      <main className="flex min-h-[100dvh] items-center justify-center bg-slate-50 px-4 py-10">
        <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm space-y-5">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-900 text-amber-300">
            <Shield className="h-7 w-7" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Admin Panel</h1>
            <p className="mt-2 text-sm text-slate-600">
              Sign in with an authorized Google admin account to manage users, invitations, and
              platform settings.
            </p>
          </div>
          <button
            type="button"
            onClick={async () => {
              try {
                await loginWithGoogle();
              } catch (err) {
                notify(err instanceof Error ? err.message : 'Sign-in failed.', 'error');
              }
            }}
            className="w-full min-h-[48px] inline-flex items-center justify-center gap-3 rounded-xl border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-900 shadow-sm hover:bg-slate-50"
          >
            <GoogleIcon className="h-5 w-5" />
            Continue with Google
          </button>
          <Link to="/" className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Home
          </Link>
        </div>
      </main>
    );
  }

  // Non-admin Access Denied guard
  if (!isAdmin) {
    return (
      <main className="flex min-h-[100dvh] items-center justify-center bg-slate-50 px-4 py-10">
        <div className="w-full max-w-md rounded-3xl border border-rose-200 bg-white p-8 text-center shadow-sm space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-100 text-rose-600">
            <Lock className="h-7 w-7" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">Admin Access Required</h1>
          <p className="text-sm text-slate-600 leading-relaxed break-all">
            Your account (<strong>{user.email}</strong>) does not have administrator privileges.
            Contact a Super Admin to request access.
          </p>
          <Link
            to="/"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-slate-900 px-6 text-sm font-semibold text-white hover:bg-slate-800"
          >
            <ArrowLeft className="h-4 w-4" /> Return to Home
          </Link>
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-[100dvh] bg-slate-50 text-slate-900 overflow-x-hidden flex flex-col">
      {/* Top Admin Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 sm:px-6 lg:px-8 py-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to="/"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100"
              aria-label="Back to Home"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="truncate text-base sm:text-lg font-bold text-slate-900">
                  Admin Panel
                </h1>
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-800">
                  <ShieldCheck className="h-3 w-3" /> Super Admin
                </span>
              </div>
              <p className="truncate text-[11px] text-slate-500">
                {user.email} • Source: {dataSource === 'firestore' ? 'Cloud Firestore' : 'Local Storage'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={loadDashboard}
            disabled={loading}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </div>

        {/* Navigation Tabs */}
        <nav className="mx-auto flex max-w-7xl gap-1 overflow-x-auto no-scrollbar px-4 sm:px-6 lg:px-8 border-t border-slate-100">
          {(
            [
              { id: 'overview', label: 'Overview', icon: LayoutDashboard },
              { id: 'users', label: `Users (${users.length})`, icon: Users },
              { id: 'invitations', label: `Invitations (${invites.length})`, icon: FileText },
              {
                id: 'queries',
                label: openQueryCount > 0 ? `Queries (${openQueryCount} open)` : `Queries (${queries.length})`,
                icon: MessageSquare,
              },
              { id: 'settings', label: 'Settings', icon: Settings },
            ] as { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[]
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex min-h-[46px] shrink-0 items-center gap-2 border-b-2 px-4 text-xs sm:text-sm font-semibold transition ${
                  active
                    ? 'border-slate-900 text-slate-900'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-7 w-7 animate-spin text-slate-700" />
          </div>
        ) : (
          <>
            {/* ================= OVERVIEW TAB ================= */}
            {tab === 'overview' && (
              <div className="space-y-6 animate-fade-up">
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                  <AdminStatCard label="Registered Users" value={stats.totalUsers} sub={`${stats.admins} admins • ${stats.blocked} blocked`} icon={Users} tone="bg-sky-50 text-sky-700" />
                  <AdminStatCard label="Total Invitations" value={stats.totalInvites} sub={`${stats.published} published • ${stats.drafts} drafts`} icon={FileText} tone="bg-violet-50 text-violet-700" />
                  <AdminStatCard label="RSVP Responses" value={stats.totalResponses} sub="Across all events" icon={CheckCircle2} tone="bg-emerald-50 text-emerald-700" />
                  <AdminStatCard label="Attending Guests" value={stats.totalGuests} sub="Confirmed headcount" icon={UserCheck} tone="bg-amber-50 text-amber-700" />
                </div>

                {/* Protected Default Super Admins Card */}
                <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-3">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-5 w-5 text-amber-600" />
                    <h2 className="text-base font-bold text-slate-900">
                      Protected Default Super Admins
                    </h2>
                  </div>
                  <p className="text-xs text-slate-600">
                    These accounts always retain full administrative access and cannot be demoted or
                    blocked from the panel.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {DEFAULT_ADMIN_EMAILS.map((email) => (
                      <span
                        key={email}
                        className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3.5 py-1.5 text-xs font-semibold text-amber-900 break-all"
                      >
                        <Shield className="h-3.5 w-3.5 shrink-0" />
                        {email}
                      </span>
                    ))}
                  </div>
                </section>

                {/* Quick Invitation Snapshot */}
                <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-base font-bold text-slate-900">Recent Invitations</h2>
                    <button
                      type="button"
                      onClick={() => setTab('invitations')}
                      className="text-xs font-semibold text-slate-600 hover:text-slate-900"
                    >
                      View all →
                    </button>
                  </div>
                  {invites.length === 0 ? (
                    <p className="text-sm text-slate-500">No invitations found.</p>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {invites.slice(0, 5).map((inv) => {
                        const c = rsvpCounts[inv.slug] ?? { responses: 0, guests: 0 };
                        return (
                          <div
                            key={inv.slug}
                            className="flex flex-wrap items-center justify-between gap-3 py-3"
                          >
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-slate-900">
                                {inv.content.honorees || inv.slug}
                              </p>
                              <p className="text-xs text-slate-500">
                                {EVENT_TYPE_LABELS[inv.eventType]} • {c.responses} RSVPs ({c.guests} guests)
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                                  inv.status === 'published'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-amber-100 text-amber-800'
                                }`}
                              >
                                {inv.status}
                              </span>
                              <Link
                                to={`/i/${inv.slug}`}
                                className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                              >
                                Open <ExternalLink className="h-3 w-3" />
                              </Link>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              </div>
            )}

            {/* ================= USERS MANAGEMENT TAB ================= */}
            {tab === 'users' && (
              <div className="space-y-4 animate-fade-up">
                <div className="flex flex-col sm:flex-row gap-3">
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="search"
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      placeholder="Search users by name or email..."
                      className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white pl-9 pr-3 text-sm"
                    />
                  </div>
                  <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
                    {(['all', 'admins', 'users', 'blocked'] as const).map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setUserFilter(f)}
                        className={`min-h-[44px] rounded-xl px-3.5 text-xs font-semibold capitalize shrink-0 transition ${
                          userFilter === f
                            ? 'bg-slate-900 text-white'
                            : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                </div>

                {filteredUsers.length === 0 ? (
                  <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
                    No matching users found. Users appear automatically after signing in with Google.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {filteredUsers.map((account) => {
                      const protectedSuper = isDefaultAdminEmail(account.email);
                      const inviteCount = invites.filter(
                        (i) =>
                          i.ownerUid === account.uid ||
                          (i.ownerEmail && i.ownerEmail.toLowerCase() === account.email.toLowerCase())
                      ).length;

                      return (
                        <article
                          key={account.uid}
                          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              {account.photoURL ? (
                                <img
                                  src={account.photoURL}
                                  alt={account.displayName}
                                  className="h-11 w-11 rounded-full border border-slate-200 object-cover shrink-0"
                                  referrerPolicy="no-referrer"
                                />
                              ) : (
                                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-slate-900 text-sm font-bold text-white">
                                  {(account.displayName || account.email).slice(0, 1).toUpperCase()}
                                </div>
                              )}
                              <div className="min-w-0">
                                <h3 className="truncate text-sm font-bold text-slate-900">
                                  {account.displayName}
                                </h3>
                                <p className="truncate text-xs text-slate-500">{account.email}</p>
                              </div>
                            </div>

                            <div className="flex flex-col items-end gap-1 shrink-0">
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                                  account.role === 'super-admin'
                                    ? 'bg-amber-100 text-amber-900'
                                    : account.role === 'admin'
                                      ? 'bg-sky-100 text-sky-900'
                                      : 'bg-slate-100 text-slate-700'
                                }`}
                              >
                                {account.role === 'super-admin' ? 'Super Admin' : account.role}
                              </span>
                              {account.status === 'blocked' && (
                                <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-rose-700">
                                  Blocked
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="flex flex-wrap gap-3 text-[11px] text-slate-500">
                            <span>Invites: <strong className="text-slate-800">{inviteCount}</strong></span>
                            <span>Last active: {new Date(account.lastLoginAt).toLocaleDateString()}</span>
                          </div>

                          {protectedSuper ? (
                            <p className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-[11px] font-medium text-amber-900">
                              Protected Default Super Admin
                            </p>
                          ) : (
                            <div className="grid grid-cols-2 gap-2 pt-1">
                              <button
                                type="button"
                                disabled={busyAction === account.uid}
                                onClick={() => handleToggleRole(account)}
                                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50"
                              >
                                <Shield className="h-3.5 w-3.5" />
                                {account.role === 'admin' ? 'Remove Admin' : 'Make Admin'}
                              </button>
                              <button
                                type="button"
                                disabled={busyAction === account.uid}
                                onClick={() => handleToggleStatus(account)}
                                className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border text-xs font-semibold transition disabled:opacity-50 ${
                                  account.status === 'blocked'
                                    ? 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                                    : 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                                }`}
                              >
                                <Ban className="h-3.5 w-3.5" />
                                {account.status === 'blocked' ? 'Unblock' : 'Block User'}
                              </button>
                            </div>
                          )}
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* ================= INVITATIONS MANAGEMENT TAB ================= */}
            {tab === 'invitations' && (
              <div className="space-y-4 animate-fade-up">
                <div className="flex flex-col sm:flex-row gap-3">
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="search"
                      value={inviteSearch}
                      onChange={(e) => setInviteSearch(e.target.value)}
                      placeholder="Search by honoree, slug, or owner email..."
                      className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white pl-9 pr-3 text-sm"
                    />
                  </div>
                  <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
                    {(['all', 'published', 'draft'] as const).map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setInviteFilter(f)}
                        className={`min-h-[44px] rounded-xl px-3.5 text-xs font-semibold capitalize shrink-0 transition ${
                          inviteFilter === f
                            ? 'bg-slate-900 text-white'
                            : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                </div>

                {filteredInvites.length === 0 ? (
                  <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
                    No matching invitations found.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {filteredInvites.map((inv) => {
                      const preset = THEME_PRESETS[inv.themeId] ?? THEME_PRESETS['royal-wedding'];
                      const c = rsvpCounts[inv.slug] ?? { responses: 0, guests: 0 };
                      return (
                        <article
                          key={inv.slug}
                          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                                {EVENT_TYPE_LABELS[inv.eventType]} • {preset.name}
                              </p>
                              <h3 className="mt-0.5 text-base font-bold text-slate-900 break-words">
                                {inv.content.honorees || inv.slug}
                              </h3>
                              <p className="mt-0.5 text-xs font-mono text-slate-400 break-all">
                                /i/{inv.slug}
                              </p>
                            </div>
                            <span
                              className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                                inv.status === 'published'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {inv.status}
                            </span>
                          </div>

                          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
                            <span>Date: {formatEventDate(inv.content.date)}</span>
                            <span>RSVPs: {c.responses} ({c.guests} attending)</span>
                            {inv.ownerEmail && <span className="break-all">Owner: {inv.ownerEmail}</span>}
                          </div>

                          <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
                            <Link
                              to={`/edit/${inv.slug}`}
                              className="inline-flex min-h-[38px] items-center rounded-lg bg-slate-900 px-3 text-xs font-semibold text-white hover:bg-slate-800"
                            >
                              Edit
                            </Link>
                            <Link
                              to={`/i/${inv.slug}`}
                              className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-slate-300 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                            >
                              Preview <ExternalLink className="h-3 w-3" />
                            </Link>
                            <Link
                              to={`/rsvp/${inv.slug}`}
                              className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-slate-300 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                            >
                              <Users className="h-3 w-3" /> RSVPs
                            </Link>
                            <button
                              type="button"
                              onClick={() => handleExportRsvps(inv.slug)}
                              className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-slate-300 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                            >
                              <Download className="h-3 w-3" /> CSV
                            </button>
                            <button
                              type="button"
                              disabled={busyAction === inv.slug}
                              onClick={() => handleToggleInviteStatus(inv)}
                              className="inline-flex min-h-[38px] items-center rounded-lg border border-amber-300 bg-amber-50 px-3 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50"
                            >
                              {inv.status === 'published' ? 'Unpublish' : 'Publish'}
                            </button>
                            <button
                              type="button"
                              disabled={busyAction === inv.slug}
                              onClick={() => handleDeleteInvite(inv)}
                              className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50 ml-auto"
                            >
                              <Trash2 className="h-3.5 w-3.5" /> Delete
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* ================= SUPPORT QUERIES TAB ================= */}
            {tab === 'queries' && (
              <div className="space-y-4 animate-fade-up">
                <div className="flex flex-col sm:flex-row gap-3">
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="search"
                      value={querySearch}
                      onChange={(e) => setQuerySearch(e.target.value)}
                      placeholder="Search queries by name, email, subject, or message..."
                      className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white pl-9 pr-3 text-sm"
                    />
                  </div>
                  <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
                    {(['all', 'open', 'resolved'] as const).map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setQueryFilter(f)}
                        className={`min-h-[44px] rounded-xl px-3.5 text-xs font-semibold capitalize shrink-0 transition ${
                          queryFilter === f
                            ? 'bg-slate-900 text-white'
                            : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                </div>

                {filteredQueries.length === 0 ? (
                  <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
                    No support queries found yet. Messages submitted from{' '}
                    <Link to="/help" className="underline">
                      /help
                    </Link>{' '}
                    appear here.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {filteredQueries.map((q) => {
                      const cleanPhone = (q.phone ?? '').replace(/\D/g, '');
                      const waReply =
                        cleanPhone.length >= 10
                          ? `https://wa.me/${cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone}?text=${encodeURIComponent(
                              `Hi ${q.name}, replying to your InviteCraft query: "${q.subject}"`
                            )}`
                          : null;

                      return (
                        <article
                          key={q.id}
                          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <h3 className="text-base font-bold text-slate-900 break-words">
                                {q.subject}
                              </h3>
                              <p className="mt-0.5 text-xs text-slate-600 break-all">
                                {q.name} • {q.email}
                                {q.phone ? ` • ${q.phone}` : ''}
                              </p>
                              <p className="mt-0.5 text-[11px] text-slate-400">
                                {new Date(q.createdAt).toLocaleString()}
                              </p>
                            </div>
                            <span
                              className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                                q.status === 'open'
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-emerald-100 text-emerald-800'
                              }`}
                            >
                              {q.status}
                            </span>
                          </div>

                          <p className="rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-3 text-sm text-slate-700 leading-relaxed whitespace-pre-wrap break-words">
                            {q.message}
                          </p>

                          <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
                            <a
                              href={`mailto:${q.email}?subject=${encodeURIComponent(`Re: ${q.subject}`)}`}
                              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                            >
                              <Mail className="h-3.5 w-3.5" /> Reply Email
                            </a>
                            {waReply && (
                              <a
                                href={waReply}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-emerald-700"
                              >
                                <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                              </a>
                            )}
                            <button
                              type="button"
                              disabled={busyAction === q.id}
                              onClick={() => handleToggleQueryStatus(q)}
                              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              {q.status === 'open' ? 'Mark Resolved' : 'Reopen'}
                            </button>
                            <button
                              type="button"
                              disabled={busyAction === q.id}
                              onClick={() => handleDeleteQuery(q.id)}
                              className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50 ml-auto"
                            >
                              <Trash2 className="h-3.5 w-3.5" /> Delete
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* ================= PLATFORM SETTINGS TAB ================= */}
            {tab === 'settings' && (
              <form
                onSubmit={handleSaveSettings}
                className="max-w-2xl rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-6 animate-fade-up"
              >
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Platform Settings</h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Controls apply site-wide (synced via Firestore `appConfig/settings`).
                  </p>
                </div>

                <label className="flex min-h-[48px] items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 cursor-pointer">
                  <div>
                    <span className="block text-sm font-bold text-slate-900">
                      Site-Wide Announcement Banner
                    </span>
                    <span className="text-xs text-slate-500">
                      Displays a slim announcement bar at the top of the Home Hub.
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.announcementEnabled}
                    onChange={(e) =>
                      setSettings((s) => ({ ...s, announcementEnabled: e.target.checked }))
                    }
                    className="h-5 w-5 accent-slate-900 shrink-0"
                  />
                </label>

                {settings.announcementEnabled && (
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                      Announcement Message
                    </label>
                    <input
                      type="text"
                      value={settings.announcementMessage}
                      onChange={(e) =>
                        setSettings((s) => ({ ...s, announcementMessage: e.target.value }))
                      }
                      placeholder="e.g., New interactive Envelope & Curtain designs are now live!"
                      className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm"
                    />
                  </div>
                )}

                <label className="flex min-h-[48px] items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 cursor-pointer">
                  <div>
                    <span className="block text-sm font-bold text-slate-900">
                      Allow Non-Admin Users to Create Invitations
                    </span>
                    <span className="text-xs text-slate-500">
                      Admins can always create and edit invitations regardless of this toggle.
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.allowNewInvitations}
                    onChange={(e) =>
                      setSettings((s) => ({ ...s, allowNewInvitations: e.target.checked }))
                    }
                    className="h-5 w-5 accent-slate-900 shrink-0"
                  />
                </label>

                <label className="flex min-h-[48px] items-center justify-between gap-4 rounded-2xl border border-amber-200 bg-amber-50/70 p-4 cursor-pointer">
                  <div>
                    <span className="block text-sm font-bold text-amber-950">
                      Maintenance Mode
                    </span>
                    <span className="text-xs text-amber-800">
                      Temporarily restricts Builder Studio access to Admins only. Guest invites stay live.
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.maintenanceMode}
                    onChange={(e) =>
                      setSettings((s) => ({ ...s, maintenanceMode: e.target.checked }))
                    }
                    className="h-5 w-5 accent-amber-600 shrink-0"
                  />
                </label>

                {/* Support Contact Info */}
                <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5 space-y-4">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Support Contact Info</h3>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Updates Email Support and WhatsApp Support live on the Help &amp; Support page
                      and Home footer.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                        <Mail className="h-3.5 w-3.5 text-sky-600" />
                        Email Support
                      </label>
                      <input
                        type="email"
                        required
                        value={settings.supportEmail}
                        onChange={(e) =>
                          setSettings((s) => ({ ...s, supportEmail: e.target.value }))
                        }
                        placeholder={SUPPORT_EMAIL}
                        className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm"
                      />
                    </div>

                    <div>
                      <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                        <MessageCircle className="h-3.5 w-3.5 text-emerald-600" />
                        WhatsApp Support Number
                      </label>
                      <input
                        type="tel"
                        required
                        value={settings.supportWhatsApp}
                        onChange={(e) =>
                          setSettings((s) => ({ ...s, supportWhatsApp: e.target.value }))
                        }
                        placeholder={SUPPORT_WHATSAPP_NUMBER}
                        className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm"
                      />
                      <p className="mt-1 text-[11px] text-slate-500">
                        Enter a 10-digit Indian number or include country code (e.g., +91 8625823199).
                      </p>
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={busyAction === 'settings'}
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-slate-900 px-6 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
                >
                  {busyAction === 'settings' ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  Save Platform Settings
                </button>
              </form>
            )}
          </>
        )}
      </main>

      <footer className="py-6 text-center">
        <BrandWatermark />
      </footer>

      {toast && (
        <div
          role="status"
          className={`fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-full px-5 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-xl ${
            toast.tone === 'error' ? 'bg-rose-600' : 'bg-emerald-600'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}

function AdminStatCard({
  label,
  value,
  sub,
  icon: Icon,
  tone,
}: {
  label: string;
  value: number;
  sub: string;
  icon: React.ComponentType<{ className?: string }>;
  tone: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm">
      <div className={`mb-2.5 inline-flex h-10 w-10 items-center justify-center rounded-xl ${tone}`}>
        <Icon className="h-5 w-5" />
      </div>
      <p className="text-2xl sm:text-3xl font-bold tabular-nums text-slate-900">{value}</p>
      <p className="mt-0.5 text-xs font-semibold text-slate-700">{label}</p>
      <p className="mt-0.5 text-[11px] text-slate-400">{sub}</p>
    </div>
  );
}
