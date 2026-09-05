import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { isVisibleNow } from '@/lib/schedule';

export type AdKind = 'image' | 'video';
export type AdOrientation = 'portrait' | 'landscape';
export type AdPlacement = 'home' | 'shop' | 'both';

export interface Ad {
  id: string;
  title: string | null;
  kind: AdKind;
  orientation: AdOrientation;
  placement: AdPlacement;
  media_url: string;
  link_url: string | null;
  is_active: boolean;
  priority: number;
  created_at: string;
  starts_at: string | null;
  ends_at: string | null;
  owner_id?: string | null;
}

/** Publicités appartenant au vendeur connecté (formule Business). */
export function useMyAds(userId: string | undefined) {
  return useQuery({
    queryKey: ['my-ads', userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('ads' as any)
        .select('*')
        .eq('owner_id', userId!)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as Ad[];
    },
    enabled: !!userId,
  });
}

export function useAds(placement: 'home' | 'shop') {
  return useQuery({
    queryKey: ['ads-active', placement],
    queryFn: async () => {
      const nowIso = new Date().toISOString();
      const { data, error } = await supabase
        .from('ads' as any)
        .select('*')
        .eq('is_active', true)
        .in('placement', [placement, 'both'])
        .or(`starts_at.is.null,starts_at.lte.${nowIso}`)
        .or(`ends_at.is.null,ends_at.gte.${nowIso}`)
        .order('priority', { ascending: false })
        .order('created_at', { ascending: false });
      if (error) throw error;
      return ((data ?? []) as unknown as Ad[]).filter((a) => isVisibleNow(a));
    },
    refetchInterval: 60_000,
  });
}

export function useAdminAds() {
  return useQuery({
    queryKey: ['admin-ads'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('ads' as any)
        .select('*')
        .order('priority', { ascending: false })
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as Ad[];
    },
  });
}

export function useCreateAd() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (ad: Omit<Ad, 'id' | 'created_at' | 'is_active' | 'starts_at' | 'ends_at'> & {
      is_active?: boolean;
      starts_at?: string | null;
      ends_at?: string | null;
    }) => {
      const { data, error } = await supabase.from('ads' as any).insert(ad as any).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-ads'] });
      qc.invalidateQueries({ queryKey: ['my-ads'] });
      qc.invalidateQueries({ queryKey: ['ads-active'] });
    },
  });
}

export function useToggleAd() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) => {
      const { error } = await supabase.from('ads' as any).update({ is_active } as any).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-ads'] });
      qc.invalidateQueries({ queryKey: ['my-ads'] });
      qc.invalidateQueries({ queryKey: ['ads-active'] });
    },
  });
}

export function useUpdateAdSchedule() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, starts_at, ends_at }: { id: string; starts_at: string | null; ends_at: string | null }) => {
      const { error } = await supabase.from('ads' as any).update({ starts_at, ends_at } as any).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-ads'] });
      qc.invalidateQueries({ queryKey: ['my-ads'] });
      qc.invalidateQueries({ queryKey: ['ads-active'] });
    },
  });
}

export function useDeleteAd() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('ads' as any).delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-ads'] });
      qc.invalidateQueries({ queryKey: ['my-ads'] });
      qc.invalidateQueries({ queryKey: ['ads-active'] });
    },
  });
}

export async function uploadAdImage(file: File): Promise<string> {
  const ext = file.name.split('.').pop();
  const path = `ads/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from('banners').upload(path, file);
  if (error) throw error;
  const { data } = supabase.storage.from('banners').getPublicUrl(path);
  return data.publicUrl;
}
