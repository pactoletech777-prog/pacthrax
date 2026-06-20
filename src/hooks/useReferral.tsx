import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';

export type RewardKind = 'premium_days' | 'visibility_boost';

export function useMyReferrals() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['referrals', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('referrals')
        .select('*')
        .eq('referrer_id', user!.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });
}

export function useMyRewards() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['referral_rewards', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('referral_rewards')
        .select('*')
        .eq('user_id', user!.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });
}

export function useReferralLeaderboard() {
  return useQuery({
    queryKey: ['referral_leaderboard'],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('referral_leaderboard')
        .select('*');
      if (error) throw error;
      return (data ?? []) as Array<{ business_name: string; slug: string | null; referrals_count: number }>;
    },
    staleTime: 60_000,
  });
}

export function useClaimReward() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (kind: RewardKind) => {
      const { data, error } = await supabase.rpc('claim_referral_reward' as any, { _kind: kind });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['profile'] });
      qc.invalidateQueries({ queryKey: ['referral_rewards'] });
    },
  });
}

export async function trackReferralClick(code: string) {
  try {
    await supabase.rpc('track_referral_click' as any, { _code: code });
  } catch {
    /* silent */
  }
}
