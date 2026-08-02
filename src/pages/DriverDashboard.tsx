import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Package, MapPin, Phone, User, CheckCircle2, Clock, Truck, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Toaster as Sonner } from '@/components/ui/sonner';

type DriverOrder = {
  id: string;
  status: string;
  customer_name: string | null;
  customer_phone: string | null;
  delivery_address: string | null;
  delivery_notes: string | null;
  delivery_fee: number;
  created_at: string;
  delivered_at: string | null;
  products: { name: string; price: number; image_url: string | null } | null;
};

type DriverInfo = {
  id: string;
  name: string;
  status: string;
  zone: string;
  total_deliveries: number;
};

const STATUS_MAP: Record<string, { label: string; color: string; icon: typeof Clock }> = {
  confirmed: { label: 'À livrer', color: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400', icon: Clock },
  delivering: { label: 'En cours', color: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400', icon: Truck },
  delivered: { label: 'Livrée', color: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400', icon: CheckCircle2 },
  cancelled: { label: 'Annulée', color: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400', icon: AlertCircle },
};

function formatPrice(price: number) {
  return new Intl.NumberFormat('fr-FR').format(price) + ' F';
}

export default function DriverDashboard() {
  const { token } = useParams<{ token: string }>();
  const [driver, setDriver] = useState<DriverInfo | null>(null);
  const [orders, setOrders] = useState<DriverOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const fetchData = async () => {
    if (!token) return;

    // Look up driver via secure token-scoped RPC
    const { data: driverRows, error: driverErr } = await (supabase as any).rpc('driver_get_profile', {
      _token: token,
    });
    const driverData = Array.isArray(driverRows) ? driverRows[0] : driverRows;

    if (driverErr || !driverData) {
      setError('Lien invalide ou expiré');
      setLoading(false);
      return;
    }

    setDriver(driverData as DriverInfo);

    // Fetch assigned orders through the same token-scoped RPC
    const { data: ordersData } = await (supabase as any).rpc('driver_list_orders', { _token: token });

    setOrders((ordersData as DriverOrder[]) ?? []);
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, [token]);

  // Polling + notifications (driver access is token-based, not authenticated)
  useEffect(() => {
    if (!driver) return;
    let knownIds = new Set(orders.map((o) => o.id));

    const interval = window.setInterval(async () => {
      const { data } = await (supabase as any).rpc('driver_list_orders', { _token: token });
      const list = (data as DriverOrder[]) ?? [];
      const fresh = list.filter((o) => !knownIds.has(o.id));
      knownIds = new Set(list.map((o) => o.id));
      setOrders(list);

      if (fresh.length > 0) {
        try {
          const ctx = new AudioContext();
          const playTone = (freq: number, delay: number) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.frequency.value = freq;
            gain.gain.value = 0.4;
            osc.start(ctx.currentTime + delay);
            osc.stop(ctx.currentTime + delay + 0.15);
          };
          playTone(600, 0);
          playTone(900, 0.2);
          playTone(1200, 0.4);
        } catch {}

        if ('Notification' in window && Notification.permission === 'granted') {
          new Notification('🚚 Nouvelle livraison !', { body: 'Une commande vient de vous être assignée', icon: '/placeholder.svg' });
        }

        toast.success('🚚 Nouvelle livraison assignée !', { description: 'Consultez les détails ci-dessous', duration: 10000 });
      }
    }, 15000);

    // Request notification permission
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }

    return () => { window.clearInterval(interval); };
  }, [driver?.id, token]);

  const markDelivered = async (orderId: string) => {
    setUpdatingId(orderId);
    const { error } = await (supabase as any).rpc('driver_update_order_status', {
      _token: token,
      _order_id: orderId,
      _status: 'delivered',
    });
    if (error) { toast.error('Erreur lors de la mise à jour'); }
    else { toast.success('Commande marquée comme livrée !'); }
    setUpdatingId(null);
    fetchData();
  };

  const markInProgress = async (orderId: string) => {
    setUpdatingId(orderId);
    const { error } = await (supabase as any).rpc('driver_update_order_status', {
      _token: token,
      _order_id: orderId,
      _status: 'delivering',
    });
    if (error) toast.error('Erreur lors de la mise à jour');
    else toast.success('Livraison en cours !');
    setUpdatingId(null);
    fetchData();
  };

  if (error) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-6">
        <Sonner />
        <div className="text-center">
          <AlertCircle className="w-16 h-16 text-destructive mx-auto mb-4" />
          <h1 className="text-xl font-bold text-foreground mb-2">Accès refusé</h1>
          <p className="text-muted-foreground">{error}</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background p-6 space-y-4">
        <Sonner />
        <Skeleton className="h-24 w-full rounded-2xl" />
        <Skeleton className="h-32 w-full rounded-2xl" />
        <Skeleton className="h-32 w-full rounded-2xl" />
      </div>
    );
  }

  const pendingOrders = orders.filter(o => o.status === 'confirmed' || o.status === 'delivering');
  const completedOrders = orders.filter(o => o.status === 'delivered' || o.status === 'cancelled');

  return (
    <div className="min-h-screen bg-background pb-8">
      <Sonner />
      {/* Header */}
      <div className="bg-primary text-primary-foreground px-6 py-5 rounded-b-3xl">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-12 h-12 rounded-full bg-primary-foreground/20 flex items-center justify-center">
            <Truck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg font-bold">{driver?.name}</h1>
            <p className="text-sm opacity-80">{driver?.zone || 'Toutes zones'}</p>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <div className="bg-primary-foreground/10 rounded-xl p-2 text-center">
            <p className="text-xl font-bold">{pendingOrders.length}</p>
            <p className="text-[10px] opacity-80">En attente</p>
          </div>
          <div className="bg-primary-foreground/10 rounded-xl p-2 text-center">
            <p className="text-xl font-bold">{completedOrders.filter(o => o.status === 'delivered').length}</p>
            <p className="text-[10px] opacity-80">Livrées</p>
          </div>
          <div className="bg-primary-foreground/10 rounded-xl p-2 text-center">
            <p className="text-xl font-bold">{driver?.total_deliveries ?? 0}</p>
            <p className="text-[10px] opacity-80">Total</p>
          </div>
        </div>
      </div>

      <div className="px-6 mt-6 space-y-6">
        {/* Pending orders */}
        {pendingOrders.length > 0 && (
          <div>
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
              Livraisons en cours ({pendingOrders.length})
            </h2>
            <div className="space-y-3">
              {pendingOrders.map(order => {
                const st = STATUS_MAP[order.status] ?? STATUS_MAP.confirmed;
                const StIcon = st.icon;
                return (
                  <Card key={order.id} className="rounded-2xl border-2 border-primary/20">
                    <CardContent className="p-4 space-y-3">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-2">
                          {order.products?.image_url ? (
                            <img src={order.products.image_url} alt="" className="w-12 h-12 rounded-xl object-cover" />
                          ) : (
                            <div className="w-12 h-12 rounded-xl bg-muted flex items-center justify-center">
                              <Package className="w-6 h-6 text-muted-foreground" />
                            </div>
                          )}
                          <div>
                            <p className="font-semibold text-foreground text-sm">{order.products?.name ?? 'Produit'}</p>
                            <p className="text-xs text-primary font-bold">{formatPrice(order.products?.price ?? 0)}</p>
                          </div>
                        </div>
                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${st.color}`}>
                          <StIcon className="w-3 h-3" />{st.label}
                        </span>
                      </div>

                      {/* Customer info */}
                      <div className="space-y-1.5 bg-muted/50 rounded-xl p-3">
                        {order.customer_name && (
                          <div className="flex items-center gap-2 text-sm"><User className="w-4 h-4 text-muted-foreground" />{order.customer_name}</div>
                        )}
                        {order.customer_phone && (
                          <a href={`tel:${order.customer_phone}`} className="flex items-center gap-2 text-sm text-primary">
                            <Phone className="w-4 h-4" />{order.customer_phone}
                          </a>
                        )}
                        {order.delivery_address && (
                          <div className="flex items-center gap-2 text-sm"><MapPin className="w-4 h-4 text-muted-foreground" />{order.delivery_address}</div>
                        )}
                        {order.delivery_notes && (
                          <p className="text-xs text-muted-foreground italic mt-1">📝 {order.delivery_notes}</p>
                        )}
                      </div>

                      {order.delivery_fee > 0 && (
                        <p className="text-xs text-muted-foreground">Frais de livraison : <span className="font-bold text-foreground">{formatPrice(order.delivery_fee)}</span></p>
                      )}

                      {/* Actions */}
                      <div className="flex gap-2">
                        {order.status === 'confirmed' && (
                          <Button onClick={() => markInProgress(order.id)} disabled={updatingId === order.id}
                            variant="outline" className="flex-1 rounded-xl gap-1.5">
                            <Truck className="w-4 h-4" />En route
                          </Button>
                        )}
                        <Button onClick={() => markDelivered(order.id)} disabled={updatingId === order.id}
                          className="flex-1 rounded-xl gap-1.5">
                          <CheckCircle2 className="w-4 h-4" />Livrée
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        )}

        {pendingOrders.length === 0 && (
          <div className="text-center py-12">
            <CheckCircle2 className="w-16 h-16 text-emerald-500 mx-auto mb-4" />
            <p className="text-lg font-medium text-foreground">Aucune livraison en attente</p>
            <p className="text-sm text-muted-foreground">Vous êtes à jour ! 🎉</p>
          </div>
        )}

        {/* Completed orders */}
        {completedOrders.length > 0 && (
          <div>
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
              Historique ({completedOrders.length})
            </h2>
            <div className="space-y-2">
              {completedOrders.slice(0, 10).map(order => {
                const st = STATUS_MAP[order.status] ?? STATUS_MAP.delivered;
                return (
                  <Card key={order.id} className="rounded-xl">
                    <CardContent className="p-3 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Package className="w-5 h-5 text-muted-foreground" />
                        <div>
                          <p className="text-sm font-medium text-foreground">{order.products?.name ?? 'Produit'}</p>
                          <p className="text-xs text-muted-foreground">{order.customer_name}</p>
                        </div>
                      </div>
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${st.color}`}>
                        {st.label}
                      </span>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
