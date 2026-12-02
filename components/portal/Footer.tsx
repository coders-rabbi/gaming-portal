import Link from 'next/link';
import { Globe, Instagram, Mail, Youtube } from 'lucide-react';

export function Footer() {
  return (
    <footer className="bg-white border-t border-[#E2E8F0] mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-10">
          {/* Brand Summary */}
          <div className="md:col-span-4 space-y-3">
            <Link
              href="/"
              className="inline-block font-heading text-2xl font-bold tracking-tight text-[#172554]"
            >
              Bright<span className="text-[#3563E9]">Play</span>
            </Link>
            <p className="text-sm font-semibold text-[#3563E9]">
              Play for Fun having Learn
            </p>
            <p className="text-sm text-[#64748B] leading-relaxed max-w-sm">
              A safe, colorful, and curated educational gaming portal built for curious learners aged 5 to 15.
            </p>

            {/* Social Media Icons */}
            <div className="pt-2 flex items-center gap-2.5">
              <Link
                href="/info/contact"
                aria-label="Visit BrightPlay Web Community"
                className="w-9 h-9 rounded-lg bg-[#F5F8FF] border border-[#E2E8F0] text-[#64748B] hover:text-[#3563E9] hover:border-[#3563E9]/40 flex items-center justify-center transition-colors"
              >
                <Globe className="w-4 h-4" aria-hidden="true" />
              </Link>
              <Link
                href="/info/contact"
                aria-label="BrightPlay YouTube channel"
                className="w-9 h-9 rounded-lg bg-[#F5F8FF] border border-[#E2E8F0] text-[#64748B] hover:text-[#3563E9] hover:border-[#3563E9]/40 flex items-center justify-center transition-colors"
              >
                <Youtube className="w-4 h-4" aria-hidden="true" />
              </Link>
              <Link
                href="/info/contact"
                aria-label="BrightPlay Instagram"
                className="w-9 h-9 rounded-lg bg-[#F5F8FF] border border-[#E2E8F0] text-[#64748B] hover:text-[#3563E9] hover:border-[#3563E9]/40 flex items-center justify-center transition-colors"
              >
                <Instagram className="w-4 h-4" aria-hidden="true" />
              </Link>
              <Link
                href="/info/contact"
                aria-label="Email BrightPlay support"
                className="w-9 h-9 rounded-lg bg-[#F5F8FF] border border-[#E2E8F0] text-[#64748B] hover:text-[#3563E9] hover:border-[#3563E9]/40 flex items-center justify-center transition-colors"
              >
                <Mail className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* Explore Links */}
          <div className="md:col-span-3 space-y-3">
            <h3 className="font-heading text-sm font-bold text-[#172554]">
              Explore Portal
            </h3>
            <ul className="space-y-2.5 text-sm text-[#64748B]">
              <li>
                <Link href="/games" className="hover:text-[#3563E9] transition-colors">
                  All Games
                </Link>
              </li>
              <li>
                <Link href="/new-games" className="hover:text-[#3563E9] transition-colors">
                  New Games
                </Link>
              </li>
              <li>
                <Link href="/categories" className="hover:text-[#3563E9] transition-colors">
                  Game Categories
                </Link>
              </li>
              <li>
                <Link href="/dashboard" className="hover:text-[#3563E9] transition-colors">
                  Learner Dashboard
                </Link>
              </li>
            </ul>
          </div>

          {/* Trust & Policies */}
          <div className="md:col-span-3 space-y-3">
            <h3 className="font-heading text-sm font-bold text-[#172554]">
              Company & Safety
            </h3>
            <ul className="space-y-2.5 text-sm text-[#64748B]">
              <li>
                <Link href="/info/about" className="hover:text-[#3563E9] transition-colors">
                  About Us
                </Link>
              </li>
              <li>
                <Link href="/info/contact" className="hover:text-[#3563E9] transition-colors">
                  Contact
                </Link>
              </li>
              <li>
                <Link href="/info/safety" className="hover:text-[#3563E9] transition-colors">
                  Safety Guidelines
                </Link>
              </li>
              <li>
                <Link href="/info/privacy" className="hover:text-[#3563E9] transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/info/terms" className="hover:text-[#3563E9] transition-colors">
                  Terms &amp; Conditions
                </Link>
              </li>
            </ul>
          </div>

          {/* Account Links */}
          <div className="md:col-span-2 space-y-3">
            <h3 className="font-heading text-sm font-bold text-[#172554]">
              Account
            </h3>
            <ul className="space-y-2.5 text-sm text-[#64748B]">
              <li>
                <Link href="/login" className="hover:text-[#3563E9] transition-colors">
                  Login
                </Link>
              </li>
              <li>
                <Link href="/signup" className="hover:text-[#3563E9] transition-colors">
                  Sign Up
                </Link>
              </li>
              <li>
                <Link href="/forgot-password" className="hover:text-[#3563E9] transition-colors">
                  Reset Password
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-[#E2E8F0] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#64748B]">
          <p>© 2026 BrightPlay Educational Games. All rights reserved.</p>
          <p>Designed for children aged 5–15 · Play for Fun with Learn</p>
        </div>
      </div>
    </footer>
  );
}
