import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import type { Tables, TablesUpdate } from '@/integrations/supabase/types';

export function useProfile() {
  const { user } = useAuth();
  
  return useQuery({
    queryKey: ['profile', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', user!.id)
        .single();
      if (error) throw error;
      return data as Tables<'profiles'>;
    },
    enabled: !!user,
  });
}

export function useUpdateProfile() {
  const { user } = useAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (updates: TablesUpdate<'profiles'>) => {
      const { data, error } = await supabase
        .from('profiles')
        .update(updates)
        .eq('user_id', user!.id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['profile'] }),
  });
}

export function useProfileBySlug(slug: string | undefined) {
  return useQuery({
    queryKey: ['profile', 'slug', slug],
    queryFn: async () => {
      // Vue publique : ne contient que les infos boutique (aucun champ de paiement)
      const { data, error } = await (supabase as any)
        .from('public_shops')
        .select('*')
        .eq('slug', slug!)
        .single();
      if (error) throw error;
      return data as Tables<'profiles'>;
    },
    enabled: !!slug,
  });
}

