import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarPlus, Loader2, Lock, Share2 } from 'lucide-react';
import { InvitationView } from '../components/InvitationView';
import { useAuth } from '../services/AuthContext';
import { fetchInviteBySlug } from '../services/inviteService';
import type { InviteConfig } from '../types/invite';
import { downloadInviteIcs } from '../utils/calendar';
import { buildGuestShareUrl, buildWhatsAppShareUrl } from '../utils/slug';

/**
 * Public, distraction-free guest invitation route (`/i/:slug`).
 * - Published invitations are visible to everyone without signing in.
 * - Unpublished drafts remain strictly private to the owner and Admins
 *   (demo sample previews remain viewable for exploration).
 */
export function GuestInvitePage() {
  const { slug } = useParams<{ slug: string }>();
  const { user, isAdmin, loading: authLoading } = useAuth();
  const [invite, setInvite] = useState<InviteConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!slug) {
        setNotFound(true);
        setLoading(false);
        return;
      }
      setLoading(true);
      const res = await fetchInviteBySlug(slug, true);
      if (!active) return;
      if (res) {
        setInvite(res.invite);
        document.title = res.invite.content.honorees
          ? `${res.invite.content.honorees} — ${res.invite.content.title}`
          : res.invite.content.title || 'InviteCraft Invitation';
      } else {
        setNotFound(true);
      }
      setLoading(false);
    }
    load();
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading || authLoading) {
    return (
      <main className="flex min-h-[100dvh] items-center justify-center bg-slate-50 px-4">
        <div className="flex flex-col items-center gap-3 text-slate-600">
          <Loader2 className="h-7 w-7 animate-spin text-slate-900" />
          <p className="text-sm font-medium">Opening invitation...</p>
        </div>
      </main>
    );
  }

  const isSample = Boolean(invite?.id.startsWith('sample-'));
  const isOwner = Boolean(
    invite && user && ((invite.ownerUid && invite.ownerUid === user.uid) || (invite.ownerEmail && user.email && invite.ownerEmail.toLowerCase() === user.email.toLowerCase()))
  );
  const isPrivateDraft = Boolean(invite && invite.status === 'draft' && !isSample && !isOwner && !isAdmin);

  if (isPrivateDraft) {
    return (
      <main className="flex min-h-[100dvh] items-center justify-center bg-slate-50 px-4">
        <div className="w-full max-w-md rounded-3xl border border-amber-200 bg-white p-8 text-center shadow-sm space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">Invitation Not Published Yet</h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            This invitation is still a private draft. Please ask the host to publish it before
            opening the link.
          </p>
          <div className="pt-2 flex flex-col sm:flex-row gap-2.5 justify-center">
            <Link
              to="/"
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-slate-900 px-5 text-sm font-semibold text-white hover:bg-slate-800"
            >
              <ArrowLeft className="h-4 w-4" /> Go Home
            </Link>
          </div>
        </div>
      </main>
    );
  }

  if (notFound || !invite) {
    return (
      <main className="flex min-h-[100dvh] items-center justify-center bg-slate-50 px-4">
        <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-2xl font-bold text-slate-900">Invitation Not Found</h1>
          <p className="mt-2 text-sm text-slate-600">
            We couldn’t find a published invitation at{' '}
            <code className="rounded bg-slate-100 px-1.5 py-0.5">/i/{slug}</code>. It may still be
            an unpublished draft.
          </p>
          <div className="mt-6 flex flex-col sm:flex-row gap-2.5 justify-center">
            <Link
              to="/"
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-slate-900 px-5 text-sm font-semibold text-white hover:bg-slate-800"
            >
              <ArrowLeft className="h-4 w-4" /> Go Home
            </Link>
            <Link
              to="/studio"
              className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-slate-300 px-5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
            >
              Create One in Studio
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <div className="relative min-h-[100dvh] w-full overflow-x-hidden">
      {/* Slim private draft banner when owner/admin previews their own unpublished draft */}
      {invite.status === 'draft' && !isSample && (
        <div className="bg-amber-400 px-4 py-2 text-center text-xs font-semibold text-slate-950">
          Draft Preview — only visible to you until you publish it in Studio.
        </div>
      )}

      {/* Subtle floating quick-share action pill respecting mobile safe-area notches */}
      <div className="fixed top-[max(0.75rem,env(safe-area-inset-top))] right-[max(0.75rem,env(safe-area-inset-right))] z-40 flex items-center gap-2">
        <button
          type="button"
          onClick={() => downloadInviteIcs(invite, buildGuestShareUrl(invite.slug))}
          title="Add to Calendar (.ics)"
          aria-label="Add to Calendar"
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-black/10 bg-white/85 text-slate-800 shadow-sm backdrop-blur-md hover:bg-white"
        >
          <CalendarPlus className="h-4 w-4" />
        </button>
        <a
          href={buildWhatsAppShareUrl(invite)}
          target="_blank"
          rel="noopener noreferrer"
          title="Share on WhatsApp"
          aria-label="Share on WhatsApp"
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-black/10 bg-white/85 text-emerald-700 shadow-sm backdrop-blur-md hover:bg-white"
        >
          <Share2 className="h-4 w-4" />
        </a>
      </div>

      <InvitationView invite={invite} />
    </div>
  );
}
