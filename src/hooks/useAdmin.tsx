import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { logError } from '@/lib/error-log';

export function useIsAdmin() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['is-admin', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', user!.id)
        .eq('role', 'admin')
        .maybeSingle();
      if (error) {
        // Régression connue : un refus d'accès ici faisait disparaître l'option admin
        logError('admin', error, { severity: 'critical', details: { step: 'role-check' } });
        throw error;
      }
      return !!data;
    },
    enabled: !!user,
  });
}

export function useAllProfiles() {
  return useQuery({
    queryKey: ['admin-profiles'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) {
        logError('admin', error, { details: { step: 'load-profiles' } });
        throw error;
      }
      return data;
    },
  });
}

export function useAllOrders() {
  return useQuery({
    queryKey: ['admin-orders'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('orders')
        .select('*, products(name, price)')
        .order('created_at', { ascending: false });
      if (error) {
        logError('admin', error, { details: { step: 'load-orders' } });
        throw error;
      }
      return data;
    },
  });
}
