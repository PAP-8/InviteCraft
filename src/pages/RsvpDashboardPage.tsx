import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Download,
  KeyRound,
  Loader2,
  Search,
  Trash2,
  Users,
  XCircle,
} from 'lucide-react';
import { BrandWatermark } from '../components/BrandWatermark';
import { useAuth } from '../services/AuthContext';
import {
  deleteRsvpRecord,
  fetchInviteBySlug,
  fetchRsvpsForInvite,
} from '../services/inviteService';
import type { InviteConfig, RsvpRecord, RsvpStatus } from '../types/invite';
import { exportRsvpsToCsv } from '../utils/csv';

/**
 * Host RSVP Dashboard (`/rsvp/:slug`).
 * Protected by optional Firebase Auth login OR the invite's editKey passcode.
 * Displays response counts, headcount totals, dietary breakdown, search/filter,
 * individual wish cards, and formula-safe CSV export.
 */
export function RsvpDashboardPage() {
  const { slug = '' } = useParams<{ slug: string }>();
  const { user, isConfigured } = useAuth();

  const [invite, setInvite] = useState<InviteConfig | null>(null);
  const [rsvps, setRsvps] = useState<RsvpRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [source, setSource] = useState<'firestore' | 'local'>('local');
  const [unlocked, setUnlocked] = useState(false);
  const [keyInput, setKeyInput] = useState('');
  const [keyError, setKeyError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | RsvpStatus>('all');

  useEffect(() => {
    document.title = invite?.content.honorees
      ? `${invite.content.honorees} — RSVPs | InviteCraft`
      : 'RSVP Dashboard — InviteCraft';
  }, [invite?.content.honorees]);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      const found = await fetchInviteBySlug(slug, false);
      if (!active) return;
      if (found) {
        setInvite(found.invite);
        // Unlock automatically if signed into Firebase Auth or running purely locally with known key bypass in session.
        if (user || !isConfigured) {
          setUnlocked(true);
        }
      }
      const list = await fetchRsvpsForInvite(slug);
      if (!active) return;
      setRsvps(list.records);
      setSource(list.source);
      setLoading(false);
    }
    load();
    return () => {
      active = false;
    };
  }, [slug, user, isConfigured]);

  const summary = useMemo(() => {
    const attendingRows = rsvps.filter((r) => r.status === 'attending');
    const maybeRows = rsvps.filter((r) => r.status === 'maybe');
    const declinedRows = rsvps.filter((r) => r.status === 'declined');
    const totalGuests = attendingRows.reduce((sum, r) => sum + (Number(r.guestCount) || 1), 0);
    const dietary: Record<string, number> = {};
    attendingRows.forEach((r) => {
      const key = r.dietaryPreference || 'No Restriction';
      dietary[key] = (dietary[key] ?? 0) + (Number(r.guestCount) || 1);
    });
    return {
      totalResponses: rsvps.length,
      attendingResponses: attendingRows.length,
      maybeResponses: maybeRows.length,
      declinedResponses: declinedRows.length,
      totalGuests,
      dietary,
    };
  }, [rsvps]);

  const filtered = useMemo(() => {
    return rsvps.filter((r) => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        r.name.toLowerCase().includes(q) ||
        (r.wish ?? '').toLowerCase().includes(q) ||
        (r.dietaryPreference ?? '').toLowerCase().includes(q)
      );
    });
  }, [rsvps, search, statusFilter]);

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (!invite) return;
    if (keyInput.trim() === invite.editKey) {
      setUnlocked(true);
      setKeyError(null);
    } else {
      setKeyError('Incorrect edit key. Check the Theme tab in Builder Studio.');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Remove this RSVP response?')) return;
    await deleteRsvpRecord(slug, id);
    setRsvps((prev) => prev.filter((r) => r.id !== id));
  };

  if (loading) {
    return (
      <main className="flex min-h-[100dvh] items-center justify-center bg-slate-50">
        <Loader2 className="h-7 w-7 animate-spin text-slate-900" />
      </main>
    );
  }

  if (invite && !unlocked && !user) {
    return (
      <main className="flex min-h-[100dvh] items-center justify-center bg-slate-50 px-4">
        <form
          onSubmit={handleUnlock}
          className="w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-7 shadow-sm space-y-4"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-900 text-amber-300">
            <KeyRound className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Protected RSVP Dashboard</h1>
            <p className="mt-1 text-sm text-slate-600">
              Enter the host edit key for <strong>{invite.content.honorees}</strong> to view responses.
            </p>
          </div>
          <input
            type="password"
            value={keyInput}
            onChange={(e) => setKeyInput(e.target.value)}
            placeholder="Enter edit key"
            className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 text-sm"
          />
          {keyError && <p className="text-xs font-medium text-rose-600">{keyError}</p>}
          <button
            type="submit"
            className="w-full min-h-[44px] rounded-xl bg-slate-900 text-sm font-semibold text-white hover:bg-slate-800"
          >
            Unlock Dashboard
          </button>
          <Link
            to={`/edit/${slug}`}
            className="block text-center text-xs font-semibold text-slate-500 hover:text-slate-800"
          >
            Back to Studio
          </Link>
        </form>
      </main>
    );
  }

  return (
    <div className="min-h-[100dvh] bg-slate-50 text-slate-900 overflow-x-hidden">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to={invite ? `/edit/${invite.slug}` : '/'}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100"
              aria-label="Back"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div className="min-w-0">
              <h1 className="truncate text-lg sm:text-xl font-bold">
                {invite?.content.honorees || slug} — RSVPs
              </h1>
              <p className="text-xs text-slate-500">
                Source: {source === 'firestore' ? 'Cloud Firestore' : 'Local Storage'}
                {user && invite?.editKey ? ` • Edit key: ${invite.editKey}` : ''}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={rsvps.length === 0}
            onClick={() => exportRsvpsToCsv(slug, rsvps)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-slate-900 px-4 text-xs sm:text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
          >
            <Download className="h-4 w-4" /> Export CSV
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {/* Summary Cards */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <StatCard label="Total Guests (Yes)" value={summary.totalGuests} icon={Users} accent="bg-emerald-50 text-emerald-700" />
          <StatCard label="Attending" value={summary.attendingResponses} icon={CheckCircle2} accent="bg-sky-50 text-sky-700" />
          <StatCard label="Maybe" value={summary.maybeResponses} icon={Clock} accent="bg-amber-50 text-amber-700" />
          <StatCard label="Declined" value={summary.declinedResponses} icon={XCircle} accent="bg-rose-50 text-rose-700" />
        </section>

        {/* Dietary Breakdown */}
        {Object.keys(summary.dietary).length > 0 && (
          <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
              Dietary Breakdown (Attending Guests)
            </h2>
            <div className="flex flex-wrap gap-2">
              {Object.entries(summary.dietary).map(([pref, count]) => (
                <span
                  key={pref}
                  className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3.5 py-1.5 text-xs font-semibold text-slate-800"
                >
                  {pref}: <strong className="text-slate-900">{count}</strong>
                </span>
              ))}
            </div>
          </section>
        )}

        {/* Filter Bar */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search guest name, wish, or meal preference..."
              className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white pl-9 pr-3 text-sm"
            />
          </div>
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
            {(['all', 'attending', 'maybe', 'declined'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`min-h-[44px] rounded-xl px-3.5 text-xs font-semibold capitalize shrink-0 transition ${
                  statusFilter === status
                    ? 'bg-slate-900 text-white'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        {/* Response List */}
        {filtered.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <p className="text-sm font-semibold text-slate-700">No RSVPs match your filter yet.</p>
            <p className="mt-1 text-xs text-slate-500">
              Share <Link to={`/i/${slug}`} className="underline">/i/{slug}</Link> with guests to start collecting responses.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filtered.map((r) => (
              <article
                key={r.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-bold text-slate-900 break-words">{r.name}</h3>
                    <p className="text-xs text-slate-500">
                      {new Date(r.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span
                      className={`rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ${
                        r.status === 'attending'
                          ? 'bg-emerald-100 text-emerald-800'
                          : r.status === 'maybe'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {r.status}
                    </span>
                    <button
                      type="button"
                      aria-label={`Delete RSVP from ${r.name}`}
                      onClick={() => handleDelete(r.id)}
                      className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 text-xs text-slate-600">
                  {r.status !== 'declined' && (
                    <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-medium">
                      Guests: {r.guestCount}
                    </span>
                  )}
                  {r.dietaryPreference && r.status !== 'declined' && (
                    <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-medium">
                      Meal: {r.dietaryPreference}
                    </span>
                  )}
                  {r.email && <span className="break-all">{r.email}</span>}
                  {r.phone && <span>{r.phone}</span>}
                </div>

                {r.wish && (
                  <p className="rounded-xl bg-slate-50 border border-slate-100 px-3.5 py-2.5 text-sm italic text-slate-700 break-words">
                    “{r.wish}”
                  </p>
                )}
              </article>
            ))}
          </div>
        )}
      </main>
      <footer className="py-6 text-center">
        <BrandWatermark />
      </footer>
    </div>
  );
}

function StatCard({
  label,
  value,
  icon: Icon,
  accent,
}: {
  label: string;
  value: number;
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm">
      <div className={`mb-2 inline-flex h-10 w-10 items-center justify-center rounded-xl ${accent}`}>
        <Icon className="h-5 w-5" />
      </div>
      <p className="text-2xl sm:text-3xl font-bold tabular-nums text-slate-900">{value}</p>
      <p className="mt-0.5 text-xs font-medium text-slate-500">{label}</p>
    </div>
  );
}
