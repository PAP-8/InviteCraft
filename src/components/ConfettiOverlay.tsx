import { useMemo } from 'react';

interface ConfettiOverlayProps {
  enabled: boolean;
  primaryColor?: string;
  accentColor?: string;
}

/**
 * Lightweight CSS-only confetti particles so Vibrant Birthday themes feel
 * celebratory without pulling in a canvas animation library or slowing down
 * mobile CPUs. Respects `pointer-events-none` so taps always reach buttons.
 */
export function ConfettiOverlay({
  enabled,
  primaryColor = '#6D28D9',
  accentColor = '#EC4899',
}: ConfettiOverlayProps) {
  const pieces = useMemo(() => {
    const palette = [primaryColor, accentColor, '#F59E0B', '#10B981', '#3B82F6', '#FB7185'];
    return Array.from({ length: 28 }, (_, idx) => ({
      id: idx,
      left: `${(idx * 3.7 + (idx % 3) * 4) % 98}%`,
      delay: `${(idx * 0.27) % 4.5}s`,
      duration: `${3.8 + (idx % 5) * 0.65}s`,
      size: 6 + (idx % 4) * 2,
      color: palette[idx % palette.length],
      round: idx % 3 === 0,
    }));
  }, [primaryColor, accentColor]);

  if (!enabled) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden z-10"
    >
      {pieces.map((p) => (
        <span
          key={p.id}
          className="absolute -top-4 animate-confetti-fall"
          style={{
            left: p.left,
            width: `${p.size}px`,
            height: p.round ? `${p.size}px` : `${p.size * 1.6}px`,
            backgroundColor: p.color,
            borderRadius: p.round ? '9999px' : '2px',
            animationDelay: p.delay,
            animationDuration: p.duration,
            opacity: 0.85,
          }}
        />
      ))}
    </div>
  );
}
