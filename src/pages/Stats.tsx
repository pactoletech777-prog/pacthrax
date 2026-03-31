import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMyOrders } from '@/hooks/useOrders';
import { useMyProducts } from '@/hooks/useProducts';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { formatPrice } from '@/lib/image-utils';
import { ArrowLeft, TrendingUp, ShoppingBag, BarChart3, Target } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip } from 'recharts';

export default function Stats() {
  const navigate = useNavigate();
  const { data: orders, isLoading: ordersLoading } = useMyOrders();
  const { data: products, isLoading: productsLoading } = useMyProducts();

  const isLoading = ordersLoading || productsLoading;

  // Weekly sales data (last 8 weeks)
  const weeklySales = useMemo(() => {
    if (!orders?.length) return [];
    const now = new Date();
    const weeks: { label: string; total: number; count: number }[] = [];

    for (let i = 7; i >= 0; i--) {
      const weekStart = new Date(now);
      weekStart.setDate(now.getDate() - (i * 7 + now.getDay()));
      weekStart.setHours(0, 0, 0, 0);
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekStart.getDate() + 7);

      const weekOrders = orders.filter((o: any) => {
        const d = new Date(o.created_at);
        return d >= weekStart && d < weekEnd;
      });

      weeks.push({
        label: `S${8 - i}`,
        total: weekOrders.reduce((s: number, o: any) => s + (o.products?.price ?? 0), 0),
        count: weekOrders.length,
      });
    }
    return weeks;
  }, [orders]);

  // Top products
  const topProducts = useMemo(() => {
    if (!orders?.length) return [];
    const counts: Record<string, { name: string; count: number; revenue: number; image: string | null }> = {};
    orders.forEach((o: any) => {
      const pid = o.product_id;
      if (!counts[pid]) {
        counts[pid] = { name: o.products?.name ?? 'Produit', count: 0, revenue: 0, image: o.products?.image_url ?? null };
      }
      counts[pid].count++;
      counts[pid].revenue += o.products?.price ?? 0;
    });
    return Object.values(counts).sort((a, b) => b.count - a.count).slice(0, 5);
  }, [orders]);

  // Conversion rate
  const totalProducts = products?.length ?? 0;
  const activeProducts = products?.filter((p: any) => p.is_active)?.length ?? 0;
  const totalOrders = orders?.length ?? 0;
  const deliveredOrders = orders?.filter((o: any) => o.status === 'delivered')?.length ?? 0;
  const conversionRate = totalOrders > 0 ? Math.round((deliveredOrders / totalOrders) * 100) : 0;
  const totalRevenue = orders?.reduce((s: number, o: any) => s + (o.products?.price ?? 0), 0) ?? 0;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background p-6 space-y-4">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-48 w-full rounded-xl" />
        <Skeleton className="h-32 w-full rounded-xl" />
        <Skeleton className="h-32 w-full rounded-xl" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-8">
      {/* Header */}
      <div className="flex items-center gap-3 px-6 py-4">
        <button onClick={() => navigate('/dashboard')} className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-xl font-bold text-foreground">Statistiques</h1>
      </div>

      <div className="px-6 space-y-5">
        {/* Summary cards */}
        <div className="grid grid-cols-2 gap-3">
          <Card className="rounded-2xl">
            <CardContent className="p-4">
              <TrendingUp className="w-6 h-6 text-accent mb-2" />
              <p className="text-2xl font-bold text-foreground">{formatPrice(totalRevenue)}</p>
              <p className="text-xs text-muted-foreground">Revenus totaux</p>
            </CardContent>
          </Card>
          <Card className="rounded-2xl">
            <CardContent className="p-4">
              <ShoppingBag className="w-6 h-6 text-primary mb-2" />
              <p className="text-2xl font-bold text-foreground">{totalOrders}</p>
              <p className="text-xs text-muted-foreground">Commandes</p>
            </CardContent>
          </Card>
          <Card className="rounded-2xl">
            <CardContent className="p-4">
              <Target className="w-6 h-6 text-emerald-500 mb-2" />
              <p className="text-2xl font-bold text-foreground">{conversionRate}%</p>
              <p className="text-xs text-muted-foreground">Taux de livraison</p>
            </CardContent>
          </Card>
          <Card className="rounded-2xl">
            <CardContent className="p-4">
              <BarChart3 className="w-6 h-6 text-blue-500 mb-2" />
              <p className="text-2xl font-bold text-foreground">{activeProducts}/{totalProducts}</p>
              <p className="text-xs text-muted-foreground">Produits actifs</p>
            </CardContent>
          </Card>
        </div>

        {/* Weekly chart */}
        <Card className="rounded-2xl">
          <CardContent className="p-4">
            <h2 className="font-semibold text-foreground mb-4">Ventes par semaine</h2>
            {weeklySales.length > 0 ? (
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={weeklySales}>
                  <XAxis dataKey="label" tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
                  <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" tickFormatter={(v) => v >= 1000 ? `${v / 1000}k` : v} />
                  <Tooltip
                    formatter={(value: number) => [formatPrice(value), 'Revenus']}
                    contentStyle={{ borderRadius: 12, border: 'none', background: 'hsl(var(--card))' }}
                  />
                  <Bar dataKey="total" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-center text-muted-foreground py-8">Pas encore de données</p>
            )}
          </CardContent>
        </Card>

        {/* Top products */}
        <Card className="rounded-2xl">
          <CardContent className="p-4">
            <h2 className="font-semibold text-foreground mb-3">Produits les plus commandés</h2>
            {topProducts.length > 0 ? (
              <div className="space-y-3">
                {topProducts.map((p, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <span className="w-6 h-6 rounded-full bg-primary/10 text-primary text-xs font-bold flex items-center justify-center flex-shrink-0">
                      {i + 1}
                    </span>
                    {p.image ? (
                      <img src={p.image} alt="" className="w-10 h-10 rounded-lg object-cover" loading="lazy" />
                    ) : (
                      <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center">
                        <ShoppingBag className="w-4 h-4 text-muted-foreground" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{p.name}</p>
                      <p className="text-xs text-muted-foreground">{p.count} commande{p.count > 1 ? 's' : ''}</p>
                    </div>
                    <p className="text-sm font-semibold text-primary">{formatPrice(p.revenue)}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center text-muted-foreground py-6">Pas encore de commandes</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
