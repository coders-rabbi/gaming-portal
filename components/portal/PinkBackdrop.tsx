/**
 * Soft pink decorative illustrations fixed behind all page content.
 * Purely visual: hidden from assistive tech and never catches clicks.
 */

function Heart({ x, y, size, className = '', fill = '#F9A8D4' }: { x: number; y: number; size: number; className?: string; fill?: string }) {
  const s = size / 24;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path
        className={className}
        fill={fill}
        d="M12 21s-7.5-4.6-10-9.3C.3 8.3 2.4 4 6.4 4c2.3 0 3.9 1.3 5.6 3.3C13.7 5.3 15.3 4 17.6 4c4 0 6.1 4.3 4.4 7.7C19.5 16.4 12 21 12 21z"
      />
    </g>
  );
}

function Sparkle({ x, y, size, className = 'bp-twinkle', fill = '#FBCFE8', delay = 0 }: { x: number; y: number; size: number; className?: string; fill?: string; delay?: number }) {
  const s = size / 24;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path
        className={className}
        style={{ animationDelay: `${delay}s` }}
        fill={fill}
        d="M12 0c.9 6.2 5.8 11.1 12 12-6.2.9-11.1 5.8-12 12-.9-6.2-5.8-11.1-12-12C6.2 11.1 11.1 6.2 12 0z"
      />
    </g>
  );
}

export function PinkBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      {/* soft glows */}
      <div className="absolute -top-32 -left-24 h-[420px] w-[420px] rounded-full bg-pink-400/20 blur-3xl" />
      <div className="absolute top-1/3 -right-32 h-[480px] w-[480px] rounded-full bg-fuchsia-400/15 blur-3xl" />
      <div className="absolute -bottom-40 left-1/4 h-[420px] w-[520px] rounded-full bg-rose-300/20 blur-3xl" />

      {/* left side illustrations */}
      <svg className="absolute left-0 top-24 h-[85vh] w-56 opacity-70 hidden md:block" viewBox="0 0 220 800" fill="none">
        {/* ringed planet */}
        <g className="bp-float-slow">
          <circle cx="70" cy="120" r="34" fill="#F472B6" opacity="0.55" />
          <circle cx="60" cy="108" r="9" fill="#FBCFE8" opacity="0.6" />
          <ellipse cx="70" cy="122" rx="58" ry="13" stroke="#F9A8D4" strokeWidth="5" opacity="0.7" transform="rotate(-18 70 122)" />
        </g>
        <Heart x={140} y={250} size={34} className="bp-float" />
        <Sparkle x={30} y={300} size={22} delay={0.6} />
        {/* bubbles */}
        <circle cx="50" cy="440" r="16" stroke="#F9A8D4" strokeWidth="3" opacity="0.6" />
        <circle cx="86" cy="476" r="8" stroke="#F9A8D4" strokeWidth="3" opacity="0.5" />
        <circle cx="62" cy="508" r="5" fill="#FBCFE8" opacity="0.6" />
        {/* cloud */}
        <g className="bp-float" style={{ animationDelay: '2s' }}>
          <path d="M40 640c0-16 13-28 29-28 9-15 33-17 45-2 18-3 32 10 32 26 0 2 0 4-1 6H42c-1-1-2-1-2-2z" fill="#FBCFE8" opacity="0.45" />
        </g>
        <Sparkle x={150} y={560} size={16} fill="#F9A8D4" delay={1.4} />
        <Heart x={20} y={730} size={22} fill="#F472B6" className="bp-float-slow" />
      </svg>

      {/* right side illustrations */}
      <svg className="absolute right-0 top-16 h-[90vh] w-56 opacity-70 hidden md:block" viewBox="0 0 220 800" fill="none">
        <Sparkle x={150} y={60} size={28} delay={0.2} />
        {/* gamepad */}
        <g className="bp-float" transform="translate(70 150)">
          <path d="M22 0h76c14 0 24 10 27 24l10 44c3 14-7 26-20 26-9 0-15-5-20-13l-6-9H31l-6 9c-5 8-11 13-20 13-13 0-23-12-20-26L-5 24C-2 10 8 0 22 0z" fill="#F472B6" opacity="0.45" />
          <rect x="20" y="30" width="26" height="8" rx="3" fill="#FDF2F8" opacity="0.8" />
          <rect x="29" y="21" width="8" height="26" rx="3" fill="#FDF2F8" opacity="0.8" />
          <circle cx="86" cy="28" r="6" fill="#FDF2F8" opacity="0.8" />
          <circle cx="100" cy="42" r="6" fill="#FDF2F8" opacity="0.8" />
        </g>
        <Heart x={30} y={320} size={28} fill="#FBCFE8" className="bp-float-slow" />
        {/* star */}
        <g className="bp-float" style={{ animationDelay: '1s' }}>
          <path d="M150 400l11 22 24 4-17 17 4 24-22-11-22 11 4-24-17-17 24-4z" fill="#F9A8D4" opacity="0.6" />
        </g>
        <Sparkle x={50} y={500} size={18} fill="#F9A8D4" delay={1.1} />
        {/* dotted swirl */}
        <path d="M40 620c30-40 90-40 110 0s-40 60-60 30" stroke="#F9A8D4" strokeWidth="4" strokeDasharray="2 12" strokeLinecap="round" opacity="0.7" />
        <Heart x={150} y={700} size={36} fill="#F472B6" className="bp-float" />
        <Sparkle x={90} y={740} size={14} delay={2} />
      </svg>

      {/* small accents for mobile */}
      <svg className="absolute right-3 top-28 h-24 w-24 opacity-60 md:hidden" viewBox="0 0 100 100" fill="none">
        <Sparkle x={60} y={0} size={22} />
        <Heart x={10} y={40} size={26} className="bp-float" />
      </svg>
      <svg className="absolute left-3 bottom-24 h-24 w-24 opacity-60 md:hidden" viewBox="0 0 100 100" fill="none">
        <Heart x={50} y={10} size={22} fill="#F472B6" className="bp-float-slow" />
        <Sparkle x={10} y={60} size={18} delay={1} />
      </svg>
    </div>
  );
}
