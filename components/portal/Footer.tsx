import Link from 'next/link';
import { FOOTER_LINKS } from '@/components/shell/nav';

export function Footer() {
  return (
    <footer className="mt-14 border-t border-white/[0.06] mb-16 md:mb-0">
      <div className="px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-center text-xs text-subtle">
        <p>
          © {new Date().getFullYear()} <span className="font-bold text-ink">KiduLand</span> — free browser games for
          ages 5–17.
        </p>
        {/* The desktop sidebar carries these links itself */}
        <ul className="flex lg:hidden flex-wrap items-center justify-center gap-x-4 gap-y-1">
          {FOOTER_LINKS.map((link) => (
            <li key={link.href}>
              <Link href={link.href} className="font-semibold hover:text-white">
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
        <p>
          Powered by{' '}
          <a
            href="https://mntechdigital.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-link hover:underline"
          >
            MN Tech Digital
          </a>
        </p>
      </div>
    </footer>
  );
}
