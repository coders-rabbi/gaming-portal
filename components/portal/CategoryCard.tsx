"use client";

import React from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';
import {
  BookOpen,
  Brain,
  Calculator,
  Compass,
  Cpu,
  Crown,
  FlaskConical,
  Layers,
  Palette,
  Puzzle,
} from 'lucide-react';
import type { Category, CategoryIconKey } from '@/types/portal';

const CATEGORY_ICONS: Record<CategoryIconKey, React.ComponentType<{ className?: string }>> = {
  Calculator,
  Puzzle,
  Brain,
  Layers,
  FlaskConical,
  Compass,
  Crown,
  BookOpen,
  Cpu,
  Palette,
};

export function CategoryIcon({
  iconKey,
  className = 'w-5 h-5',
}: {
  iconKey: CategoryIconKey;
  className?: string;
}) {
  const IconComponent = CATEGORY_ICONS[iconKey];
  return <IconComponent className={className} aria-hidden="true" />;
}

interface CategoryCardProps {
  category: Category;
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
        href={`/categories/${category.slug}`}
        className="group flex items-center gap-3.5 p-4 rounded-xl bg-[#121F4A] border border-white/10 hover:bg-[#1B2B5E] hover:shadow-[0_12px_28px_rgba(0,0,0,0.35)] hover:border-[#FFD54F]/60 transition-all duration-200 h-full"
      >
        <div
          className={`w-11 h-11 rounded-xl ${category.softBgClass} ${category.iconColorClass} flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105`}
        >
          <CategoryIcon iconKey={category.iconKey} className="w-5 h-5" />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="font-heading text-sm sm:text-[15px] font-bold text-white group-hover:text-[#FFD54F] transition-colors truncate">
            {category.name}
          </h3>
          <p className="text-xs text-[#A7B4D6] mt-0.5 font-mono tabular-nums">
            {category.gameCount} games
          </p>
        </div>
      </Link>
    </motion.div>
  );
}
