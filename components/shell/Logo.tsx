import Link from 'next/link';

/** Crown mark used on its own in the collapsed sidebar and as the favicon shape. */
export function LogoMark({ className = '', uid = 'kl' }: { className?: string; uid?: string }) {
  // Each copy needs its own gradient ids: a hidden copy's ids would otherwise win.
  const bg = `${uid}-mark-bg`;
  const crown = `${uid}-mark-crown`;
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={bg} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#A78BFA" />
          <stop offset="1" stopColor="#6D28D9" />
        </linearGradient>
        <linearGradient id={crown} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FDE047" />
          <stop offset="1" stopColor="#FB923C" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="11" fill={`url(#${bg})`} />
      <path
        d="M9 15.5l5.2 4.2L20 11l5.8 8.7 5.2-4.2-2.3 12.5H11.3z"
        fill={`url(#${crown})`}
        stroke="#7C2D12"
        strokeOpacity=".25"
        strokeWidth="1"
        strokeLinejoin="round"
      />
      <rect x="11.3" y="29" width="17.4" height="3.2" rx="1.6" fill="#FDE047" />
    </svg>
  );
}

/** "KiduLand" wordmark with its crown. */
export function Logo({
  compact = false,
  className = '',
  uid = 'kl',
}: {
  compact?: boolean;
  className?: string;
  /** Unique per copy on the page (gradient ids). */
  uid?: string;
}) {
  return (
    <Link
      href="/"
      aria-label="KiduLand home"
      className={`group inline-flex items-center gap-2.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kl-violet ${className}`}
    >
      <LogoMark uid={uid} className="w-9 h-9 shrink-0 drop-shadow-[0_4px_12px_rgba(139,92,246,0.45)] transition-transform duration-200 group-hover:-rotate-6 group-hover:scale-105" />
      {!compact && (
        <span className="font-heading text-[22px] font-bold leading-none tracking-tight">
          <span className="text-white">Kidu</span>
          <span className="bg-gradient-to-r from-kl-sky to-kl-lime bg-clip-text text-transparent">Land</span>
        </span>
      )}
    </Link>
  );
}
