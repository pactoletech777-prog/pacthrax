import { useNavigate } from 'react-router';
import { ArrowLeft, ShoppingCart, Trash2, Plus, Minus, MessageCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useCart, useCartBySeller, type CartItem } from '@/hooks/useCart';
import { formatPrice } from '@/lib/image-utils';
import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { getSellerSocialLinks, openSocialOrder, type SellerSocialProfile } from '@/lib/social-links';
import { toast } from 'sonner';
import { logError } from '@/lib/error-log';
import { Seo } from '@/components/Seo';


interface SellerInfo extends SellerSocialProfile {
  user_id: string;
  business_name: string;
}

export default function Cart() {
  const navigate = useNavigate();
  const groups = useCartBySeller();
  const setQty = useCart((s) => s.setQty);
  const remove = useCart((s) => s.remove);
  const clearSeller = useCart((s) => s.clearSeller);
  const [sellers, setSellers] = useState<Record<string, SellerInfo>>({});

  const sellerIdsKey = groups.map((g) => g.sellerId).sort().join(',');
  useEffect(() => {
    const ids = sellerIdsKey ? sellerIdsKey.split(',') : [];
    if (ids.length === 0) return;
    (supabase as any)
      .from('public_shops')
      .select('user_id, business_name, whatsapp_number, tiktok_url, instagram_url, facebook_url, facebook_marketplace_url, messenger_url, telegram_url')
      .in('user_id', ids)
      .then(({ data, error }) => {
        if (error) {
          logError('cart', error, { details: { step: 'load-sellers', sellers: ids.length } });
          toast.error('Impossible de charger les vendeurs du panier');
          return;
        }
        if (!data) return;
        const map: Record<string, SellerInfo> = {};
        for (const p of data) map[p.user_id] = p as SellerInfo;
        setSellers(map);
      });
  }, [sellerIdsKey]);

  const buildMessage = (sellerName: string, items: CartItem[], total: number) => {
    const lines = items.map((i) => `• ${i.name} × ${i.qty} = ${formatPrice(i.price * i.qty)}`).join('\n');
    return `Bonjour, je veux passer commande :\n\n${lines}\n\n💵 Total: ${formatPrice(total)}\n\n🏪 ${sellerName}`;
  };

  const orderViaWhatsapp = (sellerId: string, sellerName: string, items: CartItem[], total: number) => {
    const seller = sellers[sellerId];
    const phone = (seller?.whatsapp_number || '').replace(/[^0-9]/g, '');
    if (!phone) {
      logError('cart', 'Numéro WhatsApp vendeur manquant', {
        severity: 'warning',
        details: { sellerId, sellerLoaded: !!seller },
      });
      toast.error('Numéro WhatsApp du vendeur indisponible');
      return;
    }
    const msg = buildMessage(sellerName, items, total);
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(msg)}`, '_blank');
    clearSeller(sellerId);
  };

  return (
    <div className="min-h-screen bg-background pb-10">
      <Seo
        title="Mon panier — PACTHRAX STORE"
        description="Retrouve les produits ajoutés à ton panier PACTHRAX STORE et envoie ta commande directement au vendeur sur WhatsApp en un clic."
        path="/cart"
      />
      <div className="bg-primary px-4 pt-6 pb-8 rounded-b-3xl flex items-center gap-3">
        <button aria-label="Retour" onClick={() => navigate(-1)} className="w-10 h-10 rounded-full bg-primary-foreground/15 flex items-center justify-center text-primary-foreground">
          <ArrowLeft className="w-5 h-5" />
        </button>

        <h1 className="text-xl font-bold text-primary-foreground">Mon panier</h1>
      </div>

      <div className="px-4 mt-4 space-y-4">
        {groups.length === 0 ? (
          <div className="text-center py-20">
            <ShoppingCart className="w-14 h-14 text-muted-foreground mx-auto mb-3" />
            <p className="text-muted-foreground">Votre panier est vide.</p>
            <Button onClick={() => navigate('/')} className="mt-4">Explorer</Button>
          </div>
        ) : (
          groups.map((g) => {
            const seller = sellers[g.sellerId];
            const socialLinks = seller ? getSellerSocialLinks(seller, { message: buildMessage(g.sellerName, g.items, g.total) }) : [];
            return (
              <div key={g.sellerId} className="rounded-2xl border border-border bg-card p-4 space-y-3 animate-fade-in">
                <div className="flex items-center justify-between">
                  <p className="font-semibold text-foreground truncate">🏪 {g.sellerName}</p>
                  {g.sellerSlug && (
                    <button onClick={() => navigate(`/shop/${g.sellerSlug}`)} className="text-xs text-primary hover:underline">
                      Voir la boutique
                    </button>
                  )}
                </div>
                <ul className="space-y-2">
                  {g.items.map((it) => (
                    <li key={it.productId} className="flex items-center gap-3">
                      {it.image ? (
                        <img src={it.image} alt={it.name} className="w-14 h-14 rounded-xl object-cover" loading="lazy" />
                      ) : (
                        <div className="w-14 h-14 rounded-xl bg-muted" />
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">{it.name}</p>
                        <p className="text-sm font-bold text-primary">{formatPrice(it.price * it.qty)}</p>
                      </div>
                      <div className="flex items-center gap-1">
                        <button aria-label={`Diminuer la quantité de ${it.name}`} onClick={() => setQty(it.productId, it.qty - 1)} className="w-7 h-7 rounded-full border border-border flex items-center justify-center">
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-6 text-center text-sm font-semibold">{it.qty}</span>
                        <button aria-label={`Augmenter la quantité de ${it.name}`} onClick={() => setQty(it.productId, it.qty + 1)} className="w-7 h-7 rounded-full border border-border flex items-center justify-center">
                          <Plus className="w-3 h-3" />
                        </button>
                        <button aria-label={`Retirer ${it.name} du panier`} onClick={() => remove(it.productId)} className="ml-1 text-destructive">
                          <Trash2 className="w-4 h-4" />
                        </button>

                      </div>
                    </li>
                  ))}
                </ul>
                <div className="flex items-center justify-between border-t border-border pt-2">
                  <span className="text-sm text-muted-foreground">Sous-total</span>
                  <span className="text-lg font-bold text-primary">{formatPrice(g.total)}</span>
                </div>
                <Button
                  onClick={() => orderViaWhatsapp(g.sellerId, g.sellerName, g.items, g.total)}
                  className="w-full bg-[#25D366] hover:bg-[#20bd5a] text-white gap-2"
                >
                  <MessageCircle className="w-4 h-4" /> Commander via WhatsApp
                </Button>
                {socialLinks.filter((l) => l.platform !== 'whatsapp').length > 0 && (
                  <div className="grid grid-cols-2 gap-2">
                    {socialLinks
                      .filter((l) => l.platform !== 'whatsapp')
                      .map((l) => {
                        const Icon = l.icon;
                        return (
                          <button
                            key={l.platform}
                            onClick={async () => {
                              const copied = await openSocialOrder(l, buildMessage(g.sellerName, g.items, g.total));
                              if (copied) toast.success('Message copié ✂️', { description: 'Collez-le dans la conversation.' });
                              clearSeller(g.sellerId);
                            }}
                            className={`flex items-center justify-center gap-2 rounded-xl py-2 text-xs font-semibold ${l.brandClass}`}
                          >
                            <Icon className="w-4 h-4" /> {l.label}
                          </button>
                        );
                      })}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
