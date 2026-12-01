import AdBanner from "../ads/AdBanner";

interface AdvertisementPlaceholderProps {
  variant: "banner" | "sidebar" | "listing" | "details";
  className?: string;
}

const DEFAULT_KEY = "06f5f68e7a57ff52413caf7c0bda5c8f";

const AD_CONFIG: Record<
  AdvertisementPlaceholderProps["variant"],
  { width: number; height: number; adKey: string }
> = {
  // 728x90 এর key পেলে শুধু এখানে বদলালেই হবে: width: 728, height: 90, adKey: 'নতুন_key'
  banner: { width: 728, height: 90, adKey: "19dd77840952e69b112c74461acc41d4" },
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
