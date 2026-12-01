import { Sparkles } from 'lucide-react';

interface AdvertisementPlaceholderProps {
  variant: 'banner' | 'sidebar' | 'listing' | 'details';
  className?: string;
}

const AD_SPECS: Record<
  AdvertisementPlaceholderProps['variant'],
  { title: string; dimensions: string; containerClass: string }
> = {
  banner: {
    title: 'Family-Safe Educational Partner Banner',
    dimensions: '728 × 90 Responsive Ad Slot',
    containerClass: 'min-h-[96px] py-4 px-6 flex-col sm:flex-row',
  },
  sidebar: {
    title: 'Kid-Safe Sponsor Space',
    dimensions: '300 × 250 Sidebar Ad Slot',
    containerClass: 'min-h-[250px] p-6 flex-col text-center',
  },
  listing: {
    title: 'Curated Learning Partner Spot',
    dimensions: 'In-Feed Listing Ad Slot',
    containerClass: 'min-h-[104px] py-4 px-6 flex-col sm:flex-row',
  },
  details: {
    title: 'Game Page Sponsor Banner',
    dimensions: 'Game Details Ad Slot',
    containerClass: 'min-h-[96px] py-4 px-6 flex-col sm:flex-row',
  },
};

export function AdvertisementPlaceholder({
  variant,
  className = '',
}: AdvertisementPlaceholderProps) {
  const spec = AD_SPECS[variant];

  return (
    <aside
      aria-label="Advertisement placeholder"
      className={`w-full rounded-xl border border-dashed border-[#CBD5E1] bg-white/75 flex items-center justify-between gap-3 ${spec.containerClass} ${className}`}
    >
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg bg-[#E8F1FF] text-[#3563E9] flex items-center justify-center shrink-0">
          <Sparkles className="w-4 h-4" aria-hidden="true" />
        </div>
        <div className={variant === 'sidebar' ? 'text-center' : 'text-left'}>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
            Advertisement
          </p>
          <p className="text-sm font-semibold text-[#172554] mt-0.5">{spec.title}</p>
        </div>
      </div>
      <span className="text-xs font-mono tabular-nums text-[#64748B] shrink-0">
        {spec.dimensions}
      </span>
    </aside>
  );
}
