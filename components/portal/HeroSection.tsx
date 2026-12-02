"use client";

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { motion } from 'motion/react';
import { ArrowRight, BookOpen, Compass, Puzzle, Star } from 'lucide-react';
import heroIllustration from '@/src/assets/images/hero_learning_arcade_1796111281478.jpg';

export function HeroSection() {
  return (
    <section className="relative overflow-hidden bg-white border-b border-[#E2E8F0]">
      {/* Subtle geometric color wash */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_20%,rgba(85,200,245,0.16),transparent_45%),radial-gradient(circle_at_10%_85%,rgba(255,213,79,0.14),transparent_40%)]"
      />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          {/* Left Copy Column */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 flex flex-col justify-center"
          >
            <p className="text-xs sm:text-sm font-semibold text-[#3563E9] tracking-wide">
              Educational Gaming Portal · Ages 5–15
            </p>

            <h1 className="mt-2.5 font-heading text-3xl sm:text-4xl lg:text-[46px] font-bold tracking-tight text-[#172554] leading-[1.12] text-balance">
              Play for Fun having Learn
            </h1>

            <p className="mt-4 text-base sm:text-[17px] text-[#64748B] leading-relaxed max-w-xl">
              Discover exciting games, explore new challenges, and learn something new while having fun!
            </p>

            {/* Primary & Secondary CTAs */}
            <div className="mt-7 flex flex-wrap items-center gap-3.5">
              <Link
                href="/games"
                className="inline-flex items-center justify-center gap-2 h-11 px-6 rounded-xl bg-[#3563E9] text-white text-sm sm:text-[15px] font-semibold shadow-[0_6px_18px_rgba(53,99,233,0.28)] hover:bg-[#2851CC] hover:-translate-y-0.5 transition-all whitespace-nowrap shrink-0"
              >
                <span>Explore Games</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>

              <Link
                href="/categories"
                className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl bg-[#F5F8FF] border border-[#DCE5F2] text-[#172554] text-sm sm:text-[15px] font-semibold hover:border-[#3563E9]/45 hover:bg-[#E8F1FF] transition-all whitespace-nowrap shrink-0"
              >
                <Compass className="w-4 h-4 text-[#3563E9]" aria-hidden="true" />
                <span>Browse Categories</span>
              </Link>
            </div>

            {/* Clean inline educational highlights */}
            <div className="mt-8 pt-6 border-t border-[#E2E8F0] grid grid-cols-3 gap-4 max-w-lg">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-[#FFD54F]/30 text-[#B45309] flex items-center justify-center shrink-0">
                  <Star className="w-4 h-4" aria-hidden="true" />
                </div>
                <div>
                  <p className="font-heading text-sm font-bold text-[#172554] tabular-nums">180+</p>
                  <p className="text-xs text-[#64748B]">Curated Games</p>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-[#55C8F5]/20 text-[#0284C7] flex items-center justify-center shrink-0">
                  <Puzzle className="w-4 h-4" aria-hidden="true" />
                </div>
                <div>
                  <p className="font-heading text-sm font-bold text-[#172554] tabular-nums">10</p>
                  <p className="text-xs text-[#64748B]">Skill Worlds</p>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-[#48C78E]/20 text-[#15803D] flex items-center justify-center shrink-0">
                  <BookOpen className="w-4 h-4" aria-hidden="true" />
                </div>
                <div>
                  <p className="font-heading text-sm font-bold text-[#172554]">100%</p>
                  <p className="text-xs text-[#64748B]">Kid-Safe</p>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Right Illustration Column */}
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.4, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 flex items-stretch"
          >
            <div className="relative w-full aspect-video lg:aspect-auto lg:min-h-[340px] rounded-2xl overflow-hidden border border-[#E2E8F0] bg-[#F5F8FF] shadow-[0_14px_34px_rgba(23,37,84,0.08)]">
              <Image
                src={heroIllustration}
                alt="Playful educational illustration with puzzle blocks, open books, stars, numbers, telescope, and owl mascot"
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
                referrerPolicy="no-referrer"
              />
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
