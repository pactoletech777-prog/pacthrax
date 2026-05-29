import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMyProducts } from '@/hooks/useProducts';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { formatPrice } from '@/lib/image-utils';
import { ArrowLeft, Plus, Package, ChevronRight, CloudOff } from 'lucide-react';
import { BackendStatusBanner } from '@/components/BackendStatusBanner';
import { OfflineQueueBanner } from '@/components/OfflineQueueBanner';
import { useAuth } from '@/hooks/useAuth';
import { useLocalAccount, useLocalProducts } from '@/hooks/useLocalAccount';

export default function ProductList() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { data: products, isLoading } = useMyProducts();
  const localAccount = useLocalAccount();
  const localProducts = useLocalProducts();
  const isLocalOnly = !user && !!localAccount;

  // On fusionne produits cloud + produits hors ligne (marqués pending)
  const merged = useMemo(() => {
    const cloud = (products ?? []).map((p) => ({ ...p, _pending: false }));
    const local = localProducts.map((p) => ({ ...p, _pending: true }));
    return [...local, ...cloud];
  }, [products, localProducts]);

  return (
    <div className="min-h-screen bg-background pb-8">
      <div className="flex items-center justify-between px-6 py-4">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/dashboard')} className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-xl font-bold text-foreground">Mes produits</h1>
        </div>
        <Button onClick={() => navigate('/products/new')} size="sm" className="rounded-xl gap-1">
          <Plus className="w-4 h-4" /> Ajouter
        </Button>
      </div>

      <div className="px-6 space-y-3">
        <BackendStatusBanner />
        <OfflineQueueBanner />
        {isLoading && !isLocalOnly ? (
          [1, 2, 3].map((i) => <Skeleton key={i} className="h-20 w-full rounded-xl" />)
        ) : !merged.length ? (
          <div className="text-center py-16">
            <Package className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
            <p className="text-lg font-medium text-muted-foreground">Aucun produit</p>
            <Button onClick={() => navigate('/products/new')} className="mt-4 rounded-xl">
              <Plus className="w-4 h-4 mr-2" /> Ajouter un produit
            </Button>
          </div>
        ) : (
          merged.map((product) => (
            <Card
              key={product.id}
              className="overflow-hidden cursor-pointer hover:shadow-md transition-shadow"
              onClick={() => !product._pending && navigate(`/products/edit/${product.id}`)}
            >
              <CardContent className="p-3 flex items-center gap-3">
                {product.image_url ? (
                  <img src={product.image_url} alt={product.name} className="w-16 h-16 rounded-xl object-cover" loading="lazy" />
                ) : (
                  <div className="w-16 h-16 rounded-xl bg-muted flex items-center justify-center">
                    <Package className="w-7 h-7 text-muted-foreground" />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-foreground truncate">{product.name}</p>
                  <p className="text-sm font-bold text-primary">{formatPrice(product.price)}</p>
                  {product._pending && (
                    <span className="text-[11px] text-accent inline-flex items-center gap-1">
                      <CloudOff className="w-3 h-3" /> En attente de synchronisation
                    </span>
                  )}
                  {!product._pending && !product.is_active && <span className="text-xs text-destructive">Inactif</span>}
                </div>
                <ChevronRight className="w-5 h-5 text-muted-foreground flex-shrink-0" />
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
