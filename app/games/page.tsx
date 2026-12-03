import { Suspense } from 'react';
import { AllGamesClient } from '@/components/portal/AllGamesClient';

export default function AllGamesPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="h-10 w-64 rounded-lg bg-[#243670] animate-pulse mb-4" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-8">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="aspect-video rounded-xl bg-[#121F4A] border border-white/10" />
            ))}
          </div>
        </div>
      }
    >
      <AllGamesClient />
    </Suspense>
  );
}
