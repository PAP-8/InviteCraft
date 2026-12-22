import { Cake, Heart, PartyPopper, Sparkles } from 'lucide-react';
import type { EventType, InviteContent } from '../types/invite';

interface EventDetailsSectionProps {
  eventType: EventType;
  content: InviteContent;
  primaryColor: string;
  accentColor: string;
  headingClass: string;
  isDark: boolean;
}

/**
 * Renders structured, event-type-specific invitation details:
 * - Wedding: traditional Groom & Bride blocks with parents' names, blessings, and muhurtham.
 * - Engagement: couple & families block with ring ceremony highlight.
 * - Birthday: milestone age, party theme, and host note.
 * - Anniversary: milestone years, wedding year, and hosted-by line.
 * - Other: celebration type, host, and special note.
 * Returns null cleanly when no event-specific details have been entered.
 */
export function EventDetailsSection({
  eventType,
  content,
  primaryColor,
  accentColor,
  headingClass,
  isDark,
}: EventDetailsSectionProps) {
  const details = content.eventDetails;
  if (!details) return null;

  const boxStyle = {
    borderColor: `${accentColor}70`,
    borderTopColor: primaryColor,
    backgroundColor: isDark ? 'rgba(255,255,255,0.07)' : `${primaryColor}08`,
  };

  const pillStyle = {
    backgroundColor: `${accentColor}26`,
    color: primaryColor,
  };

  if (eventType === 'wedding') {
    const hasData =
      details.groomName ||
      details.brideName ||
      details.groomParents ||
      details.brideParents ||
      details.muhurthamTime ||
      details.blessingsNote;
    if (!hasData) return null;

    return (
      <section
        className="mt-8 sm:mt-10 rounded-2xl border border-t-4 p-5 sm:p-7 text-center shadow-sm animate-fade-up anim-delay-225"
        style={boxStyle}
      >
        {details.blessingsNote && (
          <p className="mb-4 text-xs sm:text-sm italic opacity-80 break-words">
            {details.blessingsNote}
          </p>
        )}

        <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-5 items-center">
          {/* Groom Column */}
          <div className="space-y-1.5 min-w-0">
            <span
              className="inline-flex items-center rounded-full px-3 py-0.5 text-[10px] font-bold uppercase tracking-[0.22em]"
              style={pillStyle}
            >
              The Groom
            </span>
            <p
              className={`${headingClass} text-[clamp(1.5rem,4vw,2.1rem)] font-bold leading-tight break-words`}
              style={{ color: primaryColor }}
            >
              {details.groomName || 'Groom Name'}
            </p>
            {details.groomParents && (
              <p className="text-xs sm:text-sm opacity-80 leading-relaxed break-words">
                {details.groomParents}
              </p>
            )}
          </div>

          {/* Center "Weds" Emblem */}
          <div className="flex flex-col items-center justify-center">
            <span
              className="flex h-12 w-12 items-center justify-center rounded-full border-2 shadow-sm"
              style={{ borderColor: accentColor, backgroundColor: `${primaryColor}14`, color: primaryColor }}
            >
              <Heart className="h-4 w-4 fill-current" />
            </span>
            <span
              className={`${headingClass} mt-1 text-xs font-semibold uppercase tracking-[0.24em]`}
              style={{ color: accentColor }}
            >
              Weds
            </span>
          </div>

          {/* Bride Column */}
          <div className="space-y-1.5 min-w-0">
            <span
              className="inline-flex items-center rounded-full px-3 py-0.5 text-[10px] font-bold uppercase tracking-[0.22em]"
              style={pillStyle}
            >
              The Bride
            </span>
            <p
              className={`${headingClass} text-[clamp(1.5rem,4vw,2.1rem)] font-bold leading-tight break-words`}
              style={{ color: primaryColor }}
            >
              {details.brideName || 'Bride Name'}
            </p>
            {details.brideParents && (
              <p className="text-xs sm:text-sm opacity-80 leading-relaxed break-words">
                {details.brideParents}
              </p>
            )}
          </div>
        </div>

        {details.muhurthamTime && (
          <div className="mt-5 pt-4 border-t" style={{ borderColor: `${accentColor}40` }}>
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold tracking-wide"
              style={{ backgroundColor: `${primaryColor}1A`, color: primaryColor }}
            >
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              {details.muhurthamTime}
            </span>
          </div>
        )}
      </section>
    );
  }

  if (eventType === 'engagement') {
    const hasData =
      details.partnerOneName ||
      details.partnerTwoName ||
      details.partnerOneParents ||
      details.partnerTwoParents ||
      details.ringCeremonyTime;
    if (!hasData) return null;

    return (
      <section
        className="mt-8 sm:mt-10 rounded-2xl border border-t-4 p-5 sm:p-7 text-center shadow-sm animate-fade-up anim-delay-225"
        style={boxStyle}
      >
        <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-5 items-center">
          <div className="space-y-1 min-w-0">
            <span
              className="inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.2em]"
              style={pillStyle}
            >
              Partner
            </span>
            <p
              className={`${headingClass} text-[clamp(1.4rem,3.8vw,2rem)] font-bold break-words`}
              style={{ color: primaryColor }}
            >
              {details.partnerOneName || 'Partner One'}
            </p>
            {details.partnerOneParents && (
              <p className="text-xs sm:text-sm opacity-80 break-words">{details.partnerOneParents}</p>
            )}
          </div>

          <div className="flex flex-col items-center">
            <Heart className="h-5 w-5" style={{ color: accentColor }} />
            <span className="mt-1 text-[10px] font-bold uppercase tracking-[0.22em] opacity-70">
              Engaged
            </span>
          </div>

          <div className="space-y-1 min-w-0">
            <span
              className="inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.2em]"
              style={pillStyle}
            >
              Partner
            </span>
            <p
              className={`${headingClass} text-[clamp(1.4rem,3.8vw,2rem)] font-bold break-words`}
              style={{ color: primaryColor }}
            >
              {details.partnerTwoName || 'Partner Two'}
            </p>
            {details.partnerTwoParents && (
              <p className="text-xs sm:text-sm opacity-80 break-words">{details.partnerTwoParents}</p>
            )}
          </div>
        </div>

        {details.ringCeremonyTime && (
          <div className="mt-5 pt-4 border-t" style={{ borderColor: `${accentColor}40` }}>
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold"
              style={{ backgroundColor: `${primaryColor}1A`, color: primaryColor }}
            >
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              {details.ringCeremonyTime}
            </span>
          </div>
        )}
      </section>
    );
  }

  if (eventType === 'birthday') {
    const hasData =
      details.honoreeName || details.milestoneAge || details.partyTheme || details.hostedBy;
    if (!hasData) return null;

    return (
      <section
        className="mt-8 sm:mt-10 rounded-2xl border border-t-4 p-5 sm:p-6 text-center shadow-sm animate-fade-up anim-delay-225"
        style={boxStyle}
      >
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          {details.milestoneAge && (
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-bold uppercase tracking-wider"
              style={{ backgroundColor: `${primaryColor}1C`, color: primaryColor }}
            >
              <Cake className="h-3.5 w-3.5" />
              Celebrating {details.milestoneAge} Birthday
            </span>
          )}
          {details.partyTheme && (
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-bold uppercase tracking-wider"
              style={pillStyle}
            >
              <PartyPopper className="h-3.5 w-3.5" />
              Theme: {details.partyTheme}
            </span>
          )}
        </div>
        {details.honoreeName && (
          <p
            className={`${headingClass} mt-3 text-[clamp(1.4rem,4vw,2rem)] font-bold break-words`}
            style={{ color: primaryColor }}
          >
            Honoring {details.honoreeName}
          </p>
        )}
        {details.hostedBy && (
          <p className="mt-1.5 text-xs sm:text-sm font-medium opacity-80 break-words">
            {details.hostedBy}
          </p>
        )}
      </section>
    );
  }

  if (eventType === 'anniversary') {
    const hasData =
      details.coupleNames || details.milestoneYears || details.weddingYear || details.hostedBy;
    if (!hasData) return null;

    return (
      <section
        className="mt-8 sm:mt-10 rounded-2xl border border-t-4 p-5 sm:p-6 text-center shadow-sm animate-fade-up anim-delay-225"
        style={boxStyle}
      >
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          {details.milestoneYears && (
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-bold uppercase tracking-wider"
              style={{ backgroundColor: `${primaryColor}1C`, color: primaryColor }}
            >
              <Heart className="h-3.5 w-3.5 fill-current" />
              {details.milestoneYears}
            </span>
          )}
          {details.weddingYear && (
            <span
              className="inline-flex items-center rounded-full px-3.5 py-1 text-xs font-bold uppercase tracking-wider"
              style={pillStyle}
            >
              {details.weddingYear}
            </span>
          )}
        </div>
        {details.coupleNames && (
          <p
            className={`${headingClass} mt-3 text-[clamp(1.4rem,4vw,2rem)] font-bold break-words`}
            style={{ color: primaryColor }}
          >
            {details.coupleNames}
          </p>
        )}
        {details.hostedBy && (
          <p className="mt-1.5 text-xs sm:text-sm font-medium opacity-80 break-words">
            {details.hostedBy}
          </p>
        )}
      </section>
    );
  }

  const hasOther = details.celebrationType || details.hostedBy || details.specialNote;
  if (!hasOther) return null;

  return (
    <section
      className="mt-8 sm:mt-10 rounded-2xl border border-t-4 p-5 sm:p-6 text-center shadow-sm animate-fade-up anim-delay-225"
      style={boxStyle}
    >
      {details.celebrationType && (
        <span
          className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-bold uppercase tracking-wider"
          style={pillStyle}
        >
          <Sparkles className="h-3.5 w-3.5" />
          {details.celebrationType}
        </span>
      )}
      {details.hostedBy && (
        <p
          className={`${headingClass} mt-2.5 text-xl sm:text-2xl font-bold break-words`}
          style={{ color: primaryColor }}
        >
          {details.hostedBy}
        </p>
      )}
      {details.specialNote && (
        <p className="mt-1.5 text-sm opacity-80 break-words">{details.specialNote}</p>
      )}
    </section>
  );
}
