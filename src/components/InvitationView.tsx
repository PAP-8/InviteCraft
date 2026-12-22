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
  isDarkHex,
} from '../data/themes';
import type { ImageAsset, InviteConfig } from '../types/invite';
import { downloadInviteIcs, formatEventDate, formatEventTime } from '../utils/calendar';
import { buildGuestShareUrl } from '../utils/slug';
import { safeExternalUrl } from '../utils/validation';
import { ConfettiOverlay } from './ConfettiOverlay';
import { CountdownTimer } from './CountdownTimer';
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
  const isEditorial = themeId === 'engagement-gala';
  const isBirthday = themeId === 'vibrant-birthday';
  const isMinimal = themeId === 'classic-minimal';
  const isArched =
    themeId === 'royal-wedding' ||
    themeId === 'sunset-terracotta' ||
    themeId === 'rose-gold-luxe';
  const isDark = isDarkHex(style.backgroundColor);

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
            className="fixed bottom-4 right-4 z-40 inline-flex min-h-[44px] items-center gap-2 rounded-full border px-4 text-xs font-semibold shadow-lg backdrop-blur-md transition hover:scale-105"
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

      <div className="relative z-20 mx-auto w-full max-w-4xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12 lg:py-16">
        {/* Outer decorative card frame tailored per theme */}
        <article
          className={`w-full overflow-hidden animate-scale-in ${
            isMinimal
              ? 'border border-slate-300 rounded-none'
              : isBirthday
                ? 'rounded-[2rem] border-2 shadow-xl backdrop-blur-sm'
                : isEditorial
                  ? 'rounded-2xl border backdrop-blur-sm shadow-sm'
                  : 'rounded-[1.75rem] border backdrop-blur-sm shadow-xl'
          }`}
          style={{
            backgroundColor: isMinimal && !isDark ? 'rgba(255,255,255,0.95)' : surfaceBg,
            borderColor: isMinimal && !isDark ? '#cbd5e1' : `${style.accentColor}66`,
          }}
        >
          {/* Decorative inner hairline border for Royal Wedding */}
          <div className={`${isRoyal ? 'p-2 sm:p-3' : ''}`}>
            <div
              className={`${
                isRoyal ? 'rounded-[1.25rem] border p-5 sm:p-8 lg:p-12' : 'p-5 sm:p-8 lg:p-12'
              }`}
              style={isRoyal ? { borderColor: `${style.accentColor}4d` } : undefined}
            >
              {/* HERO SECTION: Editorial uses side-by-side split on desktop */}
              <header
                className={
                  isEditorial && cover
                    ? 'grid grid-cols-1 md:grid-cols-12 gap-7 md:gap-10 items-center text-center md:text-left'
                    : 'flex flex-col items-center text-center'
                }
              >
                {/* Render cover photo only when uploaded — no empty placeholder box */}
                {cover && (
                  <div
                    className={`animate-scale-in ${
                      isEditorial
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

                <div className={isEditorial && cover ? 'md:col-span-7' : 'w-full max-w-2xl'}>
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

                  {!isEditorial && (
                    <div className="animate-fade-in anim-delay-300">
                      <OrnamentDivider themeId={themeId} color={style.accentColor} />
                    </div>
                  )}

                  {content.description && (
                    <p className="mt-4 text-sm sm:text-base leading-relaxed opacity-80 break-words max-w-prose mx-auto md:mx-0 animate-fade-up anim-delay-300">
                      {content.description}
                    </p>
                  )}

                  {/* Quick event meta pills */}
                  <div
                    className={`mt-6 flex flex-wrap gap-2.5 animate-fade-up anim-delay-400 ${
                      isEditorial && cover ? 'justify-center md:justify-start' : 'justify-center'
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

              {/* DATE, TIME & VENUE INFO GRID */}
              <section className="mt-10 sm:mt-12 grid grid-cols-1 md:grid-cols-2 gap-4 animate-fade-up anim-delay-300">
                <div
                  className="card-lift rounded-2xl border p-5 sm:p-6"
                  style={{
                    borderColor: `${style.accentColor}4D`,
                    backgroundColor: `${style.backgroundColor}B8`,
                  }}
                >
                  <div
                    className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em]"
                    style={{ color: style.primaryColor }}
                  >
                    <Clock className="h-4 w-4 shrink-0" />
                    When
                  </div>
                  <p className={`${font.headingClass} mt-2.5 text-xl sm:text-2xl font-semibold break-words`}>
                    {dateDisplay}
                  </p>
                  <p className="mt-1 text-sm opacity-75">
                    {startTimeDisplay || 'Time to be announced'}
                    {endTimeDisplay ? ` – ${endTimeDisplay}` : ''}
                    {content.timezone ? ` (${content.timezone})` : ''}
                  </p>
                </div>

                <div
                  className="card-lift rounded-2xl border p-5 sm:p-6"
                  style={{
                    borderColor: `${style.accentColor}4D`,
                    backgroundColor: `${style.backgroundColor}B8`,
                  }}
                >
                  <div
                    className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em]"
                    style={{ color: style.primaryColor }}
                  >
                    <MapPin className="h-4 w-4 shrink-0" />
                    Where
                  </div>
                  <p className={`${font.headingClass} mt-2.5 text-xl sm:text-2xl font-semibold break-words`}>
                    {content.venueName || 'Venue to be announced'}
                  </p>
                  {content.address && (
                    <p className="mt-1 text-sm opacity-75 break-words">{content.address}</p>
                  )}
                  {mapsUrl && (
                    <a
                      href={mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-3 inline-flex min-h-[44px] items-center gap-1.5 text-xs font-semibold underline underline-offset-4 break-all"
                      style={{ color: style.primaryColor }}
                    >
                      Get Directions <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                    </a>
                  )}
                </div>
              </section>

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
                      className="hidden sm:block absolute left-[110px] top-3 bottom-3 w-px"
                      style={{ backgroundColor: `${style.accentColor}66` }}
                    />
                    {sections.schedule.map((item, idx) => (
                      <div
                        key={item.id}
                        style={{
                          borderColor: `${style.accentColor}40`,
                          backgroundColor: cardSurfaceBg,
                          animationDelay: `${Math.min(idx * 90, 450)}ms`,
                        }}
                        className="card-lift animate-fade-up grid grid-cols-1 sm:grid-cols-[100px_1fr] gap-2 sm:gap-6 rounded-2xl border p-4 sm:p-5"
                      >
                        <div
                          className="text-xs sm:text-sm font-bold uppercase tracking-wider sm:text-right pt-0.5"
                          style={{ color: style.primaryColor }}
                        >
                          {item.time || 'TBD'}
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-base font-semibold break-words">{item.title}</h3>
                          {item.location && (
                            <p className="mt-0.5 text-xs font-medium opacity-70 flex items-center gap-1 break-words">
                              <MapPin className="h-3 w-3 shrink-0" />
                              {item.location}
                            </p>
                          )}
                          {item.note && (
                            <p className="mt-1.5 text-sm opacity-75 break-words">{item.note}</p>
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
                      className="card-lift animate-fade-up rounded-2xl border p-6 text-center"
                      style={{ borderColor: `${style.accentColor}4D`, backgroundColor: cardSurfaceBg }}
                    >
                      <Palette
                        className="mx-auto h-5 w-5 mb-2.5"
                        style={{ color: style.primaryColor }}
                      />
                      <h3
                        className={`${font.headingClass} text-2xl font-semibold`}
                        style={{ color: style.primaryColor }}
                      >
                        {sections.dressCode.title || 'Dress Code'}
                      </h3>
                      <p className="mt-2 text-sm opacity-80 leading-relaxed break-words">
                        {sections.dressCode.description}
                      </p>
                      {sections.dressCode.paletteHints.length > 0 && (
                        <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                          {sections.dressCode.paletteHints.map((hex, i) => (
                            <span
                              key={`${hex}-${i}`}
                              title={hex}
                              className="h-8 w-8 rounded-full border border-black/15 shadow-sm"
                              style={{ backgroundColor: hex }}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {sections.showGiftNote && (
                    <div
                      className="card-lift animate-fade-up anim-delay-150 rounded-2xl border p-6 text-center"
                      style={{ borderColor: `${style.accentColor}4D`, backgroundColor: cardSurfaceBg }}
                    >
                      <Gift className="mx-auto h-5 w-5 mb-2.5" style={{ color: style.primaryColor }} />
                      <h3
                        className={`${font.headingClass} text-2xl font-semibold`}
                        style={{ color: style.primaryColor }}
                      >
                        {sections.giftNote.title || 'Gifts & Blessings'}
                      </h3>
                      <p className="mt-2 text-sm opacity-80 leading-relaxed break-words">
                        {sections.giftNote.message}
                      </p>
                      {registryUrl && (
                        <a
                          href={registryUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-4 inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-5 text-xs font-semibold transition hover:opacity-80"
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
