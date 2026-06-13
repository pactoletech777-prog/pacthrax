import { Instagram, Facebook, Send, MessageCircle, Music2, Store, type LucideIcon } from 'lucide-react';

export type SocialPlatform =
  | 'whatsapp'
  | 'tiktok'
  | 'instagram'
  | 'facebook'
  | 'facebook_marketplace'
  | 'messenger'
  | 'telegram';

export interface SocialLink {
  platform: SocialPlatform;
  label: string;
  href: string;
  icon: LucideIcon;
  /** Tailwind bg classes for brand button (used only on brand icons/buttons) */
  brandClass: string;
  /** True if the URL itself carries the pre-filled message (no copy needed) */
  prefilled: boolean;
}

export interface SellerSocialProfile {
  whatsapp_number?: string | null;
  tiktok_url?: string | null;
  instagram_url?: string | null;
  facebook_url?: string | null;
  facebook_marketplace_url?: string | null;
  messenger_url?: string | null;
  telegram_url?: string | null;
}

/** Add https:// if missing, trim spaces. Returns null for empty input. */
export function normalizeUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const t = raw.trim();
  if (!t) return null;
  if (/^https?:\/\//i.test(t)) return t;
  return `https://${t}`;
}

/** Extracts a username from a profile URL (TikTok/Instagram/Telegram). */
function extractUsername(url: string): string | null {
  try {
    const u = new URL(url);
    const seg = u.pathname.replace(/^\/+|\/+$/g, '').split('/')[0] ?? '';
    return seg.replace(/^@/, '') || null;
  } catch {
    return null;
  }
}

export interface BuildLinksOptions {
  /** Pre-filled order message (used for platforms that support it). */
  message?: string;
}

/** Build the list of social action links to display, filtered to those configured. */
export function getSellerSocialLinks(
  profile: SellerSocialProfile,
  opts: BuildLinksOptions = {}
): SocialLink[] {
  const links: SocialLink[] = [];
  const msg = opts.message ?? '';
  const encoded = encodeURIComponent(msg);

  // WhatsApp
  if (profile.whatsapp_number) {
    const phone = profile.whatsapp_number.replace(/[^0-9]/g, '');
    if (phone) {
      links.push({
        platform: 'whatsapp',
        label: 'WhatsApp',
        href: msg ? `https://wa.me/${phone}?text=${encoded}` : `https://wa.me/${phone}`,
        icon: MessageCircle,
        brandClass: 'bg-[#25D366] hover:bg-[#20bd5a] text-white',
        prefilled: !!msg,
      });
    }
  }

  // Telegram (supports ?text= on t.me/<user>)
  const tg = normalizeUrl(profile.telegram_url);
  if (tg) {
    const user = extractUsername(tg);
    const base = user ? `https://t.me/${user}` : tg;
    links.push({
      platform: 'telegram',
      label: 'Telegram',
      href: msg && user ? `${base}?text=${encoded}` : base,
      icon: Send,
      brandClass: 'bg-[#229ED9] hover:bg-[#1b85b8] text-white',
      prefilled: !!msg && !!user,
    });
  }

  // Messenger
  const messenger = normalizeUrl(profile.messenger_url);
  if (messenger) {
    links.push({
      platform: 'messenger',
      label: 'Messenger',
      href: messenger,
      icon: MessageCircle,
      brandClass: 'bg-[#0084FF] hover:bg-[#006bd6] text-white',
      prefilled: false,
    });
  }

  // Instagram
  const ig = normalizeUrl(profile.instagram_url);
  if (ig) {
    links.push({
      platform: 'instagram',
      label: 'Instagram',
      href: ig,
      icon: Instagram,
      brandClass:
        'bg-gradient-to-br from-[#F58529] via-[#DD2A7B] to-[#8134AF] hover:opacity-90 text-white',
      prefilled: false,
    });
  }

  // TikTok
  const tt = normalizeUrl(profile.tiktok_url);
  if (tt) {
    links.push({
      platform: 'tiktok',
      label: 'TikTok',
      href: tt,
      icon: Music2,
      brandClass: 'bg-black hover:bg-neutral-800 text-white',
      prefilled: false,
    });
  }

  // Facebook Marketplace
  const fbm = normalizeUrl(profile.facebook_marketplace_url);
  if (fbm) {
    links.push({
      platform: 'facebook_marketplace',
      label: 'Marketplace',
      href: fbm,
      icon: Store,
      brandClass: 'bg-[#1877F2] hover:bg-[#145ec0] text-white',
      prefilled: false,
    });
  }

  // Facebook page
  const fb = normalizeUrl(profile.facebook_url);
  if (fb) {
    links.push({
      platform: 'facebook',
      label: 'Facebook',
      href: fb,
      icon: Facebook,
      brandClass: 'bg-[#1877F2] hover:bg-[#145ec0] text-white',
      prefilled: false,
    });
  }

  return links;
}

/** Open a social link, copying the message to clipboard when the platform can't pre-fill it. */
export async function openSocialOrder(link: SocialLink, message: string): Promise<boolean> {
  let copied = false;
  if (!link.prefilled && message) {
    try {
      await navigator.clipboard.writeText(message);
      copied = true;
    } catch {
      copied = false;
    }
  }
  window.open(link.href, '_blank', 'noopener,noreferrer');
  return copied;
}
