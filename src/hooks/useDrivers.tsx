import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';

export type Driver = {
  id: string;
  seller_id: string;
  name: string;
  phone: string;
  zone: string;
  vehicle_type: string;
  status: 'available' | 'busy' | 'offline';
  total_deliveries: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export function useMyDrivers() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['drivers', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('drivers')
        .select('*')
        .eq('seller_id', user!.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as Driver[];
    },
    enabled: !!user,
  });
}

export function useAvailableDrivers() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['drivers', user?.id, 'available'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('drivers')
        .select('*')
        .eq('seller_id', user!.id)
        .eq('is_active', true)
        .eq('status', 'available')
        .order('name');
      if (error) throw error;
      return data as Driver[];
    },
    enabled: !!user,
  });
}

export function useCreateDriver() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (driver: { name: string; phone: string; zone: string; vehicle_type: string; seller_id: string }) => {
      const { error } = await supabase.from('drivers').insert(driver);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['drivers'] }),
  });
}

export function useUpdateDriver() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Driver> & { id: string }) => {
      const { error } = await supabase.from('drivers').update(updates).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['drivers'] }),
  });
}

export function useDeleteDriver() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('drivers').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['drivers'] }),
  });
}

export function useAssignDriver() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ orderId, driverId }: { orderId: string; driverId: string }) => {
      // Update order with driver
      const { error: orderErr } = await supabase
        .from('orders')
        .update({ driver_id: driverId, status: 'confirmed' })
        .eq('id', orderId);
      if (orderErr) throw orderErr;

      // Set driver as busy
      const { error: driverErr } = await supabase
        .from('drivers')
        .update({ status: 'busy' })
        .eq('id', driverId);
      if (driverErr) throw driverErr;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['orders'] });
      qc.invalidateQueries({ queryKey: ['drivers'] });
    },
  });
}
