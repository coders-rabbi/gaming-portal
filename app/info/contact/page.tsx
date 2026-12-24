import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, ArrowUpRight, Mail, MapPin, Phone, type LucideIcon } from 'lucide-react';
import { ContactForm } from '@/components/portal/ContactForm';
import { SOCIAL_BRANDS } from '@/components/shell/SocialLinks';
import { JsonLd } from '@/components/seo/JsonLd';
import { CONTACT_INFO, mapsUrl } from '@/lib/contact';
import { SITE_CONFIG, SITE_URL, absoluteUrl, breadcrumbJsonLd, pageMetadata } from '@/lib/seo';

// This static route takes the place of the "contact" entry in app/info/[slug].
export const metadata: Metadata = pageMetadata({
  title: 'Contact Us',
  description:
    'Questions, game ideas or feedback? Email kiduland26@gmail.com or call +880 1575-130259. KiduLand offices in Barisal and Dhaka, Bangladesh.',
  path: '/info/contact',
  keywords: ['contact KiduLand', 'KiduLand support', 'kids games Bangladesh', 'educational games feedback'],
});

/** Main "Open in Maps" link points at the Dhaka office. */
const MAIN_ADDRESS = CONTACT_INFO.addresses[1].text;

export default function ContactPage() {
  const rows: { icon: LucideIcon; label: string; value: string; href: string; bubble: string; external?: boolean }[] = [
    {
      icon: Mail,
      label: 'Email us',
      value: CONTACT_INFO.email,
      href: `mailto:${CONTACT_INFO.email}`,
      bubble: 'bg-kl-pink text-[#3B0A24]',
    },
    {
      icon: Phone,
      label: 'Call us',
      value: CONTACT_INFO.phone,
      href: `tel:${CONTACT_INFO.phoneHref}`,
      bubble: 'bg-kl-lime text-[#14210A]',
    },
    ...CONTACT_INFO.addresses.map((address, i) => ({
      icon: MapPin,
      label: address.label,
      value: address.text,
      href: mapsUrl(address.text),
      bubble: i === 0 ? 'bg-kl-sky text-[#062033]' : 'bg-kl-yellow text-[#2B2200]',
      external: true,
    })),
  ];

  return (
    <div className="px-4 sm:px-6 lg:px-8 pt-5 sm:pt-6 pb-4">
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: 'Home', path: '/' },
            { name: 'Contact Us', path: '/info/contact' },
          ]),
          {
            '@context': 'https://schema.org',
            '@type': 'ContactPage',
            name: 'Contact KiduLand',
            url: absoluteUrl('/info/contact'),
            mainEntity: {
              '@type': 'Organization',
              name: SITE_CONFIG.name,
              url: SITE_URL,
              email: CONTACT_INFO.email,
              telephone: CONTACT_INFO.phoneHref,
              sameAs: CONTACT_INFO.social.map((s) => s.href),
              address: CONTACT_INFO.addresses.map((a) => ({
                '@type': 'PostalAddress',
                streetAddress: a.text.split(',')[0],
                addressLocality: a.text.split(',')[1]?.trim(),
                addressCountry: 'BD',
              })),
              contactPoint: {
                '@type': 'ContactPoint',
                contactType: 'customer support',
                email: CONTACT_INFO.email,
                telephone: CONTACT_INFO.phoneHref,
                availableLanguage: ['English', 'Bengali'],
              },
            },
          },
        ]}
      />

      <div className="mx-auto max-w-6xl">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-subtle hover:text-link transition-colors mb-5"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Home</span>
        </Link>

        <div className="grid gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-6">
          {/* ------------------------------------------------ contact information */}
          <section
            aria-labelledby="contact-heading"
            className="relative isolate flex flex-col overflow-hidden rounded-[28px] bg-gradient-to-br from-[#7C3AED] via-kl-violet to-[#6366F1] p-6 sm:p-8 text-white shadow-[0_20px_50px_-20px_rgba(139,92,246,0.8)]"
          >
            <Confetti />

            <p className="inline-flex w-fit items-center gap-2 rounded-full bg-white/15 px-3.5 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.18em] backdrop-blur-sm">
              <span className="h-2 w-2 rounded-full bg-kl-yellow" aria-hidden="true" />
              Contact information
            </p>

            <h1
              id="contact-heading"
              className="mt-5 font-display text-[2.6rem] leading-[1.02] font-extrabold sm:text-5xl text-balance"
            >
              We&rsquo;ve been waiting for{' '}
              <span className="relative inline-block text-kl-yellow">
                you!
                <svg
                  className="absolute -bottom-2 left-0 w-full"
                  viewBox="0 0 120 12"
                  fill="none"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path d="M3 8c20-6 40-6 58-2s38 4 56-3" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
                </svg>
              </span>
            </h1>
            <p className="mt-4 max-w-sm text-[15px] leading-relaxed text-white/85">
              Got a question, a cool game idea or something to tell us? Kids, parents and teachers — we read every
              message.
            </p>

            <ul className="mt-7 space-y-3">
              {rows.map(({ icon: Icon, label, value, href, bubble, external }) => (
                <li key={value}>
                  <a
                    href={href}
                    {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                    className="group flex items-center gap-3.5 rounded-2xl bg-white/10 p-2.5 pr-4 ring-1 ring-white/10 transition-all hover:bg-white/20 hover:ring-white/30 hover:-translate-y-0.5"
                  >
                    <span
                      className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl shadow-[0_6px_14px_-4px_rgba(0,0,0,0.35)] transition-transform group-hover:-rotate-6 group-hover:scale-105 ${bubble}`}
                    >
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[11px] font-bold uppercase tracking-wider text-white/65">{label}</span>
                      <span className="block break-words font-heading text-base font-bold leading-snug sm:text-[17px]">
                        {value}
                      </span>
                    </span>
                    {external && <span className="sr-only">(opens Google Maps in a new tab)</span>}
                  </a>
                </li>
              ))}
            </ul>

            <div className="mt-auto pt-8">
              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/20 pt-5">
                <ul className="flex items-center gap-2.5" aria-label="KiduLand on social media">
                  {CONTACT_INFO.social.map(({ name, href }) => {
                    const Icon = SOCIAL_BRANDS[name]?.icon;
                    if (!Icon) return null;
                    return (
                      <li key={name}>
                        <a
                          href={href}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`KiduLand on ${name}`}
                          className="grid h-11 w-11 place-items-center rounded-full bg-white text-kl-violet-deep transition-transform hover:-translate-y-1 hover:rotate-6"
                        >
                          <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                        </a>
                      </li>
                    );
                  })}
                </ul>
                <a
                  href={mapsUrl(MAIN_ADDRESS)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-11 items-center gap-1.5 rounded-full bg-kl-yellow px-5 text-sm font-extrabold text-[#2B2200] transition-transform hover:-translate-y-0.5"
                >
                  Open in Maps
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            </div>
          </section>

          {/* ----------------------------------------------------------- the form */}
          <section
            aria-labelledby="form-heading"
            className="rounded-[28px] border border-line bg-surface p-6 sm:p-8 lg:p-10 shadow-[0_2px_12px_rgba(23,37,84,0.04)]"
          >
            <p className="flex items-center gap-2.5 text-[11px] font-extrabold uppercase tracking-[0.18em] text-subtle">
              <span className="grid h-7 w-7 place-items-center rounded-full bg-kl-lime font-mono text-xs tracking-normal text-[#14210A]">
                01
              </span>
              Send a message
            </p>
            <h2 id="form-heading" className="mt-4 font-display text-4xl font-extrabold leading-tight text-ink sm:text-5xl">
              Start a <span className="kl-accent-lime">conversation.</span>
            </h2>
            <p className="mt-2 mb-7 text-sm sm:text-[15px] text-subtle">
              Fill in the form and we&rsquo;ll get back to you by email, usually within 2 working days.
            </p>

            <ContactForm />
          </section>
        </div>
      </div>
    </div>
  );
}

/** Playful floating shapes on the info card. Purely decorative. */
function Confetti() {
  return (
    <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
      <span className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-kl-pink/40 blur-3xl" />
      <span className="absolute -bottom-20 -left-10 h-64 w-64 rounded-full bg-kl-sky/35 blur-3xl" />
      <span className="absolute right-8 top-8 h-5 w-5 rotate-12 rounded-md bg-kl-yellow/90" />
      <span className="absolute right-20 top-20 h-3 w-3 rounded-full bg-kl-lime" />
      <span className="absolute right-6 top-28 h-0 w-0 border-x-[9px] border-b-[15px] border-x-transparent border-b-kl-orange/90 -rotate-12" />
      <svg className="absolute bottom-24 right-6 h-10 w-10 text-white/25" viewBox="0 0 24 24" fill="currentColor">
        <path d="M12 2l2.6 6.9L22 9.3l-5.6 4.8L18.2 22 12 18l-6.2 4 1.8-7.9L2 9.3l7.4-.4z" />
      </svg>
    </div>
  );
}
