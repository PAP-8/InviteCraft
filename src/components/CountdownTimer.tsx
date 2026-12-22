import { useEffect, useState } from 'react';
import { getInviteEventDates } from '../utils/calendar';
import type { InviteConfig } from '../types/invite';

interface CountdownTimerProps {
  invite: InviteConfig;
  primaryColor: string;
  accentColor: string;
  headingClass: string;
  isDark?: boolean;
}

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  ended: boolean;
}

function computeTimeLeft(target: Date): TimeLeft {
  const diff = target.getTime() - Date.now();
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, ended: true };
  }
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return { days, hours, minutes, seconds, ended: false };
}

/**
 * Live countdown ticking every second. Gracefully falls back when the event
 * date is missing or has already passed.
 */
export function CountdownTimer({
  invite,
  primaryColor,
  accentColor,
  headingClass,
  isDark = false,
}: CountdownTimerProps) {
  const dates = getInviteEventDates(invite);
  const [timeLeft, setTimeLeft] = useState<TimeLeft | null>(() =>
    dates ? computeTimeLeft(dates.start) : null
  );

  useEffect(() => {
    const parsed = getInviteEventDates(invite);
    if (!parsed) {
      setTimeLeft(null);
      return;
    }
    setTimeLeft(computeTimeLeft(parsed.start));
    const timer = window.setInterval(() => {
      setTimeLeft(computeTimeLeft(parsed.start));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [invite.content.date, invite.content.time]);

  if (!timeLeft) return null;

  if (timeLeft.ended) {
    return (
      <div
        className="mx-auto max-w-md rounded-2xl border px-5 py-4 text-center text-sm font-medium"
        style={{ borderColor: `${accentColor}66`, color: primaryColor, backgroundColor: `${accentColor}14` }}
      >
        The celebration is here! Thank you for being part of this special day.
      </div>
    );
  }

  const units = [
    { label: 'Days', value: timeLeft.days },
    { label: 'Hours', value: timeLeft.hours },
    { label: 'Mins', value: timeLeft.minutes },
    { label: 'Secs', value: timeLeft.seconds },
  ];

  return (
    <div className="grid grid-cols-4 gap-1.5 sm:gap-3.5 max-w-md mx-auto">
      {units.map((unit, idx) => (
        <div
          key={unit.label}
          className="card-lift animate-fade-up flex flex-col items-center justify-center rounded-xl sm:rounded-2xl border px-1 py-2.5 sm:px-2 sm:py-4 backdrop-blur-sm min-w-0"
          style={{
            borderColor: `${accentColor}55`,
            backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.68)',
            animationDelay: `${idx * 75}ms`,
          }}
        >
          <span
            className={`${headingClass} text-[clamp(1.1rem,4.5vw,2rem)] font-semibold leading-none tabular-nums`}
            style={{ color: primaryColor }}
          >
            {String(unit.value).padStart(2, '0')}
          </span>
          <span className="mt-1 sm:mt-1.5 text-[9px] sm:text-xs font-semibold uppercase tracking-[0.12em] sm:tracking-[0.14em] opacity-70">
            {unit.label}
          </span>
        </div>
      ))}
    </div>
  );
}
