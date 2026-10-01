import { useMemo } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Copy, Send, Sparkles, Share2 } from 'lucide-react';
import { toast } from 'sonner';
import { getSellerSocialLinks, type SellerSocialProfile, type SocialLink, type SocialPlatform } from '@/lib/social-links';
import { useSellerProducts } from '@/hooks/useProducts';
import { formatPrice } from '@/lib/image-utils';

interface Props {
  userId: string;
  businessName: string;
  publicUrl: string;
  social: SellerSocialProfile;
  /** Optional per-platform enable map. Missing/undefined = enabled by default. */
  enabled?: Partial<Record<SocialPlatform, boolean>>;
  /** Optional custom template. Supports {business}, {link}, {products}. */
  messageTemplate?: string | null;
}

function formatProducts(products: any[]): string {
  const top = (products ?? []).slice(0, 3);
  if (top.length === 0) return '';
  return top.map((p) => `• ${p.name} — ${formatPrice(p.price)}`).join('\n');
}

/** Compose a WhatsApp-friendly promo message with top products. */
function buildMessage(
  businessName: string,
  publicUrl: string,
  products: any[],
  template?: string | null,
): string {
  const productsBlock = formatProducts(products);
  if (template && template.trim()) {
    return template
      .split('{business}').join(businessName)
      .split('{link}').join(publicUrl)
      .split('{products}').join(productsBlock);
  }
  const lines: string[] = [];
  lines.push(`🛍️ ${businessName} — Ma boutique PACTHRAX STORE`);
  lines.push('');
  if (productsBlock) {
    lines.push('✨ Produits phares :');
    lines.push(productsBlock);
    lines.push('');
  }
  lines.push('👉 Commande en ligne ici :');
  lines.push(publicUrl);
  return lines.join('\n');
}

export function MultiShareCard({ userId, businessName, publicUrl, social, enabled, messageTemplate }: Props) {
  const { data: products } = useSellerProducts(userId);

  const message = useMemo(
    () => buildMessage(businessName, publicUrl, products ?? [], messageTemplate),
    [businessName, publicUrl, products, messageTemplate],
  );

  const links: SocialLink[] = useMemo(() => {
    const all = getSellerSocialLinks(social, { message });
    if (!enabled) return all;
    return all.filter((l) => enabled[l.platform] !== false);
  }, [social, message, enabled]);

  const copyMessage = async () => {
    try {
      await navigator.clipboard.writeText(message);
      toast.success('Message copié — colle-le dans ton application');
    } catch {
      toast.error('Impossible de copier');
    }
  };

  const shareToAll = async () => {
    if (links.length === 0) {
      toast.error('Ajoute au moins un réseau social dans ton profil');
      return;
    }
    // Copy message so vendor can paste on platforms that don't accept prefill
    try {
      await navigator.clipboard.writeText(message);
    } catch { /* noop */ }

    // Open each social link in a new tab. Modern browsers usually allow
    // multiple popups triggered by the same user gesture.
    let opened = 0;
    for (const link of links) {
      const w = window.open(link.href, '_blank', 'noopener,noreferrer');
      if (w) opened++;
    }
    if (opened === links.length) {
      toast.success(`Ouvert sur ${opened} plateforme${opened > 1 ? 's' : ''} — message copié`);
    } else if (opened > 0) {
      toast.warning(
        `Ouvert sur ${opened}/${links.length}. Autorise les pop-ups pour tout ouvrir en un clic.`,
      );
    } else {
      toast.error('Les pop-ups sont bloqués. Autorise-les puis réessaie.');
    }
  };

  const openOne = async (link: SocialLink) => {
    if (!link.prefilled) {
      try { await navigator.clipboard.writeText(message); } catch { /* noop */ }
      toast.info(`Message copié — colle-le dans ${link.label}`);
    }
    window.open(link.href, '_blank', 'noopener,noreferrer');
  };

  return (
    <Card className="border-primary/30">
      <CardContent className="p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-primary" />
          <p className="font-semibold text-foreground">Partager ma boutique en un clic</p>
        </div>

        <div className="rounded-xl bg-muted/50 p-3 text-xs whitespace-pre-wrap font-mono text-muted-foreground max-h-40 overflow-y-auto">
          {message}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Button
            variant="outline"
            className="h-11 rounded-xl gap-2"
            onClick={copyMessage}
          >
            <Copy className="w-4 h-4" /> Copier
          </Button>
          <Button
            className="h-11 rounded-xl gap-2 bg-primary text-primary-foreground"
            onClick={shareToAll}
            disabled={links.length === 0}
          >
            <Send className="w-4 h-4" /> Tout partager
          </Button>
        </div>

        {links.length === 0 ? (
          <p className="text-xs text-muted-foreground text-center">
            Ajoute WhatsApp, Instagram, TikTok, Facebook… dans ton profil pour activer le partage en un clic.
          </p>
        ) : (
          <div>
            <p className="text-[11px] uppercase tracking-wider text-muted-foreground mb-2">
              Ou partager individuellement
            </p>
            <div className="grid grid-cols-2 gap-2">
              {links.map((link) => {
                const Icon = link.icon;
                return (
                  <button
                    key={link.platform}
                    onClick={() => openOne(link)}
                    className={`h-11 rounded-xl px-3 flex items-center gap-2 text-sm font-medium ${link.brandClass}`}
                  >
                    <Icon className="w-4 h-4" />
                    <span className="truncate">{link.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <p className="text-[11px] text-muted-foreground flex items-start gap-1.5">
          <Share2 className="w-3 h-3 mt-0.5 flex-shrink-0" />
          Astuce : WhatsApp et Telegram pré-remplissent le message. Pour Instagram, TikTok, Facebook et Messenger, le message est copié automatiquement — colle-le dans ta publication.
        </p>
      </CardContent>
    </Card>
  );
}
