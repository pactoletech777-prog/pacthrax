import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMyDrivers, useCreateDriver, useUpdateDriver, useDeleteDriver, Driver } from '@/hooks/useDrivers';
import { useMyDeliveryZones, useCreateDeliveryZone, useUpdateDeliveryZone, useDeleteDeliveryZone, DeliveryZone } from '@/hooks/useDeliveryZones';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { formatPrice } from '@/lib/image-utils';
import {
  ArrowLeft, Plus, Truck, Phone, MapPin, User, Bike, Car,
  MoreVertical, Trash2, Edit2, CircleDot, DollarSign, Route
} from 'lucide-react';
import { toast } from 'sonner';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle
} from '@/components/ui/dialog';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';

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

  const resetForm = () => {
    setForm({ name: '', phone: '', zone: '', vehicle_type: 'moto' });
    setEditing(null);
    setShowForm(false);
  };

  const handleSubmit = async () => {
    if (!form.name.trim() || !form.phone.trim()) {
      toast.error('Nom et téléphone requis');
      return;
    }
    try {
      if (editing) {
        await updateDriver.mutateAsync({ id: editing.id, ...form });
        toast.success('Livreur modifié !');
      } else {
        await createDriver.mutateAsync({ ...form, seller_id: user!.id });
        toast.success('Livreur ajouté !');
      }
      resetForm();
    } catch {
      toast.error('Erreur lors de l\'enregistrement');
    }
  };

  const handleEdit = (driver: Driver) => {
    setForm({ name: driver.name, phone: driver.phone, zone: driver.zone, vehicle_type: driver.vehicle_type });
    setEditing(driver);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteDriver.mutateAsync(id);
      toast.success('Livreur supprimé');
    } catch {
      toast.error('Impossible de supprimer ce livreur');
    }
  };

  const toggleStatus = async (driver: Driver) => {
    const nextStatus = driver.status === 'available' ? 'offline' : 'available';
    await updateDriver.mutateAsync({ id: driver.id, status: nextStatus as any });
    toast.success(`${driver.name} est maintenant ${STATUS_CONFIG[nextStatus].label.toLowerCase()}`);
  };

  const resetZoneForm = () => {
    setZoneForm({ zone_name: '', base_fee: 500, per_km_fee: 100, max_distance_km: 20 });
    setEditingZone(null);
    setShowZoneForm(false);
  };

  const handleZoneSubmit = async () => {
    if (!zoneForm.zone_name.trim()) { toast.error('Nom de zone requis'); return; }
    try {
      if (editingZone) {
        await updateZone.mutateAsync({ id: editingZone.id, ...zoneForm });
        toast.success('Zone modifiée !');
      } else {
        await createZone.mutateAsync({ ...zoneForm, seller_id: user!.id });
        toast.success('Zone ajoutée !');
      }
      resetZoneForm();
    } catch { toast.error('Erreur'); }
  };

  const handleEditZone = (z: DeliveryZone) => {
    setZoneForm({ zone_name: z.zone_name, base_fee: z.base_fee, per_km_fee: z.per_km_fee, max_distance_km: z.max_distance_km });
    setEditingZone(z);
    setShowZoneForm(true);
  };

  const availableCount = drivers?.filter(d => d.status === 'available').length ?? 0;
  const busyCount = drivers?.filter(d => d.status === 'busy').length ?? 0;

  return (
    <div className="min-h-screen bg-background pb-8">
      {/* Header */}
      <div className="flex items-center gap-3 px-6 py-4">
        <button onClick={() => navigate('/dashboard')} className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-xl font-bold text-foreground">Livraison</h1>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="drivers" className="px-6 mb-4">
        <TabsList className="w-full rounded-xl">
          <TabsTrigger value="drivers" className="flex-1 gap-1.5 rounded-lg"><Truck className="w-4 h-4" />Livreurs</TabsTrigger>
          <TabsTrigger value="zones" className="flex-1 gap-1.5 rounded-lg"><Route className="w-4 h-4" />Zones & Tarifs</TabsTrigger>
        </TabsList>

        <TabsContent value="drivers" className="mt-4 -mx-6">{/* drivers tab start */}

      {/* Quick stats */}
      {drivers && drivers.length > 0 && (
        <div className="px-6 mb-4 flex gap-2">
          <div className="flex-1 bg-emerald-50 dark:bg-emerald-900/20 rounded-xl p-2.5 text-center">
            <p className="text-lg font-bold text-emerald-700 dark:text-emerald-400">{availableCount}</p>
            <p className="text-[10px] text-emerald-600 dark:text-emerald-500">Disponibles</p>
          </div>
          <div className="flex-1 bg-amber-50 dark:bg-amber-900/20 rounded-xl p-2.5 text-center">
            <p className="text-lg font-bold text-amber-700 dark:text-amber-400">{busyCount}</p>
            <p className="text-[10px] text-amber-600 dark:text-amber-500">En course</p>
          </div>
          <div className="flex-1 bg-muted rounded-xl p-2.5 text-center">
            <p className="text-lg font-bold text-foreground">{(drivers?.length ?? 0) - availableCount - busyCount}</p>
            <p className="text-[10px] text-muted-foreground">Hors ligne</p>
          </div>
        </div>
      )}

      {/* Add driver button */}
      <div className="px-6 mb-4">
        <Button onClick={() => { resetForm(); setShowForm(true); }} className="w-full rounded-xl h-12 gap-2">
          <Plus className="w-5 h-5" />
          Ajouter un livreur
        </Button>
      </div>

      {/* Add/Edit form dialog */}
      <Dialog open={showForm} onOpenChange={(open) => { if (!open) resetForm(); }}>
        <DialogContent className="max-w-sm mx-auto rounded-2xl">
          <DialogHeader>
            <DialogTitle>{editing ? 'Modifier le livreur' : 'Nouveau livreur'}</DialogTitle>
          </DialogHeader>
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
                  <button
                    key={value}
                    onClick={() => setForm(f => ({ ...f, vehicle_type: value }))}
                    className={`flex flex-col items-center gap-1 p-2 rounded-xl border-2 transition-colors text-xs ${
                      form.vehicle_type === value
                        ? 'border-primary bg-primary/10 text-primary'
                        : 'border-border text-muted-foreground'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    {label}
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

      {/* Driver list */}
      <div className="px-6 space-y-3">
        {isLoading ? (
          [1, 2, 3].map(i => <Skeleton key={i} className="h-24 w-full rounded-xl" />)
        ) : !drivers?.length ? (
          <div className="text-center py-16">
            <Truck className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
            <p className="text-lg font-medium text-muted-foreground">Aucun livreur</p>
            <p className="text-sm text-muted-foreground">Ajoutez vos livreurs pour gérer les livraisons</p>
          </div>
        ) : (
          drivers.map(driver => {
            const statusConfig = STATUS_CONFIG[driver.status];
            const VehicleIcon = VEHICLE_TYPES.find(v => v.value === driver.vehicle_type)?.icon ?? Truck;
            return (
              <Card key={driver.id} className="rounded-2xl overflow-hidden">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-full bg-primary/10 flex items-center justify-center">
                        <VehicleIcon className="w-5 h-5 text-primary" />
                      </div>
                      <div>
                        <p className="font-semibold text-foreground">{driver.name}</p>
                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Phone className="w-3 h-3" />
                          {driver.phone}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${statusConfig.color}`}>
                        <CircleDot className="w-3 h-3" />
                        {statusConfig.label}
                      </span>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button className="w-8 h-8 rounded-full hover:bg-muted flex items-center justify-center">
                            <MoreVertical className="w-4 h-4" />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => handleEdit(driver)}>
                            <Edit2 className="w-4 h-4 mr-2" />Modifier
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => toggleStatus(driver)}>
                            <CircleDot className="w-4 h-4 mr-2" />
                            {driver.status === 'available' ? 'Mettre hors ligne' : 'Remettre disponible'}
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleDelete(driver.id)} className="text-destructive">
                            <Trash2 className="w-4 h-4 mr-2" />Supprimer
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>
                  {driver.zone && (
                    <div className="flex items-center gap-1 text-xs text-muted-foreground bg-muted/50 rounded-lg px-3 py-1.5 mt-2">
                      <MapPin className="w-3 h-3" />
                      {driver.zone}
                    </div>
                  )}
                  {driver.total_deliveries > 0 && (
                    <p className="text-xs text-muted-foreground mt-1.5">
                      {driver.total_deliveries} livraison{driver.total_deliveries > 1 ? 's' : ''} effectuée{driver.total_deliveries > 1 ? 's' : ''}
                    </p>
                  )}
                </CardContent>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
