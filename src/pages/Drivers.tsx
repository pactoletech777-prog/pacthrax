import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMyDrivers, useCreateDriver, useUpdateDriver, useDeleteDriver, Driver } from '@/hooks/useDrivers';
import { useMyDeliveryZones, useCreateDeliveryZone, useUpdateDeliveryZone, useDeleteDeliveryZone, DeliveryZone, calculateDeliveryFee } from '@/hooks/useDeliveryZones';
import { useAuth } from '@/hooks/useAuth';
import { useMyOrders } from '@/hooks/useOrders';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { formatPrice } from '@/lib/image-utils';
import {
  ArrowLeft, Plus, Truck, Phone, MapPin, User, Bike, Car,
  MoreVertical, Trash2, Edit2, CircleDot, Route, Link2, BarChart3, Clock, DollarSign, CheckCircle2, TrendingUp
} from 'lucide-react';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

const VEHICLE_TYPES = [
  { value: 'moto', label: 'Moto', icon: Bike },
  { value: 'velo', label: 'Vélo', icon: Bike },
  { value: 'voiture', label: 'Voiture', icon: Car },
  { value: 'apied', label: 'À pied', icon: User },
];

const STATUS_CONFIG: Record<string, { label: string; color: string }> = {
  available: { label: 'Disponible', color: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400' },
  busy: { label: 'En course', color: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400' },
  offline: { label: 'Hors ligne', color: 'bg-muted text-muted-foreground' },
};

export default function Drivers() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { data: drivers, isLoading } = useMyDrivers();
  const { data: orders } = useMyOrders();
  const { data: zones, isLoading: zonesLoading } = useMyDeliveryZones();
  const createDriver = useCreateDriver();
  const updateDriver = useUpdateDriver();
  const deleteDriver = useDeleteDriver();
  const createZone = useCreateDeliveryZone();
  const updateZone = useUpdateDeliveryZone();
  const deleteZone = useDeleteDeliveryZone();

  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Driver | null>(null);
  const [form, setForm] = useState({ name: '', phone: '', zone: '', vehicle_type: 'moto' });
  const [showZoneForm, setShowZoneForm] = useState(false);
  const [editingZone, setEditingZone] = useState<DeliveryZone | null>(null);
  const [zoneForm, setZoneForm] = useState({ zone_name: '', base_fee: 500, per_km_fee: 100, max_distance_km: 20 });

  const resetForm = () => { setForm({ name: '', phone: '', zone: '', vehicle_type: 'moto' }); setEditing(null); setShowForm(false); };
  const resetZoneForm = () => { setZoneForm({ zone_name: '', base_fee: 500, per_km_fee: 100, max_distance_km: 20 }); setEditingZone(null); setShowZoneForm(false); };

  const handleSubmit = async () => {
    if (!form.name.trim() || !form.phone.trim()) { toast.error('Nom et téléphone requis'); return; }
    try {
      if (editing) { await updateDriver.mutateAsync({ id: editing.id, ...form }); toast.success('Livreur modifié !'); }
      else { await createDriver.mutateAsync({ ...form, seller_id: user!.id }); toast.success('Livreur ajouté !'); }
      resetForm();
    } catch { toast.error('Erreur'); }
  };

  const handleEdit = (d: Driver) => { setForm({ name: d.name, phone: d.phone, zone: d.zone, vehicle_type: d.vehicle_type }); setEditing(d); setShowForm(true); };
  const handleDelete = async (id: string) => { try { await deleteDriver.mutateAsync(id); toast.success('Supprimé'); } catch { toast.error('Erreur'); } };
  const toggleStatus = async (d: Driver) => {
    const next = d.status === 'available' ? 'offline' : 'available';
    await updateDriver.mutateAsync({ id: d.id, status: next as any });
    toast.success(`${d.name} → ${STATUS_CONFIG[next].label}`);
  };

  const handleZoneSubmit = async () => {
    if (!zoneForm.zone_name.trim()) { toast.error('Nom de zone requis'); return; }
    try {
      if (editingZone) { await updateZone.mutateAsync({ id: editingZone.id, ...zoneForm }); toast.success('Zone modifiée !'); }
      else { await createZone.mutateAsync({ ...zoneForm, seller_id: user!.id }); toast.success('Zone ajoutée !'); }
      resetZoneForm();
    } catch { toast.error('Erreur'); }
  };

  const handleEditZone = (z: DeliveryZone) => {
    setZoneForm({ zone_name: z.zone_name, base_fee: z.base_fee, per_km_fee: z.per_km_fee, max_distance_km: z.max_distance_km });
    setEditingZone(z); setShowZoneForm(true);
  };

  const availableCount = drivers?.filter(d => d.status === 'available').length ?? 0;
  const busyCount = drivers?.filter(d => d.status === 'busy').length ?? 0;

  // Compute per-driver stats
  const driverStats = useMemo(() => {
    if (!drivers || !orders) return [];
    return drivers.map(driver => {
      const driverOrders = orders.filter((o: any) => o.driver_id === driver.id);
      const delivered = driverOrders.filter((o: any) => o.status === 'delivered');
      const totalRevenue = delivered.reduce((sum: number, o: any) => sum + (o.delivery_fee || 0), 0);
      
      // Average delivery time (created_at → delivered_at)
      const times = delivered
        .filter((o: any) => o.delivered_at)
        .map((o: any) => new Date(o.delivered_at).getTime() - new Date(o.created_at).getTime());
      const avgTimeMs = times.length > 0 ? times.reduce((a: number, b: number) => a + b, 0) / times.length : 0;
      const avgTimeMin = Math.round(avgTimeMs / 60000);

      const pending = driverOrders.filter((o: any) => o.status === 'confirmed' || o.status === 'delivering').length;
      const successRate = driverOrders.length > 0 ? Math.round((delivered.length / driverOrders.length) * 100) : 0;

      return { driver, deliveredCount: delivered.length, totalOrders: driverOrders.length, totalRevenue, avgTimeMin, pending, successRate };
    }).sort((a, b) => b.deliveredCount - a.deliveredCount);
  }, [drivers, orders]);

  return (
    <div className="min-h-screen bg-background pb-8">
      <div className="flex items-center gap-3 px-6 py-4">
        <button onClick={() => navigate('/dashboard')} className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-xl font-bold text-foreground">Livraison</h1>
      </div>

      <div className="px-6">
        <Tabs defaultValue="drivers">
          <TabsList className="w-full rounded-xl mb-4">
            <TabsTrigger value="drivers" className="flex-1 gap-1.5 rounded-lg text-xs"><Truck className="w-4 h-4" />Livreurs</TabsTrigger>
            <TabsTrigger value="stats" className="flex-1 gap-1.5 rounded-lg text-xs"><BarChart3 className="w-4 h-4" />Stats</TabsTrigger>
            <TabsTrigger value="zones" className="flex-1 gap-1.5 rounded-lg text-xs"><Route className="w-4 h-4" />Zones</TabsTrigger>
          </TabsList>

          {/* ===== DRIVERS TAB ===== */}
          <TabsContent value="drivers" className="space-y-4">
            {drivers && drivers.length > 0 && (
              <div className="flex gap-2">
                <div className="flex-1 bg-emerald-50 dark:bg-emerald-900/20 rounded-xl p-2.5 text-center">
                  <p className="text-lg font-bold text-emerald-700 dark:text-emerald-400">{availableCount}</p>
                  <p className="text-[10px] text-emerald-600 dark:text-emerald-500">Disponibles</p>
                </div>
                <div className="flex-1 bg-amber-50 dark:bg-amber-900/20 rounded-xl p-2.5 text-center">
                  <p className="text-lg font-bold text-amber-700 dark:text-amber-400">{busyCount}</p>
                  <p className="text-[10px] text-amber-600 dark:text-amber-500">En course</p>
                </div>
                <div className="flex-1 bg-muted rounded-xl p-2.5 text-center">
                  <p className="text-lg font-bold text-foreground">{(drivers.length) - availableCount - busyCount}</p>
                  <p className="text-[10px] text-muted-foreground">Hors ligne</p>
                </div>
              </div>
            )}

            <Button onClick={() => { resetForm(); setShowForm(true); }} className="w-full rounded-xl h-12 gap-2">
              <Plus className="w-5 h-5" /> Ajouter un livreur
            </Button>

            {isLoading ? (
              [1, 2, 3].map(i => <Skeleton key={i} className="h-24 w-full rounded-xl" />)
            ) : !drivers?.length ? (
              <div className="text-center py-12">
                <Truck className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                <p className="text-lg font-medium text-muted-foreground">Aucun livreur</p>
                <p className="text-sm text-muted-foreground">Ajoutez vos livreurs pour gérer les livraisons</p>
              </div>
            ) : (
              <div className="space-y-3">
                {drivers.map(driver => {
                  const sc = STATUS_CONFIG[driver.status];
                  const VI = VEHICLE_TYPES.find(v => v.value === driver.vehicle_type)?.icon ?? Truck;
                  return (
                    <Card key={driver.id} className="rounded-2xl">
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex items-center gap-3">
                            <div className="w-11 h-11 rounded-full bg-primary/10 flex items-center justify-center">
                              <VI className="w-5 h-5 text-primary" />
                            </div>
                            <div>
                              <p className="font-semibold text-foreground">{driver.name}</p>
                              <div className="flex items-center gap-1 text-xs text-muted-foreground"><Phone className="w-3 h-3" />{driver.phone}</div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${sc.color}`}>
                              <CircleDot className="w-3 h-3" />{sc.label}
                            </span>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <button className="w-8 h-8 rounded-full hover:bg-muted flex items-center justify-center"><MoreVertical className="w-4 h-4" /></button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem onClick={() => handleEdit(driver)}><Edit2 className="w-4 h-4 mr-2" />Modifier</DropdownMenuItem>
                                <DropdownMenuItem onClick={() => toggleStatus(driver)}><CircleDot className="w-4 h-4 mr-2" />{driver.status === 'available' ? 'Hors ligne' : 'Disponible'}</DropdownMenuItem>
                                <DropdownMenuItem onClick={async () => {
                                  const { data } = await supabase.from('drivers').select('access_token').eq('id', driver.id).single();
                                  if (data?.access_token) {
                                    const link = `${window.location.origin}/driver/${data.access_token}`;
                                    navigator.clipboard.writeText(link);
                                    toast.success('Lien du tableau de bord copié !');
                                  }
                                }}><Link2 className="w-4 h-4 mr-2" />Copier le lien</DropdownMenuItem>
                                <DropdownMenuItem onClick={() => handleDelete(driver.id)} className="text-destructive"><Trash2 className="w-4 h-4 mr-2" />Supprimer</DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </div>
                        {driver.zone && (
                          <div className="flex items-center gap-1 text-xs text-muted-foreground bg-muted/50 rounded-lg px-3 py-1.5 mt-1">
                            <MapPin className="w-3 h-3" />{driver.zone}
                          </div>
                        )}
                        {driver.total_deliveries > 0 && (
                          <p className="text-xs text-muted-foreground mt-1">{driver.total_deliveries} livraison{driver.total_deliveries > 1 ? 's' : ''}</p>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </TabsContent>

          {/* ===== STATS TAB ===== */}
          <TabsContent value="stats" className="space-y-4">
            {driverStats.length === 0 ? (
              <div className="text-center py-12">
                <BarChart3 className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                <p className="text-lg font-medium text-muted-foreground">Aucune donnée</p>
                <p className="text-sm text-muted-foreground">Les statistiques apparaîtront une fois des livraisons effectuées</p>
              </div>
            ) : (
              <>
                {/* Global summary */}
                <div className="grid grid-cols-3 gap-2">
                  <div className="bg-primary/10 rounded-xl p-3 text-center">
                    <CheckCircle2 className="w-5 h-5 text-primary mx-auto mb-1" />
                    <p className="text-lg font-bold text-foreground">{driverStats.reduce((s, d) => s + d.deliveredCount, 0)}</p>
                    <p className="text-[10px] text-muted-foreground">Livrées</p>
                  </div>
                  <div className="bg-accent rounded-xl p-3 text-center">
                    <Clock className="w-5 h-5 text-accent-foreground mx-auto mb-1" />
                    <p className="text-lg font-bold text-foreground">
                      {(() => { const all = driverStats.filter(d => d.avgTimeMin > 0); return all.length ? Math.round(all.reduce((s, d) => s + d.avgTimeMin, 0) / all.length) : 0; })()} min
                    </p>
                    <p className="text-[10px] text-muted-foreground">Temps moy.</p>
                  </div>
                  <div className="bg-secondary rounded-xl p-3 text-center">
                    <DollarSign className="w-5 h-5 text-secondary-foreground mx-auto mb-1" />
                    <p className="text-lg font-bold text-foreground">{formatPrice(driverStats.reduce((s, d) => s + d.totalRevenue, 0))}</p>
                    <p className="text-[10px] text-muted-foreground">Revenus</p>
                  </div>
                </div>

                {/* Per-driver stats */}
                <div className="space-y-3">
                  {driverStats.map(({ driver, deliveredCount, totalOrders, totalRevenue, avgTimeMin, pending, successRate }, idx) => {
                    const VI = VEHICLE_TYPES.find(v => v.value === driver.vehicle_type)?.icon ?? Truck;
                    return (
                      <Card key={driver.id} className="rounded-2xl">
                        <CardContent className="p-4">
                          <div className="flex items-center gap-3 mb-3">
                            <div className="relative">
                              <div className="w-11 h-11 rounded-full bg-primary/10 flex items-center justify-center">
                                <VI className="w-5 h-5 text-primary" />
                              </div>
                              {idx === 0 && deliveredCount > 0 && (
                                <span className="absolute -top-1 -right-1 text-xs">🏆</span>
                              )}
                            </div>
                            <div className="flex-1">
                              <p className="font-semibold text-foreground">{driver.name}</p>
                              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                {driver.zone && <span className="flex items-center gap-0.5"><MapPin className="w-3 h-3" />{driver.zone}</span>}
                              </div>
                            </div>
                            {pending > 0 && (
                              <span className="bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400 text-xs font-medium px-2 py-0.5 rounded-full">
                                {pending} en cours
                              </span>
                            )}
                          </div>

                          <div className="grid grid-cols-4 gap-1.5">
                            <div className="bg-muted/50 rounded-lg p-2 text-center">
                              <p className="text-xs text-muted-foreground">Livrées</p>
                              <p className="text-sm font-bold text-foreground">{deliveredCount}</p>
                            </div>
                            <div className="bg-muted/50 rounded-lg p-2 text-center">
                              <p className="text-xs text-muted-foreground">Taux</p>
                              <p className="text-sm font-bold text-foreground">{successRate}%</p>
                            </div>
                            <div className="bg-muted/50 rounded-lg p-2 text-center">
                              <p className="text-xs text-muted-foreground">Temps</p>
                              <p className="text-sm font-bold text-foreground">{avgTimeMin > 0 ? `${avgTimeMin}m` : '—'}</p>
                            </div>
                            <div className="bg-primary/10 rounded-lg p-2 text-center">
                              <p className="text-xs text-muted-foreground">Revenus</p>
                              <p className="text-xs font-bold text-primary">{formatPrice(totalRevenue)}</p>
                            </div>
                          </div>

                          {/* Mini progress bar for success rate */}
                          {totalOrders > 0 && (
                            <div className="mt-2">
                              <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                                <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${successRate}%` }} />
                              </div>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </>
            )}
          </TabsContent>

          <TabsContent value="zones" className="space-y-4">
            <Button onClick={() => { resetZoneForm(); setShowZoneForm(true); }} className="w-full rounded-xl h-12 gap-2">
              <Plus className="w-5 h-5" /> Ajouter une zone
            </Button>

            {zonesLoading ? (
              [1, 2].map(i => <Skeleton key={i} className="h-20 w-full rounded-xl" />)
            ) : !zones?.length ? (
              <div className="text-center py-12">
                <Route className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                <p className="text-lg font-medium text-muted-foreground">Aucune zone configurée</p>
                <p className="text-sm text-muted-foreground">Définissez vos zones et tarifs de livraison</p>
              </div>
            ) : (
              <div className="space-y-3">
                {zones.map(zone => (
                  <Card key={zone.id} className="rounded-2xl">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <p className="font-semibold text-foreground flex items-center gap-1.5">
                            <MapPin className="w-4 h-4 text-primary" />{zone.zone_name}
                          </p>
                          <p className="text-xs text-muted-foreground mt-0.5">Max {zone.max_distance_km} km</p>
                        </div>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <button className="w-8 h-8 rounded-full hover:bg-muted flex items-center justify-center"><MoreVertical className="w-4 h-4" /></button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => handleEditZone(zone)}><Edit2 className="w-4 h-4 mr-2" />Modifier</DropdownMenuItem>
                            <DropdownMenuItem onClick={async () => { await deleteZone.mutateAsync(zone.id); toast.success('Zone supprimée'); }} className="text-destructive">
                              <Trash2 className="w-4 h-4 mr-2" />Supprimer
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                      <div className="grid grid-cols-3 gap-2 mt-3">
                        <div className="bg-muted/50 rounded-lg p-2 text-center">
                          <p className="text-xs text-muted-foreground">Base</p>
                          <p className="text-sm font-bold text-foreground">{formatPrice(zone.base_fee)}</p>
                        </div>
                        <div className="bg-muted/50 rounded-lg p-2 text-center">
                          <p className="text-xs text-muted-foreground">/km</p>
                          <p className="text-sm font-bold text-foreground">{formatPrice(zone.per_km_fee)}</p>
                        </div>
                        <div className="bg-primary/10 rounded-lg p-2 text-center">
                          <p className="text-xs text-muted-foreground">Ex. 5km</p>
                          <p className="text-sm font-bold text-primary">{formatPrice(calculateDeliveryFee(zone, 5))}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>

      {/* Driver form dialog */}
      <Dialog open={showForm} onOpenChange={(open) => { if (!open) resetForm(); }}>
        <DialogContent className="max-w-sm mx-auto rounded-2xl">
          <DialogHeader><DialogTitle>{editing ? 'Modifier le livreur' : 'Nouveau livreur'}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div>
              <label className="text-sm font-medium text-foreground mb-1 block">Nom complet *</label>
              <Input placeholder="Ex: Moussa Diallo" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} className="rounded-xl" />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground mb-1 block">Téléphone *</label>
              <Input placeholder="Ex: +225 07 00 00 00" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} className="rounded-xl" />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground mb-1 block">Zone de livraison</label>
              <Input placeholder="Ex: Cocody, Plateau" value={form.zone} onChange={e => setForm(f => ({ ...f, zone: e.target.value }))} className="rounded-xl" />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground mb-1 block">Véhicule</label>
              <div className="grid grid-cols-4 gap-2">
                {VEHICLE_TYPES.map(({ value, label, icon: Icon }) => (
                  <button key={value} onClick={() => setForm(f => ({ ...f, vehicle_type: value }))}
                    className={`flex flex-col items-center gap-1 p-2 rounded-xl border-2 transition-colors text-xs ${form.vehicle_type === value ? 'border-primary bg-primary/10 text-primary' : 'border-border text-muted-foreground'}`}>
                    <Icon className="w-5 h-5" />{label}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex gap-2 pt-2">
              <Button variant="outline" onClick={resetForm} className="flex-1 rounded-xl">Annuler</Button>
              <Button onClick={handleSubmit} disabled={createDriver.isPending || updateDriver.isPending} className="flex-1 rounded-xl">
                {editing ? 'Modifier' : 'Ajouter'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Zone form dialog */}
      <Dialog open={showZoneForm} onOpenChange={(open) => { if (!open) resetZoneForm(); }}>
        <DialogContent className="max-w-sm mx-auto rounded-2xl">
          <DialogHeader><DialogTitle>{editingZone ? 'Modifier la zone' : 'Nouvelle zone de livraison'}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div>
              <label className="text-sm font-medium text-foreground mb-1 block">Nom de la zone *</label>
              <Input placeholder="Ex: Cocody" value={zoneForm.zone_name} onChange={e => setZoneForm(f => ({ ...f, zone_name: e.target.value }))} className="rounded-xl" />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground mb-1 block">Tarif de base (FCFA)</label>
              <Input type="number" value={zoneForm.base_fee} onChange={e => setZoneForm(f => ({ ...f, base_fee: Number(e.target.value) }))} className="rounded-xl" />
              <p className="text-xs text-muted-foreground mt-0.5">Montant minimum facturé pour chaque livraison</p>
            </div>
            <div>
              <label className="text-sm font-medium text-foreground mb-1 block">Tarif par km (FCFA)</label>
              <Input type="number" value={zoneForm.per_km_fee} onChange={e => setZoneForm(f => ({ ...f, per_km_fee: Number(e.target.value) }))} className="rounded-xl" />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground mb-1 block">Distance max (km)</label>
              <Input type="number" value={zoneForm.max_distance_km} onChange={e => setZoneForm(f => ({ ...f, max_distance_km: Number(e.target.value) }))} className="rounded-xl" />
            </div>
            {/* Preview */}
            <div className="bg-muted/50 rounded-xl p-3">
              <p className="text-xs font-medium text-muted-foreground mb-2">Simulation du tarif</p>
              <div className="grid grid-cols-3 gap-2 text-center">
                {[2, 5, 10].map(km => (
                  <div key={km}>
                    <p className="text-[10px] text-muted-foreground">{km} km</p>
                    <p className="text-sm font-bold text-primary">
                      {formatPrice(zoneForm.base_fee + km * zoneForm.per_km_fee)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
            <div className="flex gap-2 pt-2">
              <Button variant="outline" onClick={resetZoneForm} className="flex-1 rounded-xl">Annuler</Button>
              <Button onClick={handleZoneSubmit} disabled={createZone.isPending || updateZone.isPending} className="flex-1 rounded-xl">
                {editingZone ? 'Modifier' : 'Ajouter'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
