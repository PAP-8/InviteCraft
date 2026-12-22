import { useEffect, useState } from 'react';
import { Loader2, LogOut, ShieldCheck } from 'lucide-react';
import { useAuth } from '../services/AuthContext';

export function GoogleIcon({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.52 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.58-5.17 3.58-8.83z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.94-2.9l-3.88-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.27v3.11A12 12 0 0 0 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.3a7.2 7.2 0 0 1 0-4.6V6.59H1.27a12 12 0 0 0 0 10.82l4.01-3.11z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.59l4.01 3.11C6.23 6.86 8.88 4.75 12 4.75z"
      />
    </svg>
  );
}

interface HostAuthModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  onAuthenticated?: () => void;
}

/**
 * Google-only Firebase Authentication modal.
 * Required before creating, editing, duplicating, or importing invitations.
 */
export function HostAuthModal({
  open,
  onClose,
  title = 'Sign in with Google',
  description = 'Sign in with your Google account to create, edit, and publish invitations.',
  onAuthenticated,
}: HostAuthModalProps) {
  const { isConfigured, user, loginWithGoogle, logout } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleGoogleSignIn = async () => {
    setError(null);
    setBusy(true);
    try {
      const signedInUser = await loginWithGoogle();
      if (signedInUser) {
        onClose();
        onAuthenticated?.();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-900 shadow-sm">
            <GoogleIcon className="h-6 w-6" />
          </div>
          <h2 className="text-lg font-bold text-slate-900">{user ? 'Your Account' : title}</h2>
          <p className="mt-1 text-xs text-slate-500 leading-relaxed">
            {user ? 'You are signed in with Google.' : description}
          </p>
        </div>

        {!isConfigured ? (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900 leading-relaxed">
            Firebase environment variables are not configured in <code>.env</code>. Add your
            Firebase config and enable <strong>Google</strong> under Authentication → Sign-in
            method to sign in.
          </div>
        ) : user ? (
          <div className="space-y-4">
            <div className="flex items-center gap-3 rounded-2xl bg-emerald-50 border border-emerald-200 p-3">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'Google user'}
                  className="h-10 w-10 rounded-full border border-emerald-200 object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <ShieldCheck className="h-8 w-8 shrink-0 text-emerald-600" />
              )}
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-slate-900">
                  {user.displayName || 'Signed-in Host'}
                </p>
                <p className="truncate text-xs text-emerald-800">{user.email}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={async () => {
                await logout();
                onClose();
              }}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition"
            >
              <LogOut className="h-4 w-4" /> Sign Out
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {error && (
              <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-medium text-rose-700 leading-relaxed">
                {error}
              </p>
            )}
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={busy}
              className="w-full min-h-[48px] inline-flex items-center justify-center gap-3 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-900 shadow-sm transition hover:bg-slate-50 hover:border-slate-400 active:scale-[0.99] disabled:opacity-60"
            >
              {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <GoogleIcon className="h-5 w-5" />}
              {busy ? 'Opening Google...' : 'Continue with Google'}
            </button>
            <p className="text-center text-[11px] text-slate-400">
              Only Google sign-in is supported. Guests do not need to sign in to view invites or RSVP.
            </p>
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          className="mt-3 w-full min-h-[44px] rounded-xl text-xs font-semibold text-slate-500 hover:bg-slate-100"
        >
          Close
        </button>
      </div>
    </div>
  );
}
