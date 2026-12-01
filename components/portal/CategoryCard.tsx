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
        className="group flex items-center gap-3.5 p-4 rounded-xl bg-white border border-[#E2E8F0] shadow-[0_2px_8px_rgba(23,37,84,0.03)] hover:shadow-[0_10px_24px_rgba(53,99,233,0.1)] hover:border-[#3563E9]/40 transition-all duration-200 h-full"
      >
        <div
          className={`w-11 h-11 rounded-xl ${category.softBgClass} ${category.iconColorClass} flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105`}
        >
          <CategoryIcon iconKey={category.iconKey} className="w-5 h-5" />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="font-heading text-sm sm:text-[15px] font-bold text-[#172554] group-hover:text-[#3563E9] transition-colors truncate">
            {category.name}
          </h3>
          <p className="text-xs text-[#64748B] mt-0.5 font-mono tabular-nums">
            {category.gameCount} games
          </p>
        </div>
      </Link>
    </motion.div>
  );
}
