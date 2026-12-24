/** KiduLand's public contact details, used by /info/contact (page, form and JSON-LD). */
export const CONTACT_INFO = {
  email: 'kiduland26@gmail.com',
  /** As shown on the page. */
  phone: '+880 1575-130259',
  /** For tel: links. */
  phoneHref: '+8801575130259',
  addresses: [
    { label: 'Barisal office', text: 'Sagordi, Barisal, Bangladesh' },
    { label: 'Dhaka office', text: 'Mirpur-6, Dhaka, Bangladesh' },
  ],
  /** Shown on the contact page, sidebar and footer; `name` needs an entry in SOCIAL_BRANDS (components/shell/SocialLinks.tsx). */
  social: [
    { name: 'Facebook', href: 'https://www.facebook.com/kiduland26' },
    { name: 'YouTube', href: 'https://www.youtube.com/@kiduland26' },
    { name: 'Instagram', href: 'https://www.instagram.com/kiduland26' },
  ],
} as const;

/** Google Maps search link for an address. */
export function mapsUrl(address: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
}
