"use client";

import React from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';
import { Gamepad2 } from 'lucide-react';
import {
  categoryAccent,
  gameCountLabel,
  libraryCategoryHref,
  type LibraryCategory,
} from '@/types/gameLibrary';

interface CategoryCardProps {
  category: LibraryCategory;
  index?: number;
}

export function CategoryCard({ category, index = 0 }: CategoryCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{
        duration: 0.24,
        delay: Math.min(index * 0.03, 0.2),
        ease: [0.16, 1, 0.3, 1],
      }}
      whileHover={{ y: -3 }}
    >
      <Link
        href={libraryCategoryHref(category.slug)}
        className="group flex items-center gap-3.5 p-4 rounded-xl bg-surface border border-line hover:bg-soft hover:shadow-[0_12px_28px_rgba(0,0,0,0.35)] hover:border-[#FFD54F]/60 transition-all duration-200 h-full"
      >
        <div
          className={`w-11 h-11 rounded-xl ${categoryAccent(category.slug)} flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105`}
        >
          <Gamepad2 className="w-5 h-5" aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="font-heading text-sm sm:text-[15px] font-bold text-ink group-hover:text-highlight transition-colors truncate">
            {category.name}
          </h3>
          <p className="text-xs text-subtle mt-0.5 font-mono tabular-nums">
            {gameCountLabel(category.games.length)}
          </p>
        </div>
      </Link>
    </motion.div>
  );
}
