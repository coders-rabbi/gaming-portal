import Image from 'next/image';
import Link from 'next/link';

/**
 * The KiduLand logo: the wordmark, or just the "K" icon where space is tight
 * (collapsed sidebar). Image files live in public/brand/ — replace them to change the logo.
 */
export function Logo({ compact = false, className = '' }: { compact?: boolean; className?: string }) {
  return (
    <Link
      href="/"
      aria-label="KiduLand home"
      className={`group inline-flex shrink-0 items-center rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kl-violet ${className}`}
    >
      {compact ? (
        <Image
          src="/brand/mark.webp"
          alt="KiduLand"
          width={128}
          height={128}
          unoptimized
          priority
          className="h-10 w-10 transition-transform duration-200 group-hover:-rotate-6 group-hover:scale-105"
        />
      ) : (
        <Image
          src="/brand/wordmark.webp"
          alt="KiduLand"
          width={480}
          height={152}
          unoptimized
          priority
          className="h-10 w-auto max-w-none sm:h-11 lg:h-[52px] transition-transform duration-200 group-hover:scale-105"
        />
      )}
    </Link>
  );
}
