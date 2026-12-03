"use client";

import React from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { EDUCATIONAL_PILLARS } from '@/data/educational';
import { SectionHeading } from '@/components/portal/SectionHeading';
import type { EducationalPillar } from '@/types/portal';

function EducationalIllustration({ theme }: { theme: EducationalPillar['theme'] }) {
  switch (theme) {
    case 'math':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14 shrink-0" aria-hidden="true">
          <rect width="80" height="80" rx="18" fill="#E8F1FF" />
          <rect x="14" y="14" width="22" height="22" rx="6" fill="#3563E9" />
          <path d="M25 20V30M20 25H30" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" />
          <rect x="44" y="14" width="22" height="22" rx="6" fill="#FFD54F" />
          <path d="M49 25H61" stroke="#172554" strokeWidth="2.8" strokeLinecap="round" />
          <rect x="14" y="44" width="22" height="22" rx="6" fill="#55C8F5" />
          <path d="M20 50L30 60M30 50L20 60" stroke="#172554" strokeWidth="2.8" strokeLinecap="round" />
          <rect x="44" y="44" width="22" height="22" rx="6" fill="#48C78E" />
          <path d="M50 52H60M50 58H60" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" />
        </svg>
      );
    case 'vocabulary':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14 shrink-0" aria-hidden="true">
          <rect width="80" height="80" rx="18" fill="#E6F7FE" />
          <rect x="14" y="20" width="28" height="40" rx="6" fill="#FFFFFF" stroke="#3563E9" strokeWidth="2.5" />
          <rect x="38" y="20" width="28" height="40" rx="6" fill="#FFFFFF" stroke="#3563E9" strokeWidth="2.5" />
          <text x="28" y="46" textAnchor="middle" fill="#3563E9" fontSize="18" fontWeight="800">A</text>
          <text x="52" y="46" textAnchor="middle" fill="#48C78E" fontSize="18" fontWeight="800">Z</text>
          <circle cx="40" cy="18" r="6" fill="#FFD54F" />
        </svg>
      );
    case 'knowledge':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14 shrink-0" aria-hidden="true">
          <rect width="80" height="80" rx="18" fill="#FEF9C3" />
          <circle cx="40" cy="40" r="22" fill="#55C8F5" stroke="#172554" strokeWidth="2.5" />
          <path d="M26 36 Q38 28 46 38 T56 46" fill="none" stroke="#48C78E" strokeWidth="6" strokeLinecap="round" />
          <circle cx="40" cy="40" r="22" fill="none" stroke="#172554" strokeWidth="2.5" />
          <path d="M22 64 H58" stroke="#3563E9" strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      );
    case 'science':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14 shrink-0" aria-hidden="true">
          <rect width="80" height="80" rx="18" fill="#DCFCE7" />
          <path d="M33 18 H47 V32 L58 54 C60 58 57 62 52 62 H28 C23 62 20 58 22 54 L33 32 Z" fill="#FFFFFF" stroke="#172554" strokeWidth="2.5" />
          <path d="M25 48 H55 L57 54 C58 57 56 60 52 60 H28 C24 60 22 57 23 54 Z" fill="#48C78E" />
          <circle cx="37" cy="40" r="3" fill="#55C8F5" />
          <circle cx="44" cy="34" r="2.5" fill="#FFD54F" />
        </svg>
      );
    case 'problem-solving':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14 shrink-0" aria-hidden="true">
          <rect width="80" height="80" rx="18" fill="#E8F1FF" />
          <circle cx="40" cy="34" r="16" fill="#FFD54F" stroke="#172554" strokeWidth="2.5" />
          <rect x="33" y="50" width="14" height="10" rx="3" fill="#3563E9" />
          <path d="M40 12 V15 M20 34 H17 M63 34 H60 M25 20 L23 18 M55 20 L57 18" stroke="#3563E9" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'memory':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14 shrink-0" aria-hidden="true">
          <rect width="80" height="80" rx="18" fill="#E0F7FA" />
          <rect x="15" y="22" width="26" height="36" rx="6" fill="#3563E9" transform="rotate(-8 28 40)" />
          <rect x="38" y="20" width="26" height="36" rx="6" fill="#FFFFFF" stroke="#172554" strokeWidth="2.5" transform="rotate(6 51 38)" />
          <path d="M51 30 L53.5 35 L59 35.8 L55 39.6 L56 45 L51 42.3 L46 45 L47 39.6 L43 35.8 L48.5 35 Z" fill="#FFD54F" />
        </svg>
      );
  }
}

export function EducationalSection() {
  return (
    <section aria-labelledby="educational-focus-heading" className="py-10 sm:py-12">
      <SectionHeading
        title="Learn Core Skills Through Play"
        subtitle="Every game supports real school readiness and curiosity across six foundational learning pillars."
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
        {EDUCATIONAL_PILLARS.map((pillar, idx) => (
          <motion.div
            key={pillar.id}
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{
              duration: 0.25,
              delay: Math.min(idx * 0.04, 0.2),
              ease: [0.16, 1, 0.3, 1],
            }}
            className="h-full"
          >
            <Link
              href={`/categories/${pillar.targetCategorySlug}`}
              className="group h-full flex flex-col justify-between p-5 rounded-xl bg-[#121F4A] border border-white/10 hover:-translate-y-1 hover:bg-[#1B2B5E] hover:shadow-[0_14px_30px_rgba(0,0,0,0.35)] hover:border-[#FFD54F]/60 transition-all duration-200"
            >
              <div className="flex items-start gap-4">
                <EducationalIllustration theme={pillar.theme} />
                <div className="min-w-0 flex-1">
                  <h3 className="font-heading text-lg font-bold text-white group-hover:text-[#FFD54F] transition-colors">
                    {pillar.title}
                  </h3>
                  <p className="text-xs font-mono tabular-nums text-[#A7B4D6] mt-0.5">
                    {pillar.skillsCount}
                  </p>
                  <p className="mt-2.5 text-sm text-[#A7B4D6] leading-relaxed">
                    {pillar.description}
                  </p>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#FFD54F]">
                <span>Explore activities</span>
                <ArrowRight
                  className="w-4 h-4 transition-transform group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </div>
            </Link>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
