"use client";

import React from 'react';
import { Search, X } from 'lucide-react';
import { Input } from '@/components/ui/input';

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit?: (value: string) => void;
  placeholder?: string;
  className?: string;
  compact?: boolean;
  ariaLabel?: string;
}

export function SearchBar({
  value,
  onChange,
  onSubmit,
  placeholder = 'Search math, word, science games...',
  className = '',
  compact = false,
  ariaLabel = 'Search educational games',
}: SearchBarProps) {
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (onSubmit) {
      onSubmit(value.trim());
    }
  };

  return (
    <form onSubmit={handleSubmit} className={`relative flex items-center ${className}`}>
      <Search
        className={`absolute left-3 text-[#A7B4D6] pointer-events-none ${
          compact ? 'w-4 h-4' : 'w-4 h-4'
        }`}
        aria-hidden="true"
      />
      <Input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
        className={`w-full bg-[#121F4A] border-white/15 text-white placeholder:text-[#A7B4D6]/80 focus-visible:border-[#FFD54F] focus-visible:ring-[#FFD54F]/20 rounded-xl ${
          compact ? 'h-9 pl-9 pr-8 text-sm' : 'h-11 pl-10 pr-9 text-sm sm:text-[15px]'
        }`}
      />
      {value.length > 0 && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="absolute right-2.5 p-1 rounded-md text-[#A7B4D6] hover:text-white hover:bg-[#243670] transition-colors"
        >
          <X className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      )}
    </form>
  );
}
