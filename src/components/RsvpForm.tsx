import React, { useState } from 'react';
import { CheckCircle2, Heart, Loader2, Users } from 'lucide-react';
import type { InviteConfig, RsvpStatus } from '../types/invite';
import { submitRsvp } from '../services/inviteService';

interface RsvpFormProps {
  invite: InviteConfig;
  primaryColor: string;
  accentColor: string;
  isPreview?: boolean;
  isDark?: boolean;
}

const DIETARY_OPTIONS = [
  'No Restriction',
  'Vegetarian',
  'Vegan',
  'Jain',
  'Gluten-Free',
  'Halal',
  'Nut Allergy',
];

/**
 * Interactive guest RSVP form writing to Firestore (`invitations/{slug}/rsvps`)
 * with automatic offline localStorage fallback. Disabled writes in studio preview
 * mode show instant feedback without polluting guest response lists.
 */
export function RsvpForm({
  invite,
  primaryColor,
  accentColor,
  isPreview = false,
  isDark = false,
}: RsvpFormProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [status, setStatus] = useState<RsvpStatus>('attending');
  const [guestCount, setGuestCount] = useState(1);
  const [dietaryPreference, setDietaryPreference] = useState('No Restriction');
  const [wish, setWish] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedMode, setSubmittedMode] = useState<'firestore' | 'local' | 'preview' | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError('Please enter your name to RSVP.');
      return;
    }

    if (isPreview) {
      setSubmittedMode('preview');
      return;
    }

    setSubmitting(true);
    try {
      const res = await submitRsvp(invite.slug, {
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        guestCount: status === 'declined' ? 1 : Math.max(1, Math.min(20, guestCount)),
        dietaryPreference,
        status,
        wish: wish.trim(),
      });
      setSubmittedMode(res.mode);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save your RSVP. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedMode) {
    return (
      <div
        className="rounded-3xl border p-6 sm:p-8 text-center animate-fade-up"
        style={{
          borderColor: `${accentColor}66`,
          backgroundColor: isDark ? 'rgba(255,255,255,0.07)' : 'rgba(255,255,255,0.85)',
        }}
      >
        <div
          className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full"
          style={{ backgroundColor: `${primaryColor}18`, color: primaryColor }}
        >
          <CheckCircle2 className="h-6 w-6" />
        </div>
        <h4 className="text-lg font-semibold" style={{ color: primaryColor }}>
          {status === 'declined' ? 'Thank You for Letting Us Know' : 'Your RSVP Is Confirmed!'}
        </h4>
        <p className="mt-2 text-sm opacity-75">
          {submittedMode === 'preview'
            ? 'Preview mode: no database entry was created.'
            : `We’ve recorded your response for ${name}. ${
                status === 'attending' ? 'Can’t wait to celebrate together!' : 'You’ll be missed in spirit.'
              }`}
        </p>
        <button
          type="button"
          onClick={() => {
            setSubmittedMode(null);
            setName('');
            setWish('');
          }}
          className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-full border px-5 text-sm font-medium transition hover:opacity-85"
          style={{ borderColor: primaryColor, color: primaryColor }}
        >
          Send Another Response
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-3xl border p-5 sm:p-7 space-y-4 text-left backdrop-blur-sm"
      style={{
        borderColor: `${accentColor}55`,
        backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.82)',
      }}
    >
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5 opacity-80">
          Your Full Name *
        </label>
        <input
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g., Anika Sharma"
          className="w-full min-h-[44px] rounded-xl border border-slate-300/90 bg-white px-3.5 text-sm text-slate-900 focus:outline-none focus:ring-2"
          style={{ ['--tw-ring-color' as string]: accentColor }}
        />
      </div>

      <div>
        <span className="block text-xs font-semibold uppercase tracking-wider mb-1.5 opacity-80">
          Will You Attend?
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {(
            [
              { id: 'attending', label: 'Joyfully Attending' },
              { id: 'maybe', label: 'Maybe' },
              { id: 'declined', label: 'Sending Regrets' },
            ] as { id: RsvpStatus; label: string }[]
          ).map((option) => {
            const active = status === option.id;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => setStatus(option.id)}
                className="min-h-[44px] rounded-xl border px-3 text-xs sm:text-sm font-semibold transition"
                style={{
                  backgroundColor: active
                    ? primaryColor
                    : isDark
                      ? 'rgba(255,255,255,0.08)'
                      : 'rgba(255,255,255,0.9)',
                  borderColor: active
                    ? primaryColor
                    : isDark
                      ? 'rgba(255,255,255,0.22)'
                      : '#cbd5e1',
                  color: active ? (isDark ? '#0F1117' : '#ffffff') : isDark ? '#F3EFE6' : '#334155',
                }}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      {status !== 'declined' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider mb-1.5 opacity-80">
              <Users className="h-3.5 w-3.5" /> Guest Count
            </label>
            <input
              type="number"
              min={1}
              max={20}
              value={guestCount}
              onChange={(e) => setGuestCount(Math.max(1, Math.min(20, Number(e.target.value) || 1)))}
              className="w-full min-h-[44px] rounded-xl border border-slate-300/90 bg-white px-3.5 text-sm text-slate-900 focus:outline-none focus:ring-2"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5 opacity-80">
              Meal / Dietary Preference
            </label>
            <select
              value={dietaryPreference}
              onChange={(e) => setDietaryPreference(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-slate-300/90 bg-white px-3 text-sm text-slate-900 focus:outline-none focus:ring-2"
            >
              {DIETARY_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5 opacity-80">
            Email (Optional)
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full min-h-[44px] rounded-xl border border-slate-300/90 bg-white px-3.5 text-sm text-slate-900 focus:outline-none focus:ring-2"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5 opacity-80">
            Phone (Optional)
          </label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91 98xxx xxxxx"
            className="w-full min-h-[44px] rounded-xl border border-slate-300/90 bg-white px-3.5 text-sm text-slate-900 focus:outline-none focus:ring-2"
          />
        </div>
      </div>

      <div>
        <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider mb-1.5 opacity-80">
          <Heart className="h-3.5 w-3.5" /> Wish or Note for the Hosts
        </label>
        <textarea
          rows={3}
          value={wish}
          onChange={(e) => setWish(e.target.value)}
          placeholder="Leave a blessing, song request, or arrival note..."
          className="w-full rounded-xl border border-slate-300/90 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2"
        />
      </div>

      {error && (
        <p className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 border border-rose-200">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-full px-6 text-sm font-semibold shadow-sm transition hover:opacity-90 disabled:opacity-60"
        style={{ backgroundColor: primaryColor, color: isDark ? '#0F1117' : '#ffffff' }}
      >
        {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
        {isPreview ? 'Test RSVP Submission' : 'Confirm RSVP'}
      </button>
    </form>
  );
}
