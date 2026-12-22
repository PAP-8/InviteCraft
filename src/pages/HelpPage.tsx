import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  HelpCircle,
  Loader2,
  Mail,
  MessageCircle,
  Send,
} from 'lucide-react';
import { BrandWatermark } from '../components/BrandWatermark';
import { fetchAppSettings } from '../services/adminService';
import { useAuth } from '../services/AuthContext';
import {
  SUPPORT_EMAIL,
  SUPPORT_WHATSAPP_NUMBER,
  buildSupportWhatsAppLink,
  formatSupportWhatsApp,
  submitSupportQuery,
} from '../services/supportService';

const FAQS = [
  {
    q: 'Do my guests need to sign in to view the invitation or RSVP?',
    a: 'No! Only hosts need to sign in with Google to create or edit invitations. Published guest links (/i/your-slug) and the RSVP form work for everyone without login.',
  },
  {
    q: 'Can I edit my invitation after publishing it?',
    a: 'Yes! Open it from Your Invitations → Edit in Studio, make your changes, and click Publish again. Keep the same URL slug so existing guest RSVPs stay connected.',
  },
  {
    q: 'Are unpublished drafts visible to other people?',
    a: 'No. Drafts are strictly private to you and site admins until you publish them.',
  },
  {
    q: 'How do I download my invitation as an image or PDF?',
    a: 'Inside Builder Studio, use the PNG and PDF buttons on the preview bar (or inside the URL tab and the Publish & Share popup) to save a 1080×1350 poster or print-ready A4 PDF.',
  },
  {
    q: 'How do I check my URL before publishing?',
    a: 'Open the URL tab inside Builder Studio and type your Custom URL Slug. InviteCraft checks Firestore live and shows ✓ Available or ✕ Already taken.',
  },
];

/**
 * Public Help & Support page (`/help`).
 * Offers direct Email and WhatsApp contact cards, a built-in query form that
 * sends tickets straight to the Admin Panel, and a quick FAQ section.
 */
export function HelpPage() {
  const { user } = useAuth();
  const [name, setName] = useState(user?.displayName ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedMode, setSubmittedMode] = useState<'firestore' | 'local' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [supportEmail, setSupportEmail] = useState(SUPPORT_EMAIL);
  const [supportWhatsApp, setSupportWhatsApp] = useState(SUPPORT_WHATSAPP_NUMBER);

  useEffect(() => {
    document.title = 'Help & Support — InviteCraft';
    fetchAppSettings()
      .then((settings) => {
        if (settings.supportEmail?.trim()) setSupportEmail(settings.supportEmail.trim());
        if (settings.supportWhatsApp?.trim()) setSupportWhatsApp(settings.supportWhatsApp.trim());
      })
      .catch(() => {});
  }, []);

  const whatsappDisplay = formatSupportWhatsApp(supportWhatsApp);
  const whatsappLink = buildSupportWhatsAppLink(supportWhatsApp);

  useEffect(() => {
    if (user?.displayName && !name) setName(user.displayName);
    if (user?.email && !email) setEmail(user.email);
  }, [user, name, email]);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(supportEmail);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      // Ignore clipboard failure.
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim() || !email.trim() || !message.trim()) {
      setError('Please fill in your name, email, and query message.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await submitSupportQuery({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        subject: subject.trim() || 'General Question',
        message: message.trim(),
        userUid: user?.uid,
      });
      setSubmittedMode(res.mode);
      setSubject('');
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send your query. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[100dvh] bg-slate-50 text-slate-900 overflow-x-hidden flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8 py-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to="/"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100"
              aria-label="Back to Home"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div className="min-w-0">
              <h1 className="truncate text-base sm:text-lg font-bold text-slate-900">
                Help &amp; Support
              </h1>
              <p className="text-[11px] text-slate-500">InviteCraft Assistance</p>
            </div>
          </div>

          <Link
            to="/studio"
            className="inline-flex min-h-[44px] items-center rounded-full bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800 transition"
          >
            Open Studio
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-10">
        {/* Intro */}
        <section className="text-center max-w-2xl mx-auto animate-fade-up">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-900 text-amber-300 shadow-sm">
            <HelpCircle className="h-6 w-6" />
          </div>
          <h2 className="text-[clamp(1.75rem,4.5vw,2.75rem)] font-bold tracking-tight font-playfair">
            How can we help you?
          </h2>
          <p className="mt-2 text-sm sm:text-base text-slate-600">
            Reach out directly via Email or WhatsApp, or send your question below — our admin team
            will review it right away.
          </p>
        </section>

        {/* Direct Contact Cards */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-fade-up anim-delay-150">
          <div className="card-lift rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sky-50 text-sky-700">
              <Mail className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Email Support</h3>
              <p className="mt-1 text-sm font-mono text-slate-700 break-all">{supportEmail}</p>
              <p className="mt-1 text-xs text-slate-500">
                Best for detailed questions, feedback, or feature requests.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <a
                href={`mailto:${supportEmail}?subject=${encodeURIComponent('InviteCraft Help Request')}`}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800"
              >
                <Mail className="h-4 w-4" /> Send Email
              </a>
              <button
                type="button"
                onClick={handleCopyEmail}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                {copiedEmail ? (
                  <Check className="h-4 w-4 text-emerald-600" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
                {copiedEmail ? 'Copied!' : 'Copy'}
              </button>
            </div>
          </div>

          <div className="card-lift rounded-3xl border border-emerald-200 bg-emerald-50/40 p-6 shadow-sm space-y-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-600 text-white">
              <MessageCircle className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">WhatsApp Support</h3>
              <p className="mt-1 text-sm font-mono font-semibold text-emerald-900">
                {whatsappDisplay}
              </p>
              <p className="mt-1 text-xs text-slate-600">
                Fastest way to get help with publishing, custom designs, or RSVPs.
              </p>
            </div>
            <a
              href={whatsappLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-emerald-600 px-5 text-xs font-semibold text-white hover:bg-emerald-700 transition"
            >
              <MessageCircle className="h-4 w-4" /> Chat on WhatsApp
            </a>
          </div>
        </section>

        {/* Built-in Query Submission Form */}
        <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm animate-fade-up anim-delay-225">
          <h3 className="text-lg sm:text-xl font-bold text-slate-900">Submit a Query</h3>
          <p className="mt-1 text-xs sm:text-sm text-slate-500">
            Your message goes directly to our Admin Panel inbox so we can respond promptly.
          </p>

          {submittedMode ? (
            <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center space-y-3 animate-fade-up">
              <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
              <h4 className="text-base font-bold text-emerald-950">Query Received!</h4>
              <p className="text-xs sm:text-sm text-emerald-800">
                Thank you for reaching out. Our team can now see your query in the Admin Panel
                {submittedMode === 'local' ? ' (saved locally in offline mode)' : ''}.
              </p>
              <button
                type="button"
                onClick={() => setSubmittedMode(null)}
                className="inline-flex min-h-[44px] items-center rounded-full border border-emerald-400 bg-white px-5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
              >
                Send Another Query
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                    Your Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your full name"
                    className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                    WhatsApp / Phone (Optional)
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="10-digit number"
                    className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                    Subject
                  </label>
                  <input
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="e.g., Issue with publishing invite"
                    className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                  Your Query *
                </label>
                <textarea
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Describe your question or issue in detail..."
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>

              {error && (
                <p className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-slate-900 px-6 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60 transition"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                {submitting ? 'Sending...' : 'Submit Query'}
              </button>
            </form>
          )}
        </section>

        {/* FAQ Accordion */}
        <section className="space-y-3">
          <h3 className="text-lg sm:text-xl font-bold text-slate-900">
            Frequently Asked Questions
          </h3>
          <div className="space-y-2.5">
            {FAQS.map((faq, idx) => {
              const open = openFaq === idx;
              return (
                <div
                  key={faq.q}
                  className="rounded-2xl border border-slate-200 bg-white overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(open ? null : idx)}
                    className="flex min-h-[52px] w-full items-center justify-between gap-3 px-5 py-3 text-left text-sm font-semibold text-slate-900 hover:bg-slate-50"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${
                        open ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {open && (
                    <p className="border-t border-slate-100 px-5 py-3.5 text-sm text-slate-600 leading-relaxed">
                      {faq.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white py-6 text-center">
        <BrandWatermark />
      </footer>
    </div>
  );
}
