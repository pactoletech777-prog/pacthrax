import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';

export type DeliveryZone = {
  id: string;
  seller_id: string;
  zone_name: string;
  base_fee: number;
  per_km_fee: number;
  max_distance_km: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export function useMyDeliveryZones() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['delivery_zones', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('delivery_zones')
        .select('*')
        .eq('seller_id', user!.id)
        .order('zone_name');
      if (error) throw error;
      return data as DeliveryZone[];
    },
    enabled: !!user,
  });
}

export function useSellerDeliveryZones(sellerId?: string) {
  return useQuery({
    queryKey: ['delivery_zones', sellerId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('delivery_zones')
        .select('*')
        .eq('seller_id', sellerId!)
        .eq('is_active', true)
        .order('zone_name');
      if (error) throw error;
      return data as DeliveryZone[];
    },
    enabled: !!sellerId,
  });
}

export function useCreateDeliveryZone() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (zone: { seller_id: string; zone_name: string; base_fee: number; per_km_fee: number; max_distance_km: number }) => {
      const { error } = await supabase.from('delivery_zones').insert(zone);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['delivery_zones'] }),
  });
}

export function useUpdateDeliveryZone() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<DeliveryZone> & { id: string }) => {
      const { error } = await supabase.from('delivery_zones').update(updates).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['delivery_zones'] }),
  });
}

export function useDeleteDeliveryZone() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('delivery_zones').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['delivery_zones'] }),
  });
}

/** Calculate delivery fee for a zone and distance */
export function calculateDeliveryFee(zone: DeliveryZone, distanceKm: number): number {
  const clamped = Math.min(distanceKm, zone.max_distance_km);
  return zone.base_fee + Math.round(clamped * zone.per_km_fee);
}
