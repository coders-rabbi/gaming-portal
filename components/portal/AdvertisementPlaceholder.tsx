import AdBanner from "../ads/AdBanner";

interface AdvertisementPlaceholderProps {
  variant: "banner" | "sidebar" | "listing" | "details";
  className?: string;
}

// 300x250
const DEFAULT_KEY = "1fb418e93ac48e300b445576a834a32b";

const AD_CONFIG: Record<
  AdvertisementPlaceholderProps["variant"],
  { width: number; height: number; adKey: string }
> = {
  // 728x90
  banner: { width: 728, height: 90, adKey: "0d55aa4ccfe9d3faaa40ea5aa61901c0" },
  sidebar: { width: 300, height: 250, adKey: DEFAULT_KEY },
  listing: { width: 300, height: 250, adKey: DEFAULT_KEY },
  details: { width: 300, height: 250, adKey: DEFAULT_KEY },
};

export function AdvertisementPlaceholder({
  variant,
  className = "",
}: AdvertisementPlaceholderProps) {
  return <AdBanner className={className} {...AD_CONFIG[variant]} />;
}
