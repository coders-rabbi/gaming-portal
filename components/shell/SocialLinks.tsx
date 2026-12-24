import { Facebook, Instagram, Youtube, type LucideIcon } from 'lucide-react';
import { CONTACT_INFO } from '@/lib/contact';

/** Icon and brand colour for each network in CONTACT_INFO.social. */
export const SOCIAL_BRANDS: Record<string, { icon: LucideIcon; color: string }> = {
  Facebook: { icon: Facebook, color: '#1877F2' },
  YouTube: { icon: Youtube, color: '#FF0033' },
  Instagram: { icon: Instagram, color: '#E4405F' },
};

/**
 * Small round social buttons (sidebar and footer). They take the network's
 * colour on hover. Links come from lib/contact.ts.
 */
export function SocialLinks({ className = '' }: { className?: string }) {
  return (
    <ul className={`flex items-center gap-2 ${className}`} aria-label="KiduLand on social media">
      {CONTACT_INFO.social.map(({ name, href }) => {
        const brand = SOCIAL_BRANDS[name];
        if (!brand) return null;
        const Icon = brand.icon;
        return (
          <li key={name}>
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`KiduLand on ${name}`}
              title={name}
              style={{ '--brand': brand.color } as React.CSSProperties}
              className="grid h-8 w-8 place-items-center rounded-full bg-white/[0.06] text-subtle ring-1 ring-white/10 transition-all hover:-translate-y-0.5 hover:bg-[var(--brand)] hover:text-white hover:ring-transparent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kl-sky"
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
            </a>
          </li>
        );
      })}
    </ul>
  );
}
