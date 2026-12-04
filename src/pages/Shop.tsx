import { useState, useEffect } from 'react';
import { useParams } from 'react-router';
import { useProfileBySlug } from '@/hooks/useProfile';
import { useSellerProducts } from '@/hooks/useProducts';
import { useTrackOrder } from '@/hooks/useOrders';
import { useSellerDeliveryZones, calculateDeliveryFee } from '@/hooks/useDeliveryZones';
import { useAuth } from '@/hooks/useAuth';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { formatPrice } from '@/lib/image-utils';
import { ShoppingBag, MessageCircle, Store, Search, MapPin, Truck, Mic, MicOff, ShoppingCart } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { supabase } from '@/integrations/supabase/client';
import { BackendStatusBanner } from '@/components/BackendStatusBanner';
import AdSlot from '@/components/AdSlot';
import { getSellerSocialLinks, openSocialOrder, type SellerSocialProfile } from '@/lib/social-links';
import { toast } from 'sonner';
import { useVoiceSearch } from '@/hooks/useVoiceSearch';
import { useCart } from '@/hooks/useCart';
import { CartButton } from '@/components/cart/CartButton';
import { ProductSheet } from '@/components/product/ProductSheet';
import { ProductRating } from '@/components/product/ProductRating';
import { useProductRatingSummary } from '@/hooks/useReviews';
import { Seo, SITE_URL } from '@/components/Seo';
import { ShopCover } from '@/components/ShopCover';


export default function Shop() {
  const { slug } = useParams();
  const { user } = useAuth();
  const { data: profile, isLoading: profileLoading, error: profileError } = useProfileBySlug(slug);
  const { data: products, isLoading: productsLoading } = useSellerProducts(profile?.user_id);
  const { data: deliveryZones } = useSellerDeliveryZones(profile?.user_id);
  const trackOrder = useTrackOrder();
  const [search, setSearch] = useState('');
  const [sheetProductId, setSheetProductId] = useState<string | null>(null);
  const [orderDialog, setOrderDialog] = useState<{ productId: string; productName: string; price: number } | null>(null);
  const [selectedZoneId, setSelectedZoneId] = useState<string | null>(null);
  const [wantsDelivery, setWantsDelivery] = useState(false);
  const [distance, setDistance] = useState(3);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const voice = useVoiceSearch((text) => setSearch(text));
  const addToCart = useCart((s) => s.add);

  // Pré-remplit le téléphone du client depuis son profil s'il est connecté
  useEffect(() => {
    const metaPhone = (user?.user_metadata as { phone?: string } | undefined)?.phone;
    if (metaPhone && !customerPhone) {
      setCustomerPhone(metaPhone);
    }
  }, [user, customerPhone]);

  const filteredProducts = products?.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase())
  );

  const openOrderDialog = (productId: string, productName: string, price: number) => {
    setOrderDialog({ productId, productName, price });
    setWantsDelivery(false);
    setSelectedZoneId(null);
    setDistance(3);
    setCustomerName('');
    setCustomerPhone('');
  };

  const buildOrderMessage = () => {
    if (!profile || !orderDialog) return '';
    const selectedZone = deliveryZones?.find(z => z.id === selectedZoneId);
    const deliveryFee = selectedZone ? calculateDeliveryFee(selectedZone, distance) : 0;
    const totalPrice = orderDialog.price + deliveryFee;
    const deliveryInfo = selectedZone ? `\n🚚 Livraison ${selectedZone.zone_name} (~${distance}km): ${formatPrice(deliveryFee)}` : '';
    const sellerPhone = profile.whatsapp_number || '';
    return `Bonjour, je veux commander ${orderDialog.productName}\n\n💰 Prix: ${formatPrice(orderDialog.price)}${deliveryInfo}\n💵 Total: ${formatPrice(totalPrice)}${customerName ? `\n👤 ${customerName}` : ''}${customerPhone ? `\n📱 ${customerPhone}` : ''}\n\n🏪 ${profile.business_name}${sellerPhone ? `\n📞 ${sellerPhone}` : ''}`;
  };

  const persistOrder = () => {
    if (!profile || !orderDialog) return;
    const selectedZone = deliveryZones?.find(z => z.id === selectedZoneId);
    const deliveryFee = selectedZone ? calculateDeliveryFee(selectedZone, distance) : 0;
    supabase.from('orders').insert({
      seller_id: profile.user_id,
      product_id: orderDialog.productId,
      customer_name: customerName,
      customer_phone: customerPhone,
      delivery_fee: deliveryFee,
      delivery_address: selectedZone?.zone_name ?? '',
    }).then(() => {});
  };

  const confirmOrder = () => {
    if (!profile || !orderDialog) return;
    if (!profile.whatsapp_number) {
      toast.error("Cette boutique n'accepte pas encore les commandes WhatsApp.");
      return;
    }
    persistOrder();
    const msg = buildOrderMessage();
    const cleanSellerPhone = (profile.whatsapp_number || '').replace(/[^0-9]/g, '');
    const url = `https://wa.me/${cleanSellerPhone}?text=${encodeURIComponent(msg)}`;
    window.open(url, '_blank');
    setOrderDialog(null);
  };

  const handleSocialOrder = async (platform: ReturnType<typeof getSellerSocialLinks>[number]) => {
    if (!profile || !orderDialog) return;
    persistOrder();
    const msg = buildOrderMessage();
    const copied = await openSocialOrder(platform, msg);
    if (copied) {
      toast.success('Message copié ✂️', { description: 'Collez-le dans la conversation pour passer commande.' });
    }
    setOrderDialog(null);
  };

  if (profileLoading) {
    return (
      <div className="min-h-screen bg-background p-6 space-y-4">
        <Skeleton className="h-20 w-20 rounded-full mx-auto" />
        <Skeleton className="h-6 w-48 mx-auto" />
        <Skeleton className="h-40 w-full rounded-xl" />
        <Skeleton className="h-40 w-full rounded-xl" />
      </div>
    );
  }

  if (profileError || !profile) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 text-center">
        <Store className="w-16 h-16 text-muted-foreground mb-4" />
        <h1 className="text-xl font-bold text-foreground mb-2">Boutique introuvable</h1>
        <p className="text-muted-foreground">Ce lien ne correspond à aucune boutique.</p>
      </div>
    );
  }

  const shopDescription =
    profile.description?.slice(0, 155) ||
    `Découvre les produits de ${profile.business_name} sur PACTHRAX STORE et commande directement via WhatsApp en un clic.`;

  return (
    <div className="min-h-screen bg-background pb-8">
      <Seo
        title={`${profile.business_name} — Boutique PACTHRAX STORE`}
        description={shopDescription}
        path={`/shop/${profile.slug}`}
        image={profile.logo_url || undefined}
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'Store',
          name: profile.business_name,
          url: `${SITE_URL}/shop/${profile.slug}`,
          description: shopDescription,
          ...(profile.logo_url ? { logo: profile.logo_url, image: profile.logo_url } : {}),
          ...(profile.whatsapp_number ? { telephone: profile.whatsapp_number } : {}),
          hasOfferCatalog: {
            '@type': 'OfferCatalog',
            name: `Produits de ${profile.business_name}`,
            itemListElement: (products ?? []).slice(0, 50).map((p) => ({
              '@type': 'Offer',
              itemOffered: { '@type': 'Product', name: p.name },
              price: p.price,
              priceCurrency: 'XOF',
            })),
          },
        }}
      />
      {/* Header */}

      <ShopCover businessName={profile.business_name} coverUrl={profile.cover_url} welcomeMessage={profile.welcome_message} />
      <div className="bg-primary px-6 pt-4 pb-10 rounded-b-3xl text-center">
        {profile.logo_url ? (
          <img src={profile.logo_url} alt={profile.business_name} className="w-20 h-20 rounded-full object-cover mx-auto border-4 border-primary-foreground/30 mb-3 shadow-lg" loading="lazy" />
        ) : (
          <div className="w-20 h-20 rounded-full bg-primary-foreground/20 flex items-center justify-center mx-auto mb-3">
            <ShoppingBag className="w-10 h-10 text-primary-foreground" />
          </div>
        )}
        <h1 className="text-2xl font-bold text-primary-foreground">{profile.business_name}</h1>
        {(() => {
          const p = profile as typeof profile & { tiktok_is_live?: boolean; tiktok_live_url?: string | null; tiktok_url?: string | null; tiktok_username?: string | null };
          if (!p.tiktok_is_live) return null;
          const uname = (p.tiktok_username ?? '').replace(/^@/, '');
          const href = p.tiktok_live_url || (uname ? `https://www.tiktok.com/@${uname}/live` : p.tiktok_url || '#');
          return (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 mt-2 px-3 py-1 rounded-full bg-red-500 text-white text-xs font-bold shadow-lg animate-pulse"
            >
              <span className="w-2 h-2 rounded-full bg-white" />
              LIVE TikTok · Regarder
            </a>
          );
        })()}
        {profile.description && (
          <p className="text-primary-foreground/80 text-sm mt-1 max-w-xs mx-auto">{profile.description}</p>
        )}
        {profile.category && (
          <span className="inline-block mt-2 px-3 py-1 rounded-full text-xs bg-primary-foreground/20 text-primary-foreground">
            {profile.category}
          </span>
        )}
        {profile.whatsapp_number && (
          <a
            href={`https://wa.me/${profile.whatsapp_number.replace(/[^0-9]/g, '')}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 mt-2 text-primary-foreground/90 text-sm hover:underline"
          >
            <MessageCircle className="w-4 h-4" />
            {profile.whatsapp_number}
          </a>
        )}
        {(() => {
          const headerLinks = getSellerSocialLinks(profile as SellerSocialProfile);
          if (headerLinks.length === 0) return null;
          return (
            <div className="flex flex-wrap items-center justify-center gap-2 mt-4">
              {headerLinks.map((l) => {
                const Icon = l.icon;
                return (
                  <a
                    key={l.platform}
                    href={l.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={l.label}
                    className={`w-10 h-10 rounded-full flex items-center justify-center shadow-md transition-transform hover:scale-110 ${l.brandClass}`}
                  >
                    <Icon className="w-5 h-5" />
                  </a>
                );
              })}
            </div>
          );
        })()}
      </div>

      {/* Publicités */}
      <AdSlot placement="shop" />

      {/* Search */}
      <div className="px-4 -mt-1 mb-3 space-y-3">
        <BackendStatusBanner />
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Rechercher un produit..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-10 pr-12 rounded-xl bg-card shadow-md border-0 h-11"
          />
          {voice.supported && (
            <button
              type="button"
              onClick={() => (voice.listening ? voice.stop() : voice.start())}
              aria-label={voice.listening ? 'Arrêter l\'écoute' : 'Recherche vocale'}
              className={`absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center transition-all ${voice.listening ? 'bg-destructive text-destructive-foreground animate-neon-pulse' : 'bg-primary/15 text-primary hover:bg-primary/25'}`}
            >
              {voice.listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>
          )}
        </div>
      </div>

      {/* Products */}
      <div className="px-4">
        {productsLoading ? (
          <div className="grid grid-cols-2 gap-3">
            {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-56 rounded-2xl" />)}
          </div>
        ) : !filteredProducts?.length ? (
          <div className="text-center py-16 animate-fade-in">
            <ShoppingBag className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
            <p className="text-muted-foreground">
              {search ? 'Aucun résultat' : 'Aucun produit pour le moment'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onOpen={() => setSheetProductId(product.id)}
                onOrder={() => openOrderDialog(product.id, product.name, product.price)}
                onAddToCart={() => {
                  addToCart({
                    productId: product.id,
                    sellerId: profile.user_id,
                    sellerName: profile.business_name,
                    sellerSlug: profile.slug ?? null,
                    name: product.name,
                    price: product.price,
                    image: product.image_url,
                  });
                  toast.success('Ajouté au panier 🛍️');
                }}
              />
            ))}
          </div>
        )}
      </div>

      <CartButton floating />

      <ProductSheet
        open={!!sheetProductId}
        onOpenChange={(o) => { if (!o) setSheetProductId(null); }}
        product={(products ?? []).find((p) => p.id === sheetProductId) ?? null}
        shop={{ user_id: profile.user_id, business_name: profile.business_name, slug: profile.slug }}
        onOrder={() => {
          const p = (products ?? []).find((x) => x.id === sheetProductId);
          if (p) {
            setSheetProductId(null);
            openOrderDialog(p.id, p.name, p.price);
          }
        }}
      />


      {/* Order dialog with delivery zone selection */}
      <Dialog open={!!orderDialog} onOpenChange={(open) => { if (!open) setOrderDialog(null); }}>
        <DialogContent className="max-w-sm mx-auto rounded-2xl">
          <DialogHeader><DialogTitle>Finaliser la commande</DialogTitle></DialogHeader>
          {orderDialog && (
            <div className="space-y-3">
              <div className="bg-muted/50 rounded-xl p-3 flex items-center justify-between">
                <span className="font-medium text-foreground text-sm">{orderDialog.productName}</span>
                <span className="font-bold text-primary">{formatPrice(orderDialog.price)}</span>
              </div>

              <div>
                <label className="text-sm font-medium text-foreground mb-1 block">Votre nom</label>
                <Input placeholder="Ex: Awa Koné" value={customerName} onChange={e => setCustomerName(e.target.value)} className="rounded-xl" />
              </div>
              <div>
                <label className="text-sm font-medium text-foreground mb-1 block">Votre téléphone</label>
                <Input placeholder="Ex: +225 07 00 00 00" value={customerPhone} onChange={e => setCustomerPhone(e.target.value)} className="rounded-xl" />
              </div>

              {deliveryZones && deliveryZones.length > 0 && (
                <>
                  <div className="flex items-center justify-between rounded-xl border border-border p-3">
                    <div>
                      <p className="text-sm font-medium text-foreground flex items-center gap-1">
                        <Truck className="w-4 h-4" /> Livraison (optionnel)
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {wantsDelivery ? 'Choisissez votre zone' : 'Sinon, retrait sur place'}
                      </p>
                    </div>
                    <Switch
                      checked={wantsDelivery}
                      aria-label="Activer la livraison"
                      onCheckedChange={(checked) => {
                        setWantsDelivery(checked);
                        setSelectedZoneId(checked ? (deliveryZones[0]?.id ?? null) : null);
                      }}
                    />
                  </div>
                  {wantsDelivery && (
                  <div>
                    <label className="text-sm font-medium text-foreground mb-1.5 flex items-center gap-1"><Truck className="w-4 h-4" />Zone de livraison</label>
                    <div className="grid grid-cols-2 gap-2">
                      {deliveryZones.map(z => (
                        <button key={z.id} onClick={() => setSelectedZoneId(z.id)}
                          className={`p-2 rounded-xl border-2 text-left transition-colors ${selectedZoneId === z.id ? 'border-primary bg-primary/10' : 'border-border'}`}>
                          <p className="text-sm font-medium text-foreground flex items-center gap-1"><MapPin className="w-3 h-3" />{z.zone_name}</p>
                          <p className="text-xs text-muted-foreground">dès {formatPrice(z.base_fee)}</p>
                        </button>
                      ))}
                    </div>
                  </div>
                  )}
                  {wantsDelivery && selectedZoneId && (
                    <div>
                      <label className="text-sm font-medium text-foreground mb-1 block">Distance estimée (km)</label>
                      <Input type="number" min={1} max={deliveryZones.find(z => z.id === selectedZoneId)?.max_distance_km ?? 50}
                        value={distance} onChange={e => setDistance(Number(e.target.value))} className="rounded-xl" />
                    </div>
                  )}
                </>
              )}

              {/* Price summary */}
              <div className="bg-muted/50 rounded-xl p-3 space-y-1">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Produit</span>
                  <span className="text-foreground">{formatPrice(orderDialog.price)}</span>
                </div>
                {selectedZoneId && (() => {
                  const zone = deliveryZones?.find(z => z.id === selectedZoneId);
                  if (!zone) return null;
                  const fee = calculateDeliveryFee(zone, distance);
                  return (
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Livraison (~{distance}km)</span>
                      <span className="text-foreground">{formatPrice(fee)}</span>
                    </div>
                  );
                })()}
                <div className="border-t border-border pt-1 flex justify-between font-bold">
                  <span>Total</span>
                  <span className="text-primary">
                    {formatPrice(orderDialog.price + (selectedZoneId && deliveryZones ? calculateDeliveryFee(deliveryZones.find(z => z.id === selectedZoneId)!, distance) : 0))}
                  </span>
                </div>
              </div>

              {profile.whatsapp_number && <Button onClick={confirmOrder}
                className="w-full gap-2">
                <MessageCircle className="w-5 h-5" /> Commander via WhatsApp
              </Button>}

              {(() => {
                const extraLinks = getSellerSocialLinks(profile as SellerSocialProfile, {
                  message: buildOrderMessage(),
                }).filter((l) => l.platform !== 'whatsapp');
                if (extraLinks.length === 0) return null;
                return (
                  <div className="space-y-2 pt-1">
                    <p className="text-xs text-muted-foreground text-center">
                      Ou commandez via :
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {extraLinks.map((l) => {
                        const Icon = l.icon;
                        return (
                          <button
                            key={l.platform}
                            onClick={() => handleSocialOrder(l)}
                            className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold transition-colors ${l.brandClass}`}
                          >
                            <Icon className="w-4 h-4" />
                            {l.label}
                          </button>
                        );
                      })}
                    </div>
                    <p className="text-[10px] text-muted-foreground text-center leading-snug">
                      Pour TikTok, Instagram, Facebook et Messenger, le message de commande est copié automatiquement — collez-le dans la conversation.
                    </p>
                  </div>
                );
              })()}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

interface ProductCardProps {
  product: { id: string; name: string; price: number; image_url?: string | null; stock?: number };
  onOpen: () => void;
  onOrder: () => void;
  onAddToCart: () => void;
}

function ProductCard({ product, onOpen, onOrder, onAddToCart }: ProductCardProps) {
  const { avg, count } = useProductRatingSummary(product.id);
  const stock = product.stock ?? 0;
  const soldOut = stock <= 0;
  return (
    <Card className="overflow-hidden rounded-2xl border-0 shadow-md transition-all duration-300 hover:shadow-glow-soft hover:-translate-y-0.5 animate-fade-in">
      <button onClick={onOpen} className="block w-full text-left">
        {product.image_url ? (
          <img src={product.image_url} alt={product.name} className="w-full h-36 object-cover" loading="lazy" />
        ) : (
          <div className="w-full h-36 bg-muted flex items-center justify-center">
            <ShoppingBag className="w-10 h-10 text-muted-foreground" />
          </div>
        )}
      </button>
      <CardContent className="p-3 space-y-2">
        <button onClick={onOpen} className="w-full text-left">
          <p className="font-semibold text-foreground text-sm leading-tight truncate">{product.name}</p>
        </button>
        <div className="flex items-center justify-between">
          <p className="text-primary font-bold text-sm">{formatPrice(product.price)}</p>
          <ProductRating avg={avg} count={count} />
        </div>
        <p className={`text-xs ${soldOut ? 'text-destructive font-medium' : 'text-muted-foreground'}`}>
          {soldOut ? 'Rupture de stock' : stock <= 5 ? `Plus que ${stock} en stock` : 'En stock'}
        </p>
        <div className="grid grid-cols-[1fr_auto] gap-1.5">
          <button
            onClick={onOrder}
            disabled={soldOut}
            className="flex items-center justify-center gap-1.5 bg-[#25D366] hover:bg-[#20bd5a] text-white rounded-xl py-2 text-xs font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            {soldOut ? 'Épuisé' : 'Commander'}
          </button>
          <button
            onClick={onAddToCart}
            disabled={soldOut}
            aria-label="Ajouter au panier"
            className="w-9 h-9 rounded-xl bg-primary/10 hover:bg-primary/20 text-primary flex items-center justify-center transition-colors disabled:opacity-50"
          >
            <ShoppingCart className="w-4 h-4" />
          </button>
        </div>
      </CardContent>
    </Card>
  );
}

