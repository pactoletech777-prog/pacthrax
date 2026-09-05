import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { useIsAdmin } from './useAdmin';
import {
  FeatureKey, PlanId, PLANS, planDef, planHas, productLimitOf, daysLeft,
} from '@/lib/plans';

interface PlanRow {
  plan: PlanId | null;
  plan_expires_at: string | null;
  payment_plan: PlanId | null;
  payment_status: string;
}

export function useMyPlan() {
  const { user } = useAuth();
  const { data: isAdmin } = useIsAdmin();

  const query = useQuery({
    queryKey: ['my-plan', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('plan,plan_expires_at,payment_plan,payment_status')
        .eq('user_id', user!.id)
        .maybeSingle();
      if (error) throw error;
      return (data ?? null) as PlanRow | null;
    },
    enabled: !!user,
    staleTime: 30_000,
    refetchInterval: 60_000,
  });

  const row = query.data;
  const paid = row?.payment_status === 'paid' || row?.payment_status === 'offered';
  const remaining = daysLeft(row?.plan_expires_at);
  const expired = paid && remaining !== null && remaining < 0;
  const activePlan: PlanId | null = isAdmin
    ? 'business'
    : paid && !expired
      ? ((row?.plan as PlanId) ?? 'pro')
      : null;

  return {
    ...query,
    plan: activePlan,
    planDef: planDef(activePlan),
    isAdmin: !!isAdmin,
    active: !!activePlan,
    expired: !!expired,
    expiresAt: row?.plan_expires_at ?? null,
    daysLeft: remaining,
    pendingPlan: (row?.payment_plan as PlanId) ?? null,
    paymentStatus: row?.payment_status ?? 'pending',
    productLimit: isAdmin ? null : productLimitOf(activePlan),
    can: (feature: FeatureKey) => (isAdmin ? true : planHas(activePlan, feature)),
  };
}

export function useCan(feature: FeatureKey) {
  const { can, isLoading } = useMyPlan();
  return { allowed: can(feature), isLoading };
}

export { PLANS };
