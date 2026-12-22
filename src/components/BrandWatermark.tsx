interface BrandWatermarkProps {
  /** Subtle tint suitable for light or dark invitation backgrounds. */
  subtle?: boolean;
  className?: string;
}

/**
 * Reusable developer signature watermark (`</> by Pushkar Patil`) placed in
 * page footers across InviteCraft.
 */
export function BrandWatermark({ subtle = false, className = '' }: BrandWatermarkProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-medium tracking-wide select-none ${
        subtle
          ? 'border border-current/15 opacity-75'
          : 'border border-slate-200 bg-slate-50 text-slate-600'
      } ${className}`}
    >
      <code className="font-mono font-bold text-[11px] leading-none opacity-90">&lt;/&gt;</code>
      <span>by</span>
      <strong className="font-semibold tracking-tight">Pushkar Patil</strong>
    </span>
  );
}
