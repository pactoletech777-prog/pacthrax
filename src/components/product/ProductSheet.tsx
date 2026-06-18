import { useState } from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { ShoppingBag, ShoppingCart, MessageCircle, Share2 } from 'lucide-react';
import { formatPrice } from '@/lib/image-utils';
import { useProductReviews, useProductRatingSummary } from '@/hooks/useReviews';
import { ProductRating } from './ProductRating';
import { ReviewForm } from './ReviewForm';
import { ReviewList } from './ReviewList';
import { useCart } from '@/hooks/useCart';
import { toast } from 'sonner';
import { StoryShareDialog } from '@/components/share/StoryShareDialog';

interface ProductLite {
  id: string;
  name: string;
  price: number;
  image_url?: string | null;
  description?: string | null;
  stock?: number | null;
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: ProductLite | null;
  shop: { user_id: string; business_name: string; slug?: string | null };
  onOrder: () => void;
}

export function ProductSheet({ open, onOpenChange, product, shop, onOrder }: Props) {
  const { avg, count } = useProductRatingSummary(product?.id);
  useProductReviews(product?.id); // prefetch
  const add = useCart((s) => s.add);
  const [shareOpen, setShareOpen] = useState(false);

  if (!product) return null;

  const addToCart = () => {
    add({
      productId: product.id,
      sellerId: shop.user_id,
      sellerName: shop.business_name,
      sellerSlug: shop.slug,
      name: product.name,
      price: product.price,
      image: product.image_url,
    });
    toast.success('Ajouté au panier 🛍️');
  };

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent side="bottom" className="h-[92vh] rounded-t-3xl p-0 overflow-y-auto">
          <SheetHeader className="px-4 pt-4">
            <SheetTitle className="text-left text-base truncate">{product.name}</SheetTitle>
          </SheetHeader>
          <div className="px-4 pb-32 space-y-4">
            <div className="aspect-square rounded-2xl overflow-hidden bg-muted">
              {product.image_url ? (
                <img src={product.image_url} alt={product.name} className="w-full h-full object-cover" loading="lazy" />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <ShoppingBag className="w-16 h-16 text-muted-foreground" />
                </div>
              )}
            </div>

            <div className="flex items-center justify-between">
              <p className="text-2xl font-bold text-primary">{formatPrice(product.price)}</p>
              <ProductRating avg={avg} count={count} size="md" />
            </div>

            {product.description && (
              <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">
                {product.description}
              </p>
            )}

            <button
              onClick={() => setShareOpen(true)}
              className="inline-flex items-center gap-2 text-sm text-primary hover:underline"
            >
              <Share2 className="w-4 h-4" /> Partager comme story
            </button>

            <div>
              <h3 className="text-sm font-semibold text-foreground mb-2">
                Avis clients {count > 0 && `(${count})`}
              </h3>
              <ReviewList productId={product.id} />
            </div>

            <ReviewForm productId={product.id} shopId={shop.user_id} />
          </div>

          {/* Sticky action bar */}
          <div className="fixed bottom-0 left-0 right-0 bg-card/95 backdrop-blur-md border-t border-border px-4 py-3 grid grid-cols-2 gap-2">
            <Button variant="outline" onClick={addToCart} className="gap-2">
              <ShoppingCart className="w-4 h-4" /> Panier
            </Button>
            <Button onClick={onOrder} className="gap-2 bg-[#25D366] hover:bg-[#20bd5a] text-white">
              <MessageCircle className="w-4 h-4" /> Commander
            </Button>
          </div>
        </SheetContent>
      </Sheet>
      <StoryShareDialog
        open={shareOpen}
        onOpenChange={setShareOpen}
        product={product}
        shop={{ business_name: shop.business_name, slug: shop.slug }}
      />
    </>
  );
}
