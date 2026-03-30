import { useQuery, useMutation } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';

export function useMyOrders() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['orders', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('orders')
        .select('*, products(name, price, image_url)')
        .eq('seller_id', user!.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });
}

export function useTrackOrder() {
  return useMutation({
    mutationFn: async ({ seller_id, product_id }: { seller_id: string; product_id: string }) => {
      const { error } = await supabase.from('orders').insert({ seller_id, product_id });
      if (error) throw error;
    },
  });
}
