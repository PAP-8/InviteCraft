import { useEffect, useRef, useState } from 'react';
import {
  CalendarPlus,
  Clock,
  ExternalLink,
  Gift,
  MapPin,
  Music,
  Palette,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  BACKGROUND_PATTERNS,
  EVENT_TYPE_LABELS,
  FOCAL_POINT_CLASS,
  FONT_PAIRINGS,
  THEME_PRESETS,
  isDarkHex,
} from '../data/themes';
import type { ImageAsset, InviteConfig, LayoutId } from '../types/invite';
import { downloadInviteIcs, formatEventDate, formatEventTime } from '../utils/calendar';
import { buildGuestShareUrl } from '../utils/slug';
import { safeExternalUrl } from '../utils/validation';
import { BrandWatermark } from './BrandWatermark';
import { ConfettiOverlay } from './ConfettiOverlay';
import { CountdownTimer } from './CountdownTimer';
import { EventDetailsSection } from './EventDetailsSection';
import { OrnamentDivider } from './OrnamentDivider';
import { RsvpForm } from './RsvpForm';

interface InvitationViewProps {
  invite: InviteConfig;
  /** Preview mode keeps RSVP submissions non-persistent and suppresses fixed viewport height. */
  isPreview?: boolean;
  /** Optional simulated container class used by the Studio device frame toggle. */
  className?: string;
}

/**
 * Pure, distraction-free invitation renderer shared identically between the
 * Builder Studio live preview and the public `/i/:slug` guest view so what
 * hosts design in the studio matches what guests see on their phones.
 */
export function InvitationView({ invite, isPreview = false, className = '' }: InvitationViewProps) {
  const { content, media, sections, style, themeId } = invite;
  const font = FONT_PAIRINGS[style.fontPairing] ?? FONT_PAIRINGS['royal-serif'];
  const patternMeta = BACKGROUND_PATTERNS.find((p) => p.id === style.pattern);
  const mapsUrl = safeExternalUrl(content.googleMapsUrl);
  const registryUrl = safeExternalUrl(sections.giftNote.registryUrl);
  const musicUrl = safeExternalUrl(style.musicUrl);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [lightboxImage, setLightboxImage] = useState<ImageAsset | null>(null);
  const [calendarToast, setCalendarToast] = useState<string | null>(null);
  const [envelopeOpened, setEnvelopeOpened] = useState(false);

  // Shared open/closed state for all interactive tap-to-reveal designs.
  useEffect(() => {
    setEnvelopeOpened(false);
  }, [style.layoutId]);

  // Allow keyboard users to dismiss the gallery lightbox with Escape.
  useEffect(() => {
    if (!lightboxImage) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxImage(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxImage]);

  useEffect(() => {
    if (!style.musicEnabled || !musicUrl) {
      setIsPlaying(false);
      if (audioRef.current) {
        audioRef.current.pause();
      }
    }
  }, [style.musicEnabled, musicUrl]);

  const toggleMusic = async () => {
    if (!audioRef.current) return;
    try {
      if (isPlaying) {
        audioRef.current.pause();
        setIsPlaying(false);
      } else {
        await audioRef.current.play();
        setIsPlaying(true);
      }
    } catch {
      setIsPlaying(false);
    }
  };

  const handleAddToCalendar = () => {
    try {
      downloadInviteIcs(invite, buildGuestShareUrl(invite.slug));
      setCalendarToast('Calendar invite (.ics) downloaded!');
      window.setTimeout(() => setCalendarToast(null), 2600);
    } catch {
      setCalendarToast('Please add a valid event date first.');
      window.setTimeout(() => setCalendarToast(null), 2600);
    }
  };

  const cover = media.coverPhoto;
  const coverFitClass = cover?.fit === 'contain' ? 'object-contain bg-black/5' : 'object-cover';
  const coverFocalClass = FOCAL_POINT_CLASS[cover?.focalPoint ?? 'center'] ?? 'object-center';

  const isRoyal = themeId === 'royal-wedding';
  const isBirthday = themeId === 'vibrant-birthday';
  const isMinimal = themeId === 'classic-minimal';
  const isArched =
    themeId === 'royal-wedding' ||
    themeId === 'sunset-terracotta' ||
    themeId === 'rose-gold-luxe';
  const isDark = isDarkHex(style.backgroundColor);

  const layoutId: LayoutId =
    style.layoutId ?? THEME_PRESETS[themeId]?.style.layoutId ?? 'classic-centered';
  const isEditorialLayout = layoutId === 'editorial-split';
  const isFullBleedLayout = layoutId === 'fullbleed-hero';
  const isMinimalGridLayout = layoutId === 'minimal-grid';
  const isTicketLayout = layoutId === 'ticket-pass';
  const isBentoLayout = layoutId === 'bento-modern';
  const isPolaroidLayout = layoutId === 'polaroid-scrapbook';
  const isMagazineLayout = layoutId === 'magazine-cover';
  const isEnvelopeLayout = layoutId === 'envelope-seal';
  const isTimelineStoryLayout = layoutId === 'timeline-story';
  const isCurtainLayout = layoutId === 'curtain-reveal';
  const isGiftBoxLayout = layoutId === 'gift-box-ribbon';
  const isPassportLayout = layoutId === 'passport-stamp';
  const isVinylLayout = layoutId === 'vinyl-record';
  const isInteractiveRevealLayout =
    isEnvelopeLayout ||
    isCurtainLayout ||
    isGiftBoxLayout ||
    isPassportLayout ||
    isVinylLayout;
  const isCustomHeaderLayout =
    isFullBleedLayout ||
    isMinimalGridLayout ||
    isTicketLayout ||
    isBentoLayout ||
    isPolaroidLayout ||
    isMagazineLayout ||
    isTimelineStoryLayout ||
    isInteractiveRevealLayout;

  // Extract concise day/month tokens for Swiss Poster, Ticket Stub, and Bento date tiles.
  const parsedDate = content.date && /^\d{4}-\d{2}-\d{2}$/.test(content.date)
    ? new Date(
        Number(content.date.slice(0, 4)),
        Number(content.date.slice(5, 7)) - 1,
        Number(content.date.slice(8, 10))
      )
    : null;
  const dayNum = parsedDate ? String(parsedDate.getDate()).padStart(2, '0') : 'TBA';
  const monthShort = parsedDate
    ? parsedDate.toLocaleDateString('en-US', { month: 'short' }).toUpperCase()
    : 'DATE';
  const yearNum = parsedDate ? String(parsedDate.getFullYear()) : '';

  const surfaceBg = isDark ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.75)';
  const cardSurfaceBg = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.70)';
  const buttonTextColor = isDark ? '#0F1117' : '#ffffff';

  const dateDisplay = formatEventDate(content.date);
  const startTimeDisplay = formatEventTime(content.time);
  const endTimeDisplay = formatEventTime(content.endTime);

  const heroGradient =
    isBirthday || themeId === 'lavender-dream'
      ? `linear-gradient(155deg, ${style.backgroundColor} 0%, ${style.accentColor}22 52%, ${style.primaryColor}1A 100%)`
      : themeId === 'ocean-breeze'
        ? `linear-gradient(180deg, ${style.backgroundColor} 0%, ${style.accentColor}18 100%)`
        : themeId === 'midnight-soiree'
          ? `radial-gradient(circle at 50% 0%, ${style.accentColor}20 0%, ${style.backgroundColor} 58%)`
          : undefined;

  return (
    <div
      className={`relative w-full overflow-x-hidden ${isPreview ? 'min-h-full' : 'min-h-[100dvh]'} ${font.bodyClass} ${className}`}
      style={{
        backgroundColor: style.backgroundColor,
        backgroundImage: heroGradient,
        color: style.textColor,
      }}
    >
      {/* Background CSS pattern layer tinted by accent color & overlayIntensity */}
      {patternMeta?.className && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 ${patternMeta.className}`}
          style={{
            color: style.accentColor,
            opacity: Math.max(0, Math.min(0.6, style.overlayIntensity / 100)),
          }}
        />
      )}

      {/* Soft ambient drifting glow orbs for rich depth without external assets */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden z-0">
        <div
          className="absolute -top-24 -left-24 h-72 w-72 rounded-full blur-3xl animate-ambient-drift"
          style={{ backgroundColor: `${style.accentColor}26` }}
        />
        <div
          className="absolute -bottom-28 -right-24 h-80 w-80 rounded-full blur-3xl animate-ambient-drift anim-delay-400"
          style={{ backgroundColor: `${style.primaryColor}1A` }}
        />
      </div>

      {/* Optional subtle confetti animation (enabled by default on Vibrant Birthday) */}
      <ConfettiOverlay
        enabled={style.confettiEnabled}
        primaryColor={style.primaryColor}
        accentColor={style.accentColor}
      />

      {/* Optional background music player */}
      {style.musicEnabled && musicUrl && (
        <>
          <audio ref={audioRef} src={musicUrl} loop preload="none" />
          <button
            type="button"
            onClick={toggleMusic}
            aria-label={isPlaying ? 'Mute background music' : 'Play background music'}
            className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-[max(1rem,env(safe-area-inset-right))] z-40 inline-flex min-h-[44px] items-center gap-2 rounded-full border px-4 text-xs font-semibold shadow-lg backdrop-blur-md transition hover:scale-105"
            style={{
              backgroundColor: 'rgba(255,255,255,0.92)',
              borderColor: `${style.accentColor}88`,
              color: style.primaryColor,
            }}
          >
            {isPlaying ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            <Music className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{isPlaying ? 'Music On' : 'Play Music'}</span>
          </button>
        </>
      )}

      <div
        className={`relative z-20 mx-auto w-full max-w-4xl px-3 sm:px-6 lg:px-8 ${
          isPreview ? 'py-5 sm:py-8' : 'pt-16 sm:pt-12 pb-8 sm:pb-12 lg:py-16'
        }`}
      >
        {/* Outer decorative card frame tailored per structural layout */}
        <article
          className={`w-full overflow-hidden animate-scale-in ${
            isMinimalGridLayout
              ? 'border-2 rounded-none'
              : isBentoLayout
                ? 'border-0 bg-transparent shadow-none'
                : isTicketLayout
                  ? 'rounded-3xl border shadow-xl backdrop-blur-sm'
                  : isFullBleedLayout
                    ? 'rounded-[1.75rem] border shadow-2xl backdrop-blur-sm'
                    : isBirthday
                      ? 'rounded-[2rem] border-2 shadow-xl backdrop-blur-sm'
                      : isEditorialLayout
                        ? 'rounded-2xl border backdrop-blur-sm shadow-sm'
                        : 'rounded-[1.75rem] border backdrop-blur-sm shadow-xl'
          }`}
          style={
            isBentoLayout
              ? undefined
              : {
                  backgroundColor: isMinimal && !isDark ? 'rgba(255,255,255,0.96)' : surfaceBg,
                  borderColor: isMinimalGridLayout
                    ? style.primaryColor
                    : `${style.accentColor}66`,
                }
          }
        >
          {/* ================= LAYOUT 1: CINEMATIC FULL-BLEED HERO ================= */}
          {isFullBleedLayout && (
            <header className="relative w-full overflow-hidden">
              <div
                className="relative flex min-h-[300px] sm:min-h-[360px] flex-col items-center justify-end px-6 py-12 sm:py-16 text-center"
                style={{
                  background: `linear-gradient(155deg, ${style.primaryColor} 0%, ${style.accentColor} 100%)`,
                }}
              >
                {cover && (
                  <>
                    <img
                      src={cover.url}
                      alt={cover.alt || `${content.honorees} cover`}
                      className={`absolute inset-0 h-full w-full ${coverFitClass} ${coverFocalClass}`}
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-black/20"
                    />
                  </>
                )}
                <div className="relative z-10 max-w-2xl text-white">
                  <span className="inline-flex items-center rounded-full border border-white/30 bg-white/15 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.22em] backdrop-blur-sm">
                    {EVENT_TYPE_LABELS[invite.eventType]} Invitation
                  </span>
                  <p className="mt-3 text-xs sm:text-sm font-semibold uppercase tracking-[0.22em] text-white/85">
                    {content.title || 'You Are Invited'}
                  </p>
                  <h1 className={`${font.headingClass} mt-2 text-[clamp(2.25rem,7vw,4.5rem)] font-semibold leading-[1.05] drop-shadow-sm break-words`}>
                    {content.honorees || 'Honoree Names'}
                  </h1>
                  {content.tagline && (
                    <p className={`${font.headingClass} mt-2.5 text-[clamp(1.05rem,2.6vw,1.4rem)] italic text-white/90 break-words`}>
                      {content.tagline}
                    </p>
                  )}
                </div>
              </div>
            </header>
          )}

          {/* ================= LAYOUT 2: SWISS POSTER GRID ================= */}
          {isMinimalGridLayout && (
            <header className="animate-fade-up">
              <div
                className="flex flex-wrap items-center justify-between gap-2 border-b-2 px-5 sm:px-8 py-3 text-[11px] font-bold uppercase tracking-[0.22em]"
                style={{ borderColor: style.primaryColor, color: style.primaryColor }}
              >
                <span>{EVENT_TYPE_LABELS[invite.eventType]}</span>
                <span>{content.title || 'Invitation'}</span>
                <span>{yearNum || 'SAVE THE DATE'}</span>
              </div>
              <div
                className={`grid grid-cols-1 ${
                  cover ? 'md:grid-cols-12' : 'md:grid-cols-12'
                } border-b-2`}
                style={{ borderColor: style.primaryColor }}
              >
                <div
                  className="md:col-span-4 flex flex-col items-center justify-center border-b-2 md:border-b-0 md:border-r-2 p-6 sm:p-8 text-center"
                  style={{ borderColor: style.primaryColor, backgroundColor: `${style.primaryColor}0A` }}
                >
                  <span
                    className={`${font.headingClass} text-[clamp(3.25rem,10vw,5.25rem)] font-bold leading-none tabular-nums`}
                    style={{ color: style.primaryColor }}
                  >
                    {dayNum}
                  </span>
                  <span className="mt-1 text-sm font-bold uppercase tracking-[0.3em]" style={{ color: style.accentColor }}>
                    {monthShort}
                  </span>
                  {startTimeDisplay && (
                    <span className="mt-3 text-xs font-semibold uppercase tracking-widest opacity-75">
                      {startTimeDisplay}
                    </span>
                  )}
                </div>

                <div className="md:col-span-8 p-6 sm:p-10 flex flex-col justify-center text-left">
                  <h1
                    className={`${font.headingClass} text-[clamp(2rem,5.5vw,3.75rem)] font-bold leading-[1.04] tracking-tight break-words`}
                    style={{ color: style.primaryColor }}
                  >
                    {content.honorees || 'Honoree Names'}
                  </h1>
                  {content.tagline && (
                    <p className="mt-3 text-sm sm:text-base font-medium opacity-80 break-words">
                      {content.tagline}
                    </p>
                  )}
                  {content.description && (
                    <p className="mt-4 text-sm leading-relaxed opacity-75 max-w-prose break-words">
                      {content.description}
                    </p>
                  )}
                  {cover && (
                    <div
                      className="mt-6 aspect-[16/9] w-full overflow-hidden border"
                      style={{ borderColor: style.primaryColor }}
                    >
                      <img
                        src={cover.url}
                        alt={cover.alt || `${content.honorees} poster`}
                        className={`h-full w-full ${coverFitClass} ${coverFocalClass}`}
                      />
                    </div>
                  )}
                  <div className="mt-6 flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      onClick={handleAddToCalendar}
                      className="inline-flex min-h-[44px] items-center gap-2 px-5 text-xs font-bold uppercase tracking-wider transition hover:opacity-90"
                      style={{ backgroundColor: style.primaryColor, color: buttonTextColor }}
                    >
                      <CalendarPlus className="h-4 w-4 shrink-0" />
                      Add to Calendar
                    </button>
                    {mapsUrl && (
                      <a
                        href={mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[44px] items-center gap-2 border-2 px-5 text-xs font-bold uppercase tracking-wider transition hover:opacity-80"
                        style={{ borderColor: style.primaryColor, color: style.primaryColor }}
                      >
                        <MapPin className="h-4 w-4 shrink-0" />
                        Map
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </header>
          )}

          {/* ================= LAYOUT 3: VIP TICKET / BOARDING PASS ================= */}
          {isTicketLayout && (
            <header className="relative animate-scale-in">
              <div className="grid grid-cols-1 md:grid-cols-12">
                {/* Main Ticket Body */}
                <div className="md:col-span-8 p-6 sm:p-9 lg:p-10 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-[0.22em]">
                    <span style={{ color: style.primaryColor }}>
                      ★ VIP {EVENT_TYPE_LABELS[invite.eventType]} Pass
                    </span>
                    <span className="opacity-60">ADMIT ONE</span>
                  </div>

                  {cover && (
                    <div
                      className="aspect-[16/9] w-full overflow-hidden rounded-2xl border"
                      style={{ borderColor: `${style.accentColor}55` }}
                    >
                      <img
                        src={cover.url}
                        alt={cover.alt || `${content.honorees} cover`}
                        className={`h-full w-full ${coverFitClass} ${coverFocalClass}`}
                      />
                    </div>
                  )}

                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] opacity-70">
                      {content.title || 'You Are Invited'}
                    </p>
                    <h1
                      className={`${font.headingClass} mt-1.5 text-[clamp(2rem,5.5vw,3.5rem)] font-bold leading-[1.06] break-words`}
                      style={{ color: style.primaryColor }}
                    >
                      {content.honorees || 'Honoree Names'}
                    </h1>
                    {content.tagline && (
                      <p className={`${font.headingClass} mt-2 text-lg italic opacity-85 break-words`}>
                        {content.tagline}
                      </p>
                    )}
                    {content.description && (
                      <p className="mt-3 text-sm leading-relaxed opacity-80 break-words">
                        {content.description}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={handleAddToCalendar}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 text-xs font-bold uppercase tracking-wider shadow-sm transition hover:scale-[1.03]"
                      style={{ backgroundColor: style.primaryColor, color: buttonTextColor }}
                    >
                      <CalendarPlus className="h-4 w-4 shrink-0" />
                      Save Pass (.ics)
                    </button>
                    {mapsUrl && (
                      <a
                        href={mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-full border px-5 text-xs font-bold uppercase tracking-wider transition hover:opacity-80"
                        style={{ borderColor: `${style.primaryColor}88`, color: style.primaryColor }}
                      >
                        <MapPin className="h-4 w-4 shrink-0" />
                        Venue Map
                      </a>
                    )}
                  </div>
                </div>

                {/* Perforated Tear-Line Stub */}
                <div
                  className="relative md:col-span-4 border-t-2 md:border-t-0 md:border-l-2 border-dashed p-6 sm:p-8 flex flex-col items-center justify-between text-center gap-5"
                  style={{
                    borderColor: `${style.accentColor}88`,
                    backgroundColor: isDark ? 'rgba(255,255,255,0.04)' : `${style.primaryColor}09`,
                  }}
                >
                  {/* Ticket side notches on desktop */}
                  <span
                    aria-hidden="true"
                    className="hidden md:block absolute -top-3.5 -left-3.5 h-7 w-7 rounded-full border"
                    style={{
                      backgroundColor: style.backgroundColor,
                      borderColor: `${style.accentColor}55`,
                    }}
                  />
                  <span
                    aria-hidden="true"
                    className="hidden md:block absolute -bottom-3.5 -left-3.5 h-7 w-7 rounded-full border"
                    style={{
                      backgroundColor: style.backgroundColor,
                      borderColor: `${style.accentColor}55`,
                    }}
                  />

                  <div className="space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-[0.25em] opacity-65">
                      Event Date
                    </span>
                    <div
                      className={`${font.headingClass} text-5xl font-bold leading-none tabular-nums`}
                      style={{ color: style.primaryColor }}
                    >
                      {dayNum}
                    </div>
                    <div className="text-xs font-bold uppercase tracking-[0.25em]" style={{ color: style.accentColor }}>
                      {monthShort} {yearNum}
                    </div>
                  </div>

                  <div className="w-full space-y-2 border-y border-dashed py-3 text-xs" style={{ borderColor: `${style.accentColor}55` }}>
                    <p className="font-bold">{startTimeDisplay || 'TBD'}</p>
                    <p className="opacity-75 break-words">{content.venueName || 'Venue TBA'}</p>
                  </div>

                  {/* Decorative Ticket Barcode */}
                  <div className="w-full space-y-1.5" aria-hidden="true">
                    <div className="flex h-10 items-stretch justify-center gap-[3px] px-2">
                      {[2, 1, 3, 1, 2, 2, 1, 3, 1, 1, 2, 3, 1, 2, 1, 3, 2].map((w, i) => (
                        <span
                          key={i}
                          className="h-full rounded-[1px]"
                          style={{
                            width: `${w * 2}px`,
                            backgroundColor: style.primaryColor,
                            opacity: i % 4 === 0 ? 0.9 : 0.65,
                          }}
                        />
                      ))}
                    </div>
                    <p className="font-mono text-[9px] uppercase tracking-[0.25em] opacity-60">
                      #{invite.slug.slice(0, 12)}
                    </p>
                  </div>
                </div>
              </div>
            </header>
          )}

          {/* ================= LAYOUT 4: BENTO SHOWCASE GRID ================= */}
          {isBentoLayout && (
            <header className="grid grid-cols-1 md:grid-cols-12 gap-4 animate-fade-up">
              {/* Primary Hero Tile */}
              <div
                className={`${
                  cover ? 'md:col-span-8' : 'md:col-span-8'
                } rounded-[2rem] border p-6 sm:p-9 flex flex-col justify-between shadow-sm`}
                style={{
                  backgroundColor: surfaceBg,
                  borderColor: `${style.accentColor}55`,
                }}
              >
                <div>
                  <span
                    className="inline-flex items-center rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-[0.18em]"
                    style={{ backgroundColor: `${style.accentColor}24`, color: style.primaryColor }}
                  >
                    {EVENT_TYPE_LABELS[invite.eventType]}
                  </span>
                  <p className="mt-4 text-xs font-semibold uppercase tracking-[0.18em] opacity-70">
                    {content.title || 'You Are Invited'}
                  </p>
                  <h1
                    className={`${font.headingClass} mt-2 text-[clamp(2rem,5.5vw,3.75rem)] font-bold leading-[1.06] break-words`}
                    style={{ color: style.primaryColor }}
                  >
                    {content.honorees || 'Honoree Names'}
                  </h1>
                  {content.tagline && (
                    <p className="mt-2.5 text-sm sm:text-base font-medium opacity-80 break-words">
                      {content.tagline}
                    </p>
                  )}
                  {content.description && (
                    <p className="mt-3 text-sm opacity-75 leading-relaxed break-words">
                      {content.description}
                    </p>
                  )}
                </div>
                <div className="mt-6 flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={handleAddToCalendar}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 text-xs sm:text-sm font-semibold shadow-sm transition hover:scale-[1.03]"
                    style={{ backgroundColor: style.primaryColor, color: buttonTextColor }}
                  >
                    <CalendarPlus className="h-4 w-4 shrink-0" />
                    Add to Calendar
                  </button>
                  {mapsUrl && (
                    <a
                      href={mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-full border px-5 text-xs sm:text-sm font-semibold transition hover:opacity-80"
                      style={{ borderColor: `${style.primaryColor}88`, color: style.primaryColor }}
                    >
                      <MapPin className="h-4 w-4 shrink-0" />
                      Open Map
                    </a>
                  )}
                </div>
              </div>

              {/* Bold Colored Date Calendar Tile */}
              <div
                className="md:col-span-4 rounded-[2rem] p-6 flex flex-col items-center justify-center text-center shadow-md"
                style={{ backgroundColor: style.primaryColor, color: buttonTextColor }}
              >
                <span className="text-[11px] font-bold uppercase tracking-[0.26em] opacity-85">
                  {monthShort} {yearNum}
                </span>
                <span className={`${font.headingClass} my-1 text-6xl sm:text-7xl font-bold leading-none tabular-nums`}>
                  {dayNum}
                </span>
                <span className="mt-2 text-xs font-semibold opacity-90">
                  {startTimeDisplay || 'Time TBA'}
                </span>
              </div>

              {/* Photo Tile (only shown if photo uploaded) */}
              {cover && (
                <div
                  className="md:col-span-5 rounded-[2rem] overflow-hidden border aspect-[4/3] md:aspect-auto md:min-h-[220px] shadow-sm"
                  style={{ borderColor: `${style.accentColor}55` }}
                >
                  <img
                    src={cover.url}
                    alt={cover.alt || `${content.honorees} cover`}
                    className={`h-full w-full ${coverFitClass} ${coverFocalClass}`}
                  />
                </div>
              )}

              {/* Venue Tile */}
              <div
                className={`${
                  cover ? 'md:col-span-7' : 'md:col-span-12'
                } rounded-[2rem] border p-6 flex flex-col justify-center shadow-sm`}
                style={{
                  backgroundColor: surfaceBg,
                  borderColor: `${style.accentColor}55`,
                }}
              >
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em]" style={{ color: style.primaryColor }}>
                  <MapPin className="h-4 w-4" /> Venue
                </div>
                <p className={`${font.headingClass} mt-2 text-2xl font-bold break-words`}>
                  {content.venueName || 'Venue to be announced'}
                </p>
                {content.address && <p className="mt-1 text-sm opacity-75 break-words">{content.address}</p>}
              </div>
            </header>
          )}

          {/* ================= LAYOUT 7: POLAROID SCRAPBOOK ================= */}
          {isPolaroidLayout && (
            <header className="px-5 sm:px-10 pt-10 pb-4 flex flex-col items-center text-center">
              <span
                className="inline-flex items-center rounded-full px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.22em] animate-fade-up"
                style={{ backgroundColor: `${style.accentColor}22`, color: style.primaryColor }}
              >
                {EVENT_TYPE_LABELS[invite.eventType]} Keepsake
              </span>

              {/* Taped tilted Polaroid frame (sways gently, straightens on hover) */}
              <div
                className={`relative mt-8 w-full ${
                  cover ? 'max-w-[340px]' : 'max-w-lg'
                } bg-white p-3.5 sm:p-4 pb-7 shadow-xl border border-black/10 transition duration-500 animate-float-tilt hover:!rotate-0 hover:scale-[1.02]`}
              >
                {/* Decorative masking tape strip */}
                <span
                  aria-hidden="true"
                  className="absolute -top-3.5 left-1/2 -translate-x-1/2 h-7 w-24 rotate-[-2deg] rounded-[2px] border border-amber-200/70 bg-amber-100/80 shadow-sm backdrop-blur-[1px]"
                />
                {cover && (
                  <div className="aspect-[4/5] w-full overflow-hidden bg-slate-100">
                    <img
                      src={cover.url}
                      alt={cover.alt || `${content.honorees} polaroid`}
                      className={`h-full w-full ${coverFitClass} ${coverFocalClass}`}
                    />
                  </div>
                )}
                <div className={`${cover ? 'mt-5' : 'py-5 px-2'} text-slate-900`}>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-500">
                    {content.title || 'You Are Invited'}
                  </p>
                  <h1
                    className={`${font.headingClass} mt-1.5 text-[clamp(1.75rem,5vw,2.75rem)] font-bold leading-tight break-words`}
                    style={{ color: isDark ? '#0F172A' : style.primaryColor }}
                  >
                    {content.honorees || 'Honoree Names'}
                  </h1>
                  {content.tagline && (
                    <p className={`${font.headingClass} mt-2 text-base italic text-slate-600 break-words`}>
                      {content.tagline}
                    </p>
                  )}
                  <p className="mt-3 text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">
                    {monthShort} {dayNum} {yearNum ? `• ${yearNum}` : ''}
                  </p>
                </div>
              </div>

              {content.description && (
                <p className="mt-8 max-w-prose text-sm sm:text-base leading-relaxed opacity-85 break-words animate-fade-up anim-delay-225">
                  {content.description}
                </p>
              )}

              <div className="mt-6 flex flex-wrap justify-center gap-2.5 animate-fade-up anim-delay-300">
                <button
                  type="button"
                  onClick={handleAddToCalendar}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 text-xs sm:text-sm font-semibold shadow-sm transition hover:scale-[1.03]"
                  style={{ backgroundColor: style.primaryColor, color: buttonTextColor }}
                >
                  <CalendarPlus className="h-4 w-4 shrink-0" />
                  Add to Calendar
                </button>
                {mapsUrl && (
                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-full border px-5 text-xs sm:text-sm font-semibold transition hover:opacity-80"
                    style={{ borderColor: `${style.primaryColor}88`, color: style.primaryColor }}
                  >
                    <MapPin className="h-4 w-4 shrink-0" />
                    Open Map
                  </a>
                )}
              </div>
            </header>
          )}

          {/* ================= LAYOUT 8: VOGUE MAGAZINE COVER ================= */}
          {isMagazineLayout && (
            <header className="relative overflow-hidden">
              {/* Bold Editorial Masthead */}
              <div
                className="border-b-4 px-5 sm:px-8 pt-6 pb-4 text-center animate-fade-up"
                style={{ borderColor: style.primaryColor }}
              >
                <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.26em] opacity-70 mb-1">
                  <span>ISSUE NO. 01</span>
                  <span>{yearNum || 'SPECIAL'}</span>
                  <span>{monthShort} {dayNum}</span>
                </div>
                <p
                  className={`${font.headingClass} text-[clamp(2rem,7vw,4rem)] font-bold uppercase tracking-[0.14em] leading-none`}
                  style={{ color: style.primaryColor }}
                >
                  {EVENT_TYPE_LABELS[invite.eventType]}
                </p>
              </div>

              <div
                className={`grid grid-cols-1 ${
                  cover ? 'md:grid-cols-12' : ''
                } gap-6 p-6 sm:p-10 items-center`}
              >
                <div className={`${cover ? 'md:col-span-7' : 'text-center mx-auto max-w-2xl'} space-y-4 animate-slide-in-left`}>
                  <span
                    className="inline-block border-b-2 pb-1 text-xs font-bold uppercase tracking-[0.22em]"
                    style={{ borderColor: style.accentColor, color: style.accentColor }}
                  >
                    {content.title || 'Exclusive Edition'}
                  </span>
                  <h1
                    className={`${font.headingClass} text-[clamp(2.25rem,6vw,4.25rem)] font-bold leading-[1.02] tracking-tight break-words`}
                    style={{ color: style.primaryColor }}
                  >
                    {content.honorees || 'Honoree Names'}
                  </h1>
                  {content.tagline && (
                    <p className={`${font.headingClass} text-lg sm:text-xl italic opacity-85 break-words`}>
                      “{content.tagline}”
                    </p>
                  )}
                  {content.description && (
                    <p className="text-sm leading-relaxed opacity-80 break-words max-w-prose">
                      {content.description}
                    </p>
                  )}
                  <div className={`pt-2 flex flex-wrap gap-2.5 ${cover ? '' : 'justify-center'}`}>
                    <button
                      type="button"
                      onClick={handleAddToCalendar}
                      className="inline-flex min-h-[44px] items-center gap-2 px-5 text-xs font-bold uppercase tracking-widest transition hover:opacity-90"
                      style={{ backgroundColor: style.primaryColor, color: buttonTextColor }}
                    >
                      <CalendarPlus className="h-4 w-4 shrink-0" />
                      Save Date
                    </button>
                    {mapsUrl && (
                      <a
                        href={mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[44px] items-center gap-2 border-2 px-5 text-xs font-bold uppercase tracking-widest transition hover:opacity-80"
                        style={{ borderColor: style.primaryColor, color: style.primaryColor }}
                      >
                        <MapPin className="h-4 w-4 shrink-0" />
                        Venue
                      </a>
                    )}
                  </div>
                </div>

                {cover && (
                  <div className="md:col-span-5 animate-slide-in-right">
                    <div
                      className="group relative aspect-[3/4] w-full overflow-hidden border-2 shadow-lg"
                      style={{ borderColor: style.primaryColor }}
                    >
                      <img
                        src={cover.url}
                        alt={cover.alt || `${content.honorees} magazine cover`}
                        className={`h-full w-full ${coverFitClass} ${coverFocalClass} transition duration-700 group-hover:scale-105`}
                      />
                      <span
                        className="absolute bottom-3 left-3 right-3 px-3 py-1.5 text-center text-[10px] font-bold uppercase tracking-[0.22em] backdrop-blur-sm"
                        style={{ backgroundColor: 'rgba(15,23,42,0.75)', color: '#ffffff' }}
                      >
                        {content.venueName || 'Celebration Edition'}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </header>
          )}

          {/* ================= LAYOUT 9: INTERACTIVE ENVELOPE & WAX SEAL ================= */}
          {isEnvelopeLayout && (
            <header className="px-5 sm:px-10 pt-8 pb-4">
              {!envelopeOpened ? (
                <div className="mx-auto max-w-lg py-6 sm:py-10 text-center space-y-6 animate-scale-in">
                  <p className="text-xs font-semibold uppercase tracking-[0.26em] opacity-70">
                    You have received an invitation
                  </p>
                  <button
                    type="button"
                    onClick={() => setEnvelopeOpened(true)}
                    className="group relative mx-auto block w-full overflow-hidden rounded-2xl border-2 p-8 sm:p-12 shadow-2xl transition duration-500 hover:scale-[1.02] focus:outline-none focus:ring-2"
                    style={{
                      borderColor: `${style.accentColor}99`,
                      backgroundColor: isDark ? '#1a1e29' : '#fdfbf7',
                    }}
                  >
                    {/* Crisp SVG envelope flap lines */}
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 400 220"
                      className="pointer-events-none absolute inset-0 h-full w-full opacity-45"
                      preserveAspectRatio="none"
                    >
                      <path
                        d="M0 0 L200 135 L400 0"
                        fill="none"
                        stroke={style.accentColor}
                        strokeWidth="2"
                      />
                      <path
                        d="M0 220 L150 115 M400 220 L250 115"
                        fill="none"
                        stroke={style.accentColor}
                        strokeWidth="1.5"
                      />
                    </svg>
                    <div className="relative z-10 flex flex-col items-center gap-4">
                      <span
                        className={`${font.headingClass} text-sm uppercase tracking-[0.26em] opacity-75`}
                      >
                        For Our Honored Guests
                      </span>
                      {/* Pulsing Wax Seal Button */}
                      <span
                        className="flex h-20 w-20 items-center justify-center rounded-full border-2 shadow-xl animate-seal-pulse transition duration-300 group-hover:scale-110"
                        style={{
                          backgroundColor: style.primaryColor,
                          borderColor: `${style.accentColor}cc`,
                          color: buttonTextColor,
                        }}
                      >
                        <span className={`${font.headingClass} text-2xl font-bold`}>
                          {content.honorees.slice(0, 1) || 'I'}
                        </span>
                      </span>
                      <span
                        className="text-xs font-bold uppercase tracking-[0.22em]"
                        style={{ color: style.primaryColor }}
                      >
                        Tap Seal to Open
                      </span>
                    </div>
                  </button>
                </div>
              ) : (
                <div className="text-center animate-letter-unfold space-y-4">
                  <button
                    type="button"
                    onClick={() => setEnvelopeOpened(false)}
                    className="inline-flex min-h-[36px] items-center rounded-full border px-3.5 text-[11px] font-semibold uppercase tracking-widest opacity-70 hover:opacity-100 transition"
                    style={{ borderColor: `${style.accentColor}77` }}
                  >
                    Replay Seal Animation
                  </button>

                  {cover && (
                    <div
                      className="mx-auto max-w-[300px] aspect-[4/5] overflow-hidden rounded-t-[999px] rounded-b-xl border shadow-md"
                      style={{ borderColor: `${style.accentColor}88` }}
                    >
                      <img
                        src={cover.url}
                        alt={cover.alt || `${content.honorees} cover`}
                        className={`h-full w-full ${coverFitClass} ${coverFocalClass}`}
                      />
                    </div>
                  )}

                  <p className="text-xs font-semibold uppercase tracking-[0.24em] opacity-70">
                    {content.title || 'You Are Invited'}
                  </p>
                  <h1
                    className={`${font.headingClass} text-[clamp(2rem,6vw,4rem)] font-semibold leading-[1.08] break-words`}
                    style={{ color: style.primaryColor }}
                  >
                    {content.honorees || 'Honoree Names'}
                  </h1>
                  {content.tagline && (
                    <p className={`${font.headingClass} text-lg italic opacity-85 break-words`}>
                      {content.tagline}
                    </p>
                  )}
                  <OrnamentDivider themeId={themeId} color={style.accentColor} />
                  {content.description && (
                    <p className="mx-auto max-w-prose text-sm sm:text-base leading-relaxed opacity-80 break-words">
                      {content.description}
                    </p>
                  )}
                  <div className="pt-2 flex flex-wrap justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={handleAddToCalendar}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 text-xs sm:text-sm font-semibold shadow-sm transition hover:scale-[1.03]"
                      style={{ backgroundColor: style.primaryColor, color: buttonTextColor }}
                    >
                      <CalendarPlus className="h-4 w-4 shrink-0" />
                      Add to Calendar
                    </button>
                    {mapsUrl && (
                      <a
                        href={mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-full border px-5 text-xs sm:text-sm font-semibold transition hover:opacity-80"
                        style={{ borderColor: `${style.primaryColor}88`, color: style.primaryColor }}
                      >
                        <MapPin className="h-4 w-4 shrink-0" />
                        Open Map
                      </a>
                    )}
                  </div>
                </div>
              )}
            </header>
          )}

          {/* ================= LAYOUT 10: STORY SPINE VERTICAL SCROLL ================= */}
          {isTimelineStoryLayout && (
            <header className="relative px-5 sm:px-10 pt-8 pb-4">
              <div className="relative pl-8 sm:pl-11 space-y-6">
                {/* Vertical Spine Rail */}
                <span
                  aria-hidden="true"
                  className="absolute left-2.5 sm:left-3.5 top-2 bottom-2 w-[2px]"
                  style={{ backgroundColor: `${style.accentColor}66` }}
                />

                {/* Chapter 01 */}
                <div className="relative animate-slide-in-right">
                  <span
                    aria-hidden="true"
                    className="absolute -left-[29px] sm:-left-[39px] top-1.5 h-4 w-4 rounded-full border-2 shadow-sm animate-pulse"
                    style={{ backgroundColor: style.primaryColor, borderColor: style.backgroundColor }}
                  />
                  <span className="text-[10px] font-bold uppercase tracking-[0.26em]" style={{ color: style.accentColor }}>
                    01 · The Celebration
                  </span>
                  <h1
                    className={`${font.headingClass} mt-1 text-[clamp(2rem,6vw,3.75rem)] font-bold leading-[1.06] break-words`}
                    style={{ color: style.primaryColor }}
                  >
                    {content.honorees || 'Honoree Names'}
                  </h1>
                  <p className="mt-1 text-xs sm:text-sm font-semibold uppercase tracking-[0.2em] opacity-70">
                    {content.title || 'You Are Invited'}
                  </p>
                </div>

                {/* Chapter 02: Optional Photo */}
                {cover && (
                  <div className="relative animate-slide-in-right anim-delay-150">
                    <span
                      aria-hidden="true"
                      className="absolute -left-[29px] sm:-left-[39px] top-2 h-4 w-4 rounded-full border-2"
                      style={{ backgroundColor: style.accentColor, borderColor: style.backgroundColor }}
                    />
                    <div
                      className="aspect-[16/10] w-full max-w-md overflow-hidden rounded-2xl border shadow-md"
                      style={{ borderColor: `${style.accentColor}66` }}
                    >
                      <img
                        src={cover.url}
                        alt={cover.alt || `${content.honorees} story`}
                        className={`h-full w-full ${coverFitClass} ${coverFocalClass}`}
                      />
                    </div>
                  </div>
                )}

                {/* Chapter 03: Welcome Note */}
                <div className="relative animate-slide-in-right anim-delay-225 space-y-3">
                  <span
                    aria-hidden="true"
                    className="absolute -left-[29px] sm:-left-[39px] top-1.5 h-4 w-4 rounded-full border-2"
                    style={{ backgroundColor: style.primaryColor, borderColor: style.backgroundColor }}
                  />
                  <span className="text-[10px] font-bold uppercase tracking-[0.26em]" style={{ color: style.accentColor }}>
                    02 · Our Message
                  </span>
                  {content.tagline && (
                    <p className={`${font.headingClass} text-xl italic opacity-90 break-words`}>
                      {content.tagline}
                    </p>
                  )}
                  {content.description && (
                    <p className="text-sm sm:text-base leading-relaxed opacity-80 max-w-prose break-words">
                      {content.description}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={handleAddToCalendar}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 text-xs sm:text-sm font-semibold shadow-sm transition hover:scale-[1.03]"
                      style={{ backgroundColor: style.primaryColor, color: buttonTextColor }}
                    >
                      <CalendarPlus className="h-4 w-4 shrink-0" />
                      Add to Calendar
                    </button>
                    {mapsUrl && (
                      <a
                        href={mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-full border px-5 text-xs sm:text-sm font-semibold transition hover:opacity-80"
                        style={{ borderColor: `${style.primaryColor}88`, color: style.primaryColor }}
                      >
                        <MapPin className="h-4 w-4 shrink-0" />
                        Open Map
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </header>
          )}

          {/* ================= LAYOUT 11: VELVET THEATRE CURTAIN REVEAL ================= */}
          {isCurtainLayout && (
            <header className="px-5 sm:px-10 pt-8 pb-4">
              {!envelopeOpened ? (
                <div className="mx-auto max-w-xl py-4 sm:py-8 text-center animate-scale-in">
                  <button
                    type="button"
                    onClick={() => setEnvelopeOpened(true)}
                    className="group relative flex min-h-[290px] sm:min-h-[340px] w-full flex-col items-center justify-center overflow-hidden rounded-3xl border-2 px-6 py-10 shadow-2xl transition duration-500 hover:scale-[1.01] focus:outline-none focus:ring-2"
                    style={{
                      borderColor: `${style.accentColor}AA`,
                      backgroundColor: isDark ? '#0B0D12' : '#1E1118',
                    }}
                  >
                    {/* Left pleated curtain */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 left-0 w-1/2 transition-transform duration-700 group-hover:-translate-x-5"
                      style={{
                        background: `repeating-linear-gradient(90deg, ${style.primaryColor} 0px, ${style.primaryColor} 22px, rgba(0,0,0,0.32) 32px, ${style.primaryColor} 42px)`,
                        borderRight: `2px solid ${style.accentColor}`,
                      }}
                    />
                    {/* Right pleated curtain */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 right-0 w-1/2 transition-transform duration-700 group-hover:translate-x-5"
                      style={{
                        background: `repeating-linear-gradient(90deg, ${style.primaryColor} 0px, ${style.primaryColor} 22px, rgba(0,0,0,0.32) 32px, ${style.primaryColor} 42px)`,
                        borderLeft: `2px solid ${style.accentColor}`,
                      }}
                    />
                    {/* Top stage valance */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute top-0 inset-x-0 h-5 shadow-md"
                      style={{ backgroundColor: style.accentColor, opacity: 0.9 }}
                    />
                    <div className="relative z-10 flex flex-col items-center gap-4 text-white">
                      <span
                        className="rounded-full border px-4 py-1 text-[10px] font-bold uppercase tracking-[0.26em] backdrop-blur-sm"
                        style={{
                          borderColor: `${style.accentColor}BB`,
                          backgroundColor: 'rgba(0,0,0,0.45)',
                        }}
                      >
                        The Grand Reveal
                      </span>
                      <span
                        className={`${font.headingClass} text-3xl sm:text-4xl font-bold drop-shadow-lg`}
                      >
                        {content.honorees || 'You Are Invited'}
                      </span>
                      <span
                        className="inline-flex min-h-[44px] items-center rounded-full px-6 text-xs font-bold uppercase tracking-[0.22em] shadow-xl animate-seal-pulse transition group-hover:scale-105"
                        style={{ backgroundColor: style.accentColor, color: '#0F1117' }}
                      >
                        Part the Curtains
                      </span>
                    </div>
                  </button>
                </div>
              ) : (
                <div className="text-center animate-letter-unfold space-y-4">
                  <button
                    type="button"
                    onClick={() => setEnvelopeOpened(false)}
                    className="inline-flex min-h-[36px] items-center rounded-full border px-3.5 text-[11px] font-semibold uppercase tracking-widest opacity-70 hover:opacity-100 transition"
                    style={{ borderColor: `${style.accentColor}77` }}
                  >
                    Replay Curtain Reveal
                  </button>
                  {cover && (
                    <div
                      className="mx-auto max-w-[300px] aspect-[4/5] overflow-hidden rounded-t-[999px] rounded-b-xl border shadow-md"
                      style={{ borderColor: `${style.accentColor}88` }}
                    >
                      <img
                        src={cover.url}
                        alt={cover.alt || `${content.honorees} cover`}
                        className={`h-full w-full ${coverFitClass} ${coverFocalClass}`}
                      />
                    </div>
                  )}
                  <p className="text-xs font-semibold uppercase tracking-[0.24em] opacity-70">
                    {content.title || 'You Are Invited'}
                  </p>
                  <h1
                    className={`${font.headingClass} text-[clamp(2rem,6vw,4rem)] font-semibold leading-[1.08] break-words`}
                    style={{ color: style.primaryColor }}
                  >
                    {content.honorees || 'Honoree Names'}
                  </h1>
                  {content.tagline && (
                    <p className={`${font.headingClass} text-lg italic opacity-85 break-words`}>
                      {content.tagline}
                    </p>
                  )}
                  <OrnamentDivider themeId={themeId} color={style.accentColor} />
                  {content.description && (
                    <p className="mx-auto max-w-prose text-sm sm:text-base leading-relaxed opacity-80 break-words">
                      {content.description}
                    </p>
                  )}
                  <div className="pt-2 flex flex-wrap justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={handleAddToCalendar}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 text-xs sm:text-sm font-semibold shadow-sm transition hover:scale-[1.03]"
                      style={{ backgroundColor: style.primaryColor, color: buttonTextColor }}
                    >
                      <CalendarPlus className="h-4 w-4 shrink-0" />
                      Add to Calendar
                    </button>
                    {mapsUrl && (
                      <a
                        href={mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-full border px-5 text-xs sm:text-sm font-semibold transition hover:opacity-80"
                        style={{ borderColor: `${style.primaryColor}88`, color: style.primaryColor }}
                      >
                        <MapPin className="h-4 w-4 shrink-0" />
                        Open Map
                      </a>
                    )}
                  </div>
                </div>
              )}
            </header>
          )}

          {/* ================= LAYOUT 12: GIFT BOX & RIBBON UNWRAP ================= */}
          {isGiftBoxLayout && (
            <header className="px-5 sm:px-10 pt-8 pb-4">
              {!envelopeOpened ? (
                <div className="mx-auto max-w-md py-6 sm:py-10 text-center space-y-5 animate-scale-in">
                  <p className="text-xs font-semibold uppercase tracking-[0.26em] opacity-70">
                    A Special Surprise Awaits
                  </p>
                  <button
                    type="button"
                    onClick={() => setEnvelopeOpened(true)}
                    className="group relative mx-auto flex aspect-[5/4] w-full flex-col items-center justify-center rounded-3xl border-2 p-8 shadow-2xl transition duration-500 hover:scale-[1.03] focus:outline-none focus:ring-2 overflow-hidden"
                    style={{
                      borderColor: `${style.accentColor}99`,
                      backgroundColor: isDark ? '#1a1e29' : '#ffffff',
                    }}
                  >
                    {/* Vertical satin ribbon */}
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-10 sm:w-12 opacity-90 transition duration-500 group-hover:scale-x-110"
                      style={{ backgroundColor: style.primaryColor }}
                    />
                    {/* Horizontal satin ribbon */}
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 h-10 sm:h-12 opacity-90 transition duration-500 group-hover:scale-y-110"
                      style={{ backgroundColor: style.primaryColor }}
                    />
                    {/* Center bow emblem */}
                    <div className="relative z-10 flex flex-col items-center gap-3">
                      <span
                        className="flex h-20 w-20 items-center justify-center rounded-full border-4 shadow-xl animate-ribbon-bounce"
                        style={{
                          backgroundColor: style.accentColor,
                          borderColor: isDark ? '#0F1117' : '#ffffff',
                          color: '#ffffff',
                        }}
                      >
                        <Gift className="h-9 w-9" />
                      </span>
                      <span
                        className="rounded-full px-5 py-2 text-xs font-bold uppercase tracking-[0.22em] shadow-md"
                        style={{
                          backgroundColor: isDark ? '#0F1117' : '#ffffff',
                          color: style.primaryColor,
                        }}
                      >
                        Tap to Unwrap Gift
                      </span>
                    </div>
                  </button>
                </div>
              ) : (
                <div className="text-center animate-letter-unfold space-y-4">
                  <button
                    type="button"
                    onClick={() => setEnvelopeOpened(false)}
                    className="inline-flex min-h-[36px] items-center rounded-full border px-3.5 text-[11px] font-semibold uppercase tracking-widest opacity-70 hover:opacity-100 transition"
                    style={{ borderColor: `${style.accentColor}77` }}
                  >
                    Replay Gift Unwrap
                  </button>
                  {cover && (
                    <div
                      className="mx-auto max-w-[300px] aspect-[4/5] overflow-hidden rounded-3xl border shadow-md"
                      style={{ borderColor: `${style.accentColor}88` }}
                    >
                      <img
                        src={cover.url}
                        alt={cover.alt || `${content.honorees} cover`}
                        className={`h-full w-full ${coverFitClass} ${coverFocalClass}`}
                      />
                    </div>
                  )}
                  <p className="text-xs font-semibold uppercase tracking-[0.24em] opacity-70">
                    {content.title || 'You Are Invited'}
                  </p>
                  <h1
                    className={`${font.headingClass} text-[clamp(2rem,6vw,4rem)] font-semibold leading-[1.08] break-words`}
                    style={{ color: style.primaryColor }}
                  >
                    {content.honorees || 'Honoree Names'}
                  </h1>
                  {content.tagline && (
                    <p className={`${font.headingClass} text-lg italic opacity-85 break-words`}>
                      {content.tagline}
                    </p>
                  )}
                  <OrnamentDivider themeId={themeId} color={style.accentColor} />
                  {content.description && (
                    <p className="mx-auto max-w-prose text-sm sm:text-base leading-relaxed opacity-80 break-words">
                      {content.description}
                    </p>
                  )}
                  <div className="pt-2 flex flex-wrap justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={handleAddToCalendar}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 text-xs sm:text-sm font-semibold shadow-sm transition hover:scale-[1.03]"
                      style={{ backgroundColor: style.primaryColor, color: buttonTextColor }}
                    >
                      <CalendarPlus className="h-4 w-4 shrink-0" />
                      Add to Calendar
                    </button>
                    {mapsUrl && (
                      <a
                        href={mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-full border px-5 text-xs sm:text-sm font-semibold transition hover:opacity-80"
                        style={{ borderColor: `${style.primaryColor}88`, color: style.primaryColor }}
                      >
                        <MapPin className="h-4 w-4 shrink-0" />
                        Open Map
                      </a>
                    )}
                  </div>
                </div>
              )}
            </header>
          )}

          {/* ================= LAYOUT 13: TRAVEL PASSPORT STAMP ================= */}
          {isPassportLayout && (
            <header className="px-5 sm:px-10 pt-8 pb-4">
              {!envelopeOpened ? (
                <div className="mx-auto max-w-sm py-6 sm:py-10 text-center animate-scale-in">
                  <button
                    type="button"
                    onClick={() => setEnvelopeOpened(true)}
                    className="group relative flex aspect-[3/4] w-full flex-col items-center justify-between rounded-r-3xl rounded-l-lg border-l-8 p-7 sm:p-9 shadow-2xl transition duration-500 hover:scale-[1.02] hover:-rotate-1 focus:outline-none focus:ring-2"
                    style={{
                      backgroundColor: style.primaryColor,
                      borderColor: style.accentColor,
                      color: buttonTextColor,
                    }}
                  >
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-4 rounded-xl border border-dashed opacity-45"
                      style={{ borderColor: buttonTextColor }}
                    />
                    <div className="relative z-10 space-y-1">
                      <p className="text-[10px] font-bold uppercase tracking-[0.3em] opacity-80">
                        Official Invitation
                      </p>
                      <p className={`${font.headingClass} text-2xl sm:text-3xl font-bold tracking-[0.14em]`}>
                        PASSPORT
                      </p>
                    </div>

                    <div
                      className="relative z-10 flex h-28 w-28 flex-col items-center justify-center rounded-full border-2 border-dashed animate-stamp-in"
                      style={{ borderColor: buttonTextColor }}
                    >
                      <span className="text-[9px] font-bold uppercase tracking-[0.22em]">
                        {monthShort} {dayNum}
                      </span>
                      <span className={`${font.headingClass} text-2xl font-bold`}>
                        {yearNum || 'VIP'}
                      </span>
                      <span className="text-[9px] font-bold uppercase tracking-[0.22em]">
                        INVITED
                      </span>
                    </div>

                    <div className="relative z-10 space-y-2">
                      <p className={`${font.headingClass} text-xl font-semibold leading-tight`}>
                        {content.honorees || 'Honoree Names'}
                      </p>
                      <span
                        className="inline-flex min-h-[40px] items-center rounded-full px-5 text-[11px] font-bold uppercase tracking-[0.22em] shadow-md transition group-hover:scale-105"
                        style={{ backgroundColor: buttonTextColor, color: style.primaryColor }}
                      >
                        Stamp &amp; Open
                      </span>
                    </div>
                  </button>
                </div>
              ) : (
                <div className="text-center animate-letter-unfold space-y-4">
                  <button
                    type="button"
                    onClick={() => setEnvelopeOpened(false)}
                    className="inline-flex min-h-[36px] items-center rounded-full border px-3.5 text-[11px] font-semibold uppercase tracking-widest opacity-70 hover:opacity-100 transition"
                    style={{ borderColor: `${style.accentColor}77` }}
                  >
                    Replay Passport Stamp
                  </button>
                  {cover && (
                    <div
                      className="mx-auto max-w-[300px] aspect-[4/5] overflow-hidden rounded-2xl border shadow-md"
                      style={{ borderColor: `${style.accentColor}88` }}
                    >
                      <img
                        src={cover.url}
                        alt={cover.alt || `${content.honorees} cover`}
                        className={`h-full w-full ${coverFitClass} ${coverFocalClass}`}
                      />
                    </div>
                  )}
                  <span
                    className="inline-block rounded-full border border-dashed px-3.5 py-1 text-[10px] font-bold uppercase tracking-[0.24em] animate-stamp-in"
                    style={{ borderColor: style.primaryColor, color: style.primaryColor }}
                  >
                    ✓ Approved · {monthShort} {dayNum}
                  </span>
                  <h1
                    className={`${font.headingClass} text-[clamp(2rem,6vw,4rem)] font-semibold leading-[1.08] break-words`}
                    style={{ color: style.primaryColor }}
                  >
                    {content.honorees || 'Honoree Names'}
                  </h1>
                  {content.tagline && (
                    <p className={`${font.headingClass} text-lg italic opacity-85 break-words`}>
                      {content.tagline}
                    </p>
                  )}
                  {content.description && (
                    <p className="mx-auto max-w-prose text-sm sm:text-base leading-relaxed opacity-80 break-words">
                      {content.description}
                    </p>
                  )}
                  <div className="pt-2 flex flex-wrap justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={handleAddToCalendar}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 text-xs sm:text-sm font-semibold shadow-sm transition hover:scale-[1.03]"
                      style={{ backgroundColor: style.primaryColor, color: buttonTextColor }}
                    >
                      <CalendarPlus className="h-4 w-4 shrink-0" />
                      Add to Calendar
                    </button>
                    {mapsUrl && (
                      <a
                        href={mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-full border px-5 text-xs sm:text-sm font-semibold transition hover:opacity-80"
                        style={{ borderColor: `${style.primaryColor}88`, color: style.primaryColor }}
                      >
                        <MapPin className="h-4 w-4 shrink-0" />
                        Open Map
                      </a>
                    )}
                  </div>
                </div>
              )}
            </header>
          )}

          {/* ================= LAYOUT 14: SPINNING VINYL GATEFOLD ================= */}
          {isVinylLayout && (
            <header className="px-5 sm:px-10 pt-8 pb-4">
              {!envelopeOpened ? (
                <div className="mx-auto max-w-lg py-6 sm:py-10 text-center space-y-6 animate-scale-in">
                  <p className="text-xs font-semibold uppercase tracking-[0.26em] opacity-70">
                    Press Play on the Celebration
                  </p>
                  <button
                    type="button"
                    onClick={() => setEnvelopeOpened(true)}
                    className="group relative mx-auto flex w-full max-w-[290px] sm:max-w-[360px] aspect-[16/10] items-center justify-end focus:outline-none"
                  >
                    {/* Peeking spinning vinyl disc — sized proportionally so it never clips on 360px phones */}
                    <div
                      aria-hidden="true"
                      className="flex aspect-square w-[54%] items-center justify-center rounded-full border-4 border-slate-800 bg-slate-950 shadow-2xl animate-spin-slow transition-transform duration-500 group-hover:translate-x-3 sm:group-hover:translate-x-5"
                      style={{
                        background:
                          'repeating-radial-gradient(circle, #0f172a 0px, #0f172a 3px, #1e293b 4px, #0f172a 7px)',
                      }}
                    >
                      <div
                        className="flex h-[34%] w-[34%] items-center justify-center rounded-full border-2"
                        style={{ backgroundColor: style.accentColor, borderColor: '#ffffff88' }}
                      >
                        <span className="h-[24%] w-[24%] rounded-full bg-slate-950" />
                      </div>
                    </div>

                    {/* Album Sleeve Cover — fluid width so mobile screens never clip */}
                    <div
                      className="absolute left-0 top-1/2 -translate-y-1/2 flex aspect-square w-[58%] flex-col justify-between rounded-xl border p-3.5 sm:p-5 text-left shadow-2xl"
                      style={{
                        backgroundColor: style.primaryColor,
                        borderColor: `${style.accentColor}88`,
                        color: buttonTextColor,
                      }}
                    >
                      <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-[0.2em] opacity-80">
                        {EVENT_TYPE_LABELS[invite.eventType]} LP
                      </span>
                      <div className="min-w-0">
                        <p className={`${font.headingClass} text-[clamp(1rem,4.5vw,1.5rem)] font-bold leading-tight break-words line-clamp-3`}>
                          {content.honorees || 'Honorees'}
                        </p>
                        <p className="mt-1 text-[10px] sm:text-[11px] opacity-80">
                          {monthShort} {dayNum} {yearNum}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 text-[9px] sm:text-[10px] font-bold uppercase tracking-[0.18em]">
                        <Music className="h-3 w-3 shrink-0" /> Slide Out
                      </span>
                    </div>
                  </button>
                </div>
              ) : (
                <div className="text-center animate-letter-unfold space-y-4">
                  <button
                    type="button"
                    onClick={() => setEnvelopeOpened(false)}
                    className="inline-flex min-h-[36px] items-center rounded-full border px-3.5 text-[11px] font-semibold uppercase tracking-widest opacity-70 hover:opacity-100 transition"
                    style={{ borderColor: `${style.accentColor}77` }}
                  >
                    Replay Vinyl Reveal
                  </button>
                  {cover && (
                    <div
                      className="mx-auto max-w-[300px] aspect-square overflow-hidden rounded-full border-4 shadow-xl"
                      style={{ borderColor: style.primaryColor }}
                    >
                      <img
                        src={cover.url}
                        alt={cover.alt || `${content.honorees} cover`}
                        className={`h-full w-full ${coverFitClass} ${coverFocalClass}`}
                      />
                    </div>
                  )}
                  <p className="text-xs font-semibold uppercase tracking-[0.24em] opacity-70">
                    Now Playing · {content.title || 'You Are Invited'}
                  </p>
                  <h1
                    className={`${font.headingClass} text-[clamp(2rem,6vw,4rem)] font-semibold leading-[1.08] break-words`}
                    style={{ color: style.primaryColor }}
                  >
                    {content.honorees || 'Honoree Names'}
                  </h1>
                  {content.tagline && (
                    <p className={`${font.headingClass} text-lg italic opacity-85 break-words`}>
                      {content.tagline}
                    </p>
                  )}
                  {content.description && (
                    <p className="mx-auto max-w-prose text-sm sm:text-base leading-relaxed opacity-80 break-words">
                      {content.description}
                    </p>
                  )}
                  <div className="pt-2 flex flex-wrap justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={handleAddToCalendar}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 text-xs sm:text-sm font-semibold shadow-sm transition hover:scale-[1.03]"
                      style={{ backgroundColor: style.primaryColor, color: buttonTextColor }}
                    >
                      <CalendarPlus className="h-4 w-4 shrink-0" />
                      Add to Calendar
                    </button>
                    {mapsUrl && (
                      <a
                        href={mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-full border px-5 text-xs sm:text-sm font-semibold transition hover:opacity-80"
                        style={{ borderColor: `${style.primaryColor}88`, color: style.primaryColor }}
                      >
                        <MapPin className="h-4 w-4 shrink-0" />
                        Open Map
                      </a>
                    )}
                  </div>
                </div>
              )}
            </header>
          )}

          {/* ================= SHARED INNER BODY CONTAINER ================= */}
          <div
            className={
              isBentoLayout
                ? 'mt-4 rounded-[2rem] border p-5 sm:p-8 lg:p-10 shadow-sm'
                : isRoyal && !isCustomHeaderLayout
                  ? 'p-2 sm:p-3'
                  : ''
            }
            style={
              isBentoLayout
                ? { backgroundColor: surfaceBg, borderColor: `${style.accentColor}55` }
                : isInteractiveRevealLayout && !envelopeOpened
                  ? { display: 'none' }
                  : undefined
            }
          >
            <div
              className={
                isBentoLayout
                  ? ''
                  : isRoyal && !isCustomHeaderLayout
                    ? 'rounded-[1.25rem] border p-5 sm:p-8 lg:p-12'
                    : isTicketLayout
                      ? 'border-t p-5 sm:p-8 lg:p-10'
                      : 'p-5 sm:p-8 lg:p-12'
              }
              style={
                isRoyal && !isCustomHeaderLayout
                  ? { borderColor: `${style.accentColor}4d` }
                  : isTicketLayout
                    ? { borderColor: `${style.accentColor}40` }
                    : undefined
              }
            >
              {/* ================= LAYOUT 5 & 6: CLASSIC CENTERED & EDITORIAL SPLIT ================= */}
              {!isCustomHeaderLayout && (
                <header
                  className={
                    isEditorialLayout && cover
                      ? 'grid grid-cols-1 md:grid-cols-12 gap-7 md:gap-10 items-center text-center md:text-left'
                      : 'flex flex-col items-center text-center'
                  }
                >
                  {cover && (
                    <div
                      className={`animate-scale-in ${
                        isEditorialLayout
                          ? 'md:col-span-5 w-full max-w-sm mx-auto'
                          : 'w-full max-w-[340px] sm:max-w-md mx-auto mb-7'
                      }`}
                    >
                      <div
                        className={`group relative w-full aspect-[4/5] overflow-hidden shadow-md border ${
                          isArched
                            ? 'rounded-t-[999px] rounded-b-2xl'
                            : isBirthday || themeId === 'lavender-dream'
                              ? 'rounded-3xl'
                              : isMinimal
                                ? 'rounded-none'
                                : 'rounded-xl'
                        }`}
                        style={{ borderColor: `${style.accentColor}77` }}
                      >
                        <img
                          src={cover.url}
                          alt={cover.alt || `${content.honorees} invitation cover`}
                          className={`h-full w-full ${coverFitClass} ${coverFocalClass} transition duration-700 group-hover:scale-[1.03]`}
                        />
                      </div>
                    </div>
                  )}

                  <div className={isEditorialLayout && cover ? 'md:col-span-7' : 'w-full max-w-2xl'}>
                    <span
                      className="inline-flex items-center rounded-full px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.22em] animate-fade-up"
                      style={{
                        backgroundColor: `${style.accentColor}20`,
                        color: style.primaryColor,
                      }}
                    >
                      {EVENT_TYPE_LABELS[invite.eventType]} Invitation
                    </span>

                    <p className="mt-4 text-xs sm:text-sm font-semibold uppercase tracking-[0.2em] opacity-70 break-words animate-fade-up anim-delay-75">
                      {content.title || 'You Are Invited'}
                    </p>

                    <h1
                      className={`${font.headingClass} mt-3 text-[clamp(2rem,6vw,4rem)] font-semibold leading-[1.08] tracking-tight break-words animate-fade-up anim-delay-150`}
                      style={{ color: style.primaryColor }}
                    >
                      {content.honorees || 'Honoree Names'}
                    </h1>

                    {content.tagline && (
                      <p
                        className={`${font.headingClass} mt-3 text-[clamp(1.05rem,2.6vw,1.4rem)] italic opacity-85 break-words animate-fade-up anim-delay-225`}
                      >
                        {content.tagline}
                      </p>
                    )}

                    {!isEditorialLayout && (
                      <div className="animate-fade-in anim-delay-300">
                        <OrnamentDivider themeId={themeId} color={style.accentColor} />
                      </div>
                    )}

                    {content.description && (
                      <p className="mt-4 text-sm sm:text-base leading-relaxed opacity-80 break-words max-w-prose mx-auto md:mx-0 animate-fade-up anim-delay-300">
                        {content.description}
                      </p>
                    )}

                    <div
                      className={`mt-6 flex flex-wrap gap-2.5 animate-fade-up anim-delay-400 ${
                        isEditorialLayout && cover ? 'justify-center md:justify-start' : 'justify-center'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={handleAddToCalendar}
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 text-xs sm:text-sm font-semibold shadow-sm transition duration-200 hover:scale-[1.03] hover:opacity-95 active:scale-[0.98]"
                        style={{ backgroundColor: style.primaryColor, color: buttonTextColor }}
                      >
                        <CalendarPlus className="h-4 w-4 shrink-0" />
                        Add to Calendar
                      </button>
                      {mapsUrl && (
                        <a
                          href={mapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[44px] items-center gap-2 rounded-full border px-5 text-xs sm:text-sm font-semibold transition duration-200 hover:scale-[1.03] hover:opacity-85 active:scale-[0.98]"
                          style={{
                            borderColor: `${style.primaryColor}88`,
                            color: style.primaryColor,
                          }}
                        >
                          <MapPin className="h-4 w-4 shrink-0" />
                          Open Map
                        </a>
                      )}
                    </div>

                    {calendarToast && (
                      <p className="mt-3 text-xs font-medium" style={{ color: style.primaryColor }}>
                        {calendarToast}
                      </p>
                    )}
                  </div>
                </header>
              )}

              {/* For Full-Bleed Hero, show welcome description & quick action bar in the overlapping body */}
              {isFullBleedLayout && (
                <div className="mb-8 text-center space-y-4">
                  {content.description && (
                    <p className="mx-auto max-w-prose text-sm sm:text-base leading-relaxed opacity-85 break-words">
                      {content.description}
                    </p>
                  )}
                  <div className="flex flex-wrap justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={handleAddToCalendar}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 text-xs sm:text-sm font-semibold shadow-sm transition hover:scale-[1.03]"
                      style={{ backgroundColor: style.primaryColor, color: buttonTextColor }}
                    >
                      <CalendarPlus className="h-4 w-4 shrink-0" />
                      Add to Calendar
                    </button>
                    {mapsUrl && (
                      <a
                        href={mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-full border px-5 text-xs sm:text-sm font-semibold transition hover:opacity-80"
                        style={{ borderColor: `${style.primaryColor}88`, color: style.primaryColor }}
                      >
                        <MapPin className="h-4 w-4 shrink-0" />
                        Open Map
                      </a>
                    )}
                  </div>
                  {calendarToast && (
                    <p className="text-xs font-medium" style={{ color: style.primaryColor }}>
                      {calendarToast}
                    </p>
                  )}
                </div>
              )}

              {/* EVENT-TYPE STRUCTURED DETAILS (Wedding Groom/Bride/Parents, Engagement, Birthday, Anniversary) */}
              <EventDetailsSection
                eventType={invite.eventType}
                content={content}
                primaryColor={style.primaryColor}
                accentColor={style.accentColor}
                headingClass={font.headingClass}
                isDark={isDark}
              />

              {/* DATE, TIME & VENUE INFO GRID (hidden for Bento since it has dedicated hero tiles) */}
              {!isBentoLayout && (
                <section
                  className={`${
                    isFullBleedLayout || isMinimalGridLayout || isTicketLayout ? 'mt-2' : 'mt-10 sm:mt-12'
                  } grid grid-cols-1 md:grid-cols-2 gap-4 animate-fade-up anim-delay-300`}
                >
                  <div
                    className={`card-lift relative overflow-hidden border border-t-4 p-5 sm:p-6 shadow-sm ${
                      isMinimalGridLayout ? 'rounded-none' : 'rounded-2xl'
                    }`}
                    style={{
                      borderColor: `${style.accentColor}70`,
                      borderTopColor: style.primaryColor,
                      backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : `${style.primaryColor}0A`,
                    }}
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                        style={{ backgroundColor: `${style.primaryColor}1C`, color: style.primaryColor }}
                      >
                        <Clock className="h-4 w-4" />
                      </span>
                      <span
                        className="inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.18em]"
                        style={{ backgroundColor: `${style.accentColor}26`, color: style.primaryColor }}
                      >
                        When
                      </span>
                    </div>
                    <p className={`${font.headingClass} mt-3 text-xl sm:text-2xl font-bold break-words`}>
                      {dateDisplay}
                    </p>
                    <p className="mt-1 text-sm font-medium opacity-85">
                      {startTimeDisplay || 'Time to be announced'}
                      {endTimeDisplay ? ` – ${endTimeDisplay}` : ''}
                      {content.timezone ? ` (${content.timezone})` : ''}
                    </p>
                  </div>

                  <div
                    className={`card-lift relative overflow-hidden border border-t-4 p-5 sm:p-6 shadow-sm ${
                      isMinimalGridLayout ? 'rounded-none' : 'rounded-2xl'
                    }`}
                    style={{
                      borderColor: `${style.accentColor}70`,
                      borderTopColor: style.primaryColor,
                      backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : `${style.primaryColor}0A`,
                    }}
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                        style={{ backgroundColor: `${style.primaryColor}1C`, color: style.primaryColor }}
                      >
                        <MapPin className="h-4 w-4" />
                      </span>
                      <span
                        className="inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.18em]"
                        style={{ backgroundColor: `${style.accentColor}26`, color: style.primaryColor }}
                      >
                        Where
                      </span>
                    </div>
                    <p className={`${font.headingClass} mt-3 text-xl sm:text-2xl font-bold break-words`}>
                      {content.venueName || 'Venue to be announced'}
                    </p>
                    {content.address && (
                      <p className="mt-1 text-sm font-medium opacity-85 break-words">{content.address}</p>
                    )}
                    {mapsUrl && (
                      <a
                        href={mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-3 inline-flex min-h-[44px] items-center gap-1.5 text-xs font-bold underline underline-offset-4 break-all"
                        style={{ color: style.primaryColor }}
                      >
                        Get Directions <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                      </a>
                    )}
                  </div>
                </section>
              )}

              {/* COUNTDOWN TIMER */}
              {sections.showCountdown && (
                <section className="mt-10 sm:mt-12 text-center animate-fade-up anim-delay-400">
                  <h2
                    className={`${font.headingClass} text-[clamp(1.4rem,3.5vw,2rem)] font-semibold mb-4`}
                    style={{ color: style.primaryColor }}
                  >
                    Counting Down the Moments
                  </h2>
                  <CountdownTimer
                    invite={invite}
                    primaryColor={style.primaryColor}
                    accentColor={style.accentColor}
                    headingClass={font.headingClass}
                    isDark={isDark}
                  />
                </section>
              )}

              {/* SCHEDULE / EVENTS TIMELINE */}
              {sections.showSchedule && sections.schedule.length > 0 && (
                <section className="mt-12 sm:mt-14">
                  <OrnamentDivider themeId={themeId} color={style.accentColor} />
                  <h2
                    className={`${font.headingClass} text-center text-[clamp(1.5rem,4vw,2.25rem)] font-semibold mb-7`}
                    style={{ color: style.primaryColor }}
                  >
                    Order of Events
                  </h2>
                  <div className="relative mx-auto max-w-2xl space-y-4">
                    <span
                      aria-hidden="true"
                      className="hidden sm:block absolute left-[124px] top-3 bottom-3 w-[2px]"
                      style={{ backgroundColor: `${style.accentColor}66` }}
                    />
                    {sections.schedule.map((item, idx) => (
                      <div
                        key={item.id}
                        style={{
                          borderColor: `${style.accentColor}66`,
                          borderLeftColor: style.primaryColor,
                          backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : cardSurfaceBg,
                          animationDelay: `${Math.min(idx * 90, 450)}ms`,
                        }}
                        className="card-lift animate-fade-up grid grid-cols-1 sm:grid-cols-[114px_1fr] gap-2.5 sm:gap-6 rounded-2xl border border-l-4 p-4 sm:p-5 shadow-sm items-start"
                      >
                        <div className="sm:text-right">
                          <span
                            className="inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider"
                            style={{
                              backgroundColor: `${style.primaryColor}1A`,
                              color: style.primaryColor,
                            }}
                          >
                            {item.time || 'TBD'}
                          </span>
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-base font-bold break-words">{item.title}</h3>
                          {item.location && (
                            <p className="mt-1 text-xs font-semibold opacity-80 flex items-center gap-1 break-words">
                              <MapPin className="h-3.5 w-3.5 shrink-0" style={{ color: style.primaryColor }} />
                              {item.location}
                            </p>
                          )}
                          {item.note && (
                            <p className="mt-1.5 text-sm opacity-80 break-words">{item.note}</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* DRESS CODE & GIFT NOTE */}
              {(sections.showDressCode || sections.showGiftNote) && (
                <section
                  className={`mt-12 grid grid-cols-1 ${
                    sections.showDressCode && sections.showGiftNote ? 'md:grid-cols-2' : ''
                  } gap-5`}
                >
                  {sections.showDressCode && (
                    <div
                      className="card-lift animate-fade-up rounded-2xl border border-t-4 p-6 text-center shadow-sm"
                      style={{
                        borderColor: `${style.accentColor}70`,
                        borderTopColor: style.primaryColor,
                        backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : `${style.primaryColor}0A`,
                      }}
                    >
                      <span
                        className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl"
                        style={{ backgroundColor: `${style.primaryColor}1C`, color: style.primaryColor }}
                      >
                        <Palette className="h-5 w-5" />
                      </span>
                      <span
                        className="inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.2em]"
                        style={{ backgroundColor: `${style.accentColor}26`, color: style.primaryColor }}
                      >
                        Dress Code
                      </span>
                      <h3
                        className={`${font.headingClass} mt-2.5 text-2xl font-bold`}
                        style={{ color: style.primaryColor }}
                      >
                        {sections.dressCode.title || 'Dress Code'}
                      </h3>
                      <p className="mt-2 text-sm font-medium opacity-85 leading-relaxed break-words">
                        {sections.dressCode.description}
                      </p>
                    </div>
                  )}

                  {sections.showGiftNote && (
                    <div
                      className="card-lift animate-fade-up anim-delay-150 rounded-2xl border border-t-4 p-6 text-center shadow-sm"
                      style={{
                        borderColor: `${style.accentColor}70`,
                        borderTopColor: style.primaryColor,
                        backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : `${style.primaryColor}0A`,
                      }}
                    >
                      <span
                        className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl"
                        style={{ backgroundColor: `${style.primaryColor}1C`, color: style.primaryColor }}
                      >
                        <Gift className="h-5 w-5" />
                      </span>
                      <span
                        className="inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.2em]"
                        style={{ backgroundColor: `${style.accentColor}26`, color: style.primaryColor }}
                      >
                        Gift Note
                      </span>
                      <h3
                        className={`${font.headingClass} mt-2.5 text-2xl font-bold`}
                        style={{ color: style.primaryColor }}
                      >
                        {sections.giftNote.title || 'Gifts & Blessings'}
                      </h3>
                      <p className="mt-2 text-sm font-medium opacity-85 leading-relaxed break-words">
                        {sections.giftNote.message}
                      </p>
                      {registryUrl && (
                        <a
                          href={registryUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-4 inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-5 text-xs font-bold transition hover:scale-[1.03]"
                          style={{ borderColor: style.primaryColor, color: style.primaryColor }}
                        >
                          {sections.giftNote.registryLabel || 'View Registry'}
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>
                  )}
                </section>
              )}

              {/* PHOTO GALLERY */}
              {sections.showGallery && media.gallery.length > 0 && (
                <section className="mt-12 sm:mt-14">
                  <OrnamentDivider themeId={themeId} color={style.accentColor} />
                  <h2
                    className={`${font.headingClass} text-center text-[clamp(1.5rem,4vw,2.25rem)] font-semibold mb-6`}
                    style={{ color: style.primaryColor }}
                  >
                    Captured Moments
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {media.gallery.map((photo, index) => (
                      <button
                        key={`${photo.name ?? 'photo'}-${index}`}
                        type="button"
                        onClick={() => setLightboxImage(photo)}
                        className="group relative aspect-[4/5] w-full overflow-hidden rounded-2xl border bg-white/50 text-left focus:outline-none focus:ring-2"
                        style={{ borderColor: `${style.accentColor}55` }}
                      >
                        <img
                          src={photo.url}
                          alt={photo.alt || `Gallery photo ${index + 1}`}
                          loading="lazy"
                          decoding="async"
                          className={`h-full w-full ${
                            photo.fit === 'contain' ? 'object-contain bg-black/5' : 'object-cover'
                          } ${FOCAL_POINT_CLASS[photo.focalPoint] ?? 'object-center'} transition duration-300 group-hover:scale-105`}
                        />
                      </button>
                    ))}
                  </div>
                </section>
              )}

              {/* RSVP FORM */}
              {sections.showRsvp && (
                <section id="rsvp" className="mt-12 sm:mt-14 max-w-xl mx-auto">
                  <OrnamentDivider themeId={themeId} color={style.accentColor} />
                  <div className="text-center mb-6">
                    <h2
                      className={`${font.headingClass} text-[clamp(1.6rem,4vw,2.4rem)] font-semibold`}
                      style={{ color: style.primaryColor }}
                    >
                      Kindly RSVP
                    </h2>
                    <p className="mt-1.5 text-sm opacity-75">
                      Please share your response so we can reserve your seat and meal preference.
                    </p>
                  </div>
                  <RsvpForm
                    invite={invite}
                    primaryColor={style.primaryColor}
                    accentColor={style.accentColor}
                    isPreview={isPreview}
                    isDark={isDark}
                  />
                </section>
              )}

              {/* FOOTER */}
              <footer className="mt-12 pt-6 border-t text-center text-xs opacity-65" style={{ borderColor: `${style.accentColor}40` }}>
                {content.hostContact && (
                  <p className="mb-1.5 break-words">Host Contact: {content.hostContact}</p>
                )}
                <p>Crafted with InviteCraft</p>
                <div className="mt-2.5 flex justify-center">
                  <BrandWatermark subtle />
                </div>
              </footer>
            </div>
          </div>
        </article>
      </div>

      {/* Gallery Lightbox Modal */}
      {lightboxImage && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm animate-fade-in"
          onClick={() => setLightboxImage(null)}
        >
          <button
            type="button"
            aria-label="Close photo preview"
            onClick={() => setLightboxImage(null)}
            className="absolute top-4 right-4 flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25 hover:scale-105"
          >
            <X className="h-5 w-5" />
          </button>
          <img
            src={lightboxImage.url}
            alt={lightboxImage.alt}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[85dvh] max-w-full rounded-xl object-contain shadow-2xl animate-scale-in"
          />
        </div>
      )}
    </div>
  );
}
