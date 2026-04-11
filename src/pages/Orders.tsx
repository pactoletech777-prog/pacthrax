import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMyOrders } from '@/hooks/useOrders';
import { useRealtimeOrders } from '@/hooks/useRealtimeOrders';
import { useAvailableDrivers, useAssignDriver } from '@/hooks/useDrivers';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { formatPrice } from '@/lib/image-utils';
import { ArrowLeft, Package, Clock, CheckCircle2, Truck, Download, UserPlus } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle
} from '@/components/ui/dialog';

const STATUSES = [
  { value: 'all', label: 'Tout', icon: Package },
  { value: 'pending', label: 'En attente', icon: Clock },
  { value: 'confirmed', label: 'Confirmée', icon: CheckCircle2 },
  { value: 'delivered', label: 'Livrée', icon: Truck },
] as const;

const STATUS_CONFIG: Record<string, { label: string; color: string; icon: typeof Clock }> = {
  pending: { label: 'En attente', color: 'bg-amber-100 text-amber-800', icon: Clock },
  confirmed: { label: 'Confirmée', color: 'bg-blue-100 text-blue-800', icon: CheckCircle2 },
  delivered: { label: 'Livrée', color: 'bg-emerald-100 text-emerald-800', icon: Truck },
};

export default function Orders() {
  const navigate = useNavigate();
  const { data: orders, isLoading } = useMyOrders();
  const { data: availableDrivers } = useAvailableDrivers();
  const assignDriver = useAssignDriver();
  const [filter, setFilter] = useState('all');
  const [assignOrderId, setAssignOrderId] = useState<string | null>(null);
  const qc = useQueryClient();

  // Enable realtime on this page too
  useRealtimeOrders();

  const filtered = filter === 'all' ? orders : orders?.filter((o: any) => o.status === filter);

  const updateStatus = async (orderId: string, newStatus: string) => {
    const { error } = await supabase.from('orders').update({ status: newStatus }).eq('id', orderId);
    if (error) {
      toast.error('Erreur de mise à jour');
    } else {
      toast.success(`Commande ${STATUS_CONFIG[newStatus]?.label.toLowerCase()}`);
      qc.invalidateQueries({ queryKey: ['orders'] });
    }
  };

  const nextStatus = (current: string) => {
    if (current === 'pending') return 'confirmed';
    if (current === 'confirmed') return 'delivered';
    return null;
  };

  const exportCSV = () => {
    if (!orders?.length) return;
    const header = 'Date,Produit,Prix (FCFA),Client,Téléphone,Statut\n';
    const rows = orders.map((o: any) => {
      const date = new Date(o.created_at).toLocaleDateString('fr-FR');
      const name = (o.products?.name ?? 'Produit').replace(/,/g, ' ');
      const price = o.products?.price ?? 0;
      const status = STATUS_CONFIG[o.status]?.label ?? o.status;
      const customer = (o.customer_name || '').replace(/,/g, ' ');
      const phone = (o.customer_phone || '').replace(/,/g, ' ');
      return `${date},${name},${price},${customer},${phone},${status}`;
    }).join('\n');
    const blob = new Blob(['\uFEFF' + header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `commandes-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Export téléchargé !');
  };

  const pendingCount = orders?.filter((o: any) => o.status === 'pending').length ?? 0;
  const confirmedCount = orders?.filter((o: any) => o.status === 'confirmed').length ?? 0;
  const deliveredCount = orders?.filter((o: any) => o.status === 'delivered').length ?? 0;

  return (
    <div className="min-h-screen bg-background pb-8">
      <div className="flex items-center gap-3 px-6 py-4">
        <button onClick={() => navigate('/dashboard')} className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-xl font-bold text-foreground">Commandes</h1>
        {orders && orders.length > 0 && (
          <button onClick={exportCSV} className="ml-auto w-10 h-10 rounded-full bg-muted flex items-center justify-center" title="Exporter CSV">
            <Download className="w-5 h-5 text-foreground" />
          </button>
        )}
      </div>

      {/* Quick stats */}
      {orders && orders.length > 0 && (
        <div className="px-6 mb-4 flex gap-2">
          <div className="flex-1 bg-amber-50 rounded-xl p-2.5 text-center">
            <p className="text-lg font-bold text-amber-700">{pendingCount}</p>
            <p className="text-[10px] text-amber-600">En attente</p>
          </div>
          <div className="flex-1 bg-blue-50 rounded-xl p-2.5 text-center">
            <p className="text-lg font-bold text-blue-700">{confirmedCount}</p>
            <p className="text-[10px] text-blue-600">Confirmées</p>
          </div>
          <div className="flex-1 bg-emerald-50 rounded-xl p-2.5 text-center">
            <p className="text-lg font-bold text-emerald-700">{deliveredCount}</p>
            <p className="text-[10px] text-emerald-600">Livrées</p>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="px-6 mb-4">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {STATUSES.map(({ value, label, icon: Icon }) => (
            <button
              key={value}
              onClick={() => setFilter(value)}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
                filter === value ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="px-6 space-y-3">
        {isLoading ? (
          [1, 2, 3].map((i) => <Skeleton key={i} className="h-24 w-full rounded-xl" />)
        ) : !filtered?.length ? (
          <div className="text-center py-16">
            <Package className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
            <p className="text-lg font-medium text-muted-foreground">Aucune commande</p>
            <p className="text-sm text-muted-foreground">
              {filter !== 'all' ? 'Aucune commande avec ce statut' : 'Les commandes apparaîtront ici'}
            </p>
          </div>
        ) : (
          filtered.map((order: any) => {
            const config = STATUS_CONFIG[order.status] || STATUS_CONFIG.pending;
            const StatusIcon = config.icon;
            const next = nextStatus(order.status);

            return (
              <Card key={order.id} className="overflow-hidden rounded-2xl">
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      {order.products?.image_url ? (
                        <img src={order.products.image_url} alt="" className="w-12 h-12 rounded-xl object-cover" loading="lazy" />
                      ) : (
                        <div className="w-12 h-12 rounded-xl bg-muted flex items-center justify-center">
                          <Package className="w-5 h-5 text-muted-foreground" />
                        </div>
                      )}
                      <div>
                        <p className="font-semibold text-foreground text-sm">{order.products?.name ?? 'Produit'}</p>
                        <p className="text-primary font-bold text-sm">{formatPrice(order.products?.price ?? 0)}</p>
                      </div>
                    </div>
                    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${config.color}`}>
                      <StatusIcon className="w-3 h-3" />
                      {config.label}
                    </span>
                  </div>

                  {(order.customer_name || order.customer_phone) && (
                    <div className="text-xs text-muted-foreground bg-muted/50 rounded-lg px-3 py-2">
                      {order.customer_name && <span className="font-medium">{order.customer_name}</span>}
                      {order.customer_phone && <span> • {order.customer_phone}</span>}
                    </div>
                  )}

                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>{new Date(order.created_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                  </div>

                  <div className="flex gap-2">
                    {next && (
                      <button
                        onClick={() => updateStatus(order.id, next)}
                        className="flex-1 py-2.5 rounded-xl text-sm font-semibold bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
                      >
                        Marquer {STATUS_CONFIG[next].label.toLowerCase()}
                      </button>
                    )}
                    {order.status === 'pending' && availableDrivers && availableDrivers.length > 0 && (
                      <button
                        onClick={() => setAssignOrderId(order.id)}
                        className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold border border-primary text-primary hover:bg-primary/10 transition-colors"
                      >
                        <UserPlus className="w-4 h-4" />
                        Livreur
                      </button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>

      {/* Driver assignment dialog */}
      <Dialog open={!!assignOrderId} onOpenChange={(open) => { if (!open) setAssignOrderId(null); }}>
        <DialogContent className="max-w-sm mx-auto rounded-2xl">
          <DialogHeader>
            <DialogTitle>Assigner un livreur</DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            {availableDrivers?.map(driver => (
              <button
                key={driver.id}
                onClick={async () => {
                  if (!assignOrderId) return;
                  try {
                    await assignDriver.mutateAsync({ orderId: assignOrderId, driverId: driver.id });
                    toast.success(`Commande assignée à ${driver.name}`);
                    setAssignOrderId(null);
                  } catch {
                    toast.error('Erreur d\'assignation');
                  }
                }}
                className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-muted transition-colors text-left"
              >
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                  <Truck className="w-5 h-5 text-primary" />
                </div>
                <div className="flex-1">
                  <p className="font-medium text-foreground text-sm">{driver.name}</p>
                  <p className="text-xs text-muted-foreground">{driver.zone || driver.phone}</p>
                </div>
              </button>
            ))}
            {(!availableDrivers || availableDrivers.length === 0) && (
              <p className="text-center text-muted-foreground py-4 text-sm">Aucun livreur disponible</p>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
