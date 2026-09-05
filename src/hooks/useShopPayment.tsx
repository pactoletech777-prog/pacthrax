import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { PLANS, PlanId } from '@/lib/plans';

export type PaymentStatus = 'pending' | 'submitted' | 'paid' | 'rejected' | 'offered';

export interface MomoAccounts {
  mtn?: string;
  moov?: string;
  celtiis?: string;
  instructions?: string;
}

export interface ActivationFee {
  amount: number;
  currency: string;
  enabled: boolean;
}

export interface PlanPricing {
  amount: number;
  days: number;
  label: string;
}

export type ShopPlansSetting = Record<PlanId, PlanPricing> & { currency: string };

const DEFAULT_PLANS: ShopPlansSetting = {
  basic: { amount: PLANS.basic.amount, days: PLANS.basic.days, label: PLANS.basic.label },
  pro: { amount: PLANS.pro.amount, days: PLANS.pro.days, label: PLANS.pro.label },
  business: { amount: PLANS.business.amount, days: PLANS.business.days, label: PLANS.business.label },
  currency: 'FCFA',
};

export function usePaymentSettings() {
  return useQuery({
    queryKey: ['app-settings', 'payment'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('app_settings')
        .select('key,value')
        .in('key', ['shop_activation_fee', 'momo_accounts', 'shop_plans']);
      if (error) throw error;
      const map = Object.fromEntries((data ?? []).map((r: any) => [r.key, r.value]));
      return {
        fee: (map.shop_activation_fee ?? { amount: 2000, currency: 'FCFA', enabled: true }) as ActivationFee,
        accounts: (map.momo_accounts ?? {}) as MomoAccounts,
        plans: { ...DEFAULT_PLANS, ...(map.shop_plans ?? {}) } as ShopPlansSetting,
      };
    },
    staleTime: 60_000,
  });
}


export function useMyPaymentStatus() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['payment-status', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('payment_status,payment_reference,payment_phone,payment_operator,payment_amount,payment_submitted_at,payment_validated_at,payment_admin_note,plan,plan_expires_at,payment_plan')
        .eq('user_id', user!.id)
        .maybeSingle();
      if (error) throw error;
      return data as {
        payment_status: PaymentStatus;
        payment_reference: string | null;
        payment_phone: string | null;
        payment_operator: string | null;
        payment_amount: number | null;
        payment_submitted_at: string | null;
        payment_validated_at: string | null;
        payment_admin_note: string | null;
        plan: PlanId | null;
        plan_expires_at: string | null;
        payment_plan: PlanId | null;
      } | null;
    },
    enabled: !!user,
    refetchInterval: 30_000,
  });
}

export function useSubmitShopPayment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (params: { reference: string; phone: string; operator: string; amount: number; plan: PlanId }) => {
      const { error } = await (supabase as any).rpc('submit_shop_payment', {
        _reference: params.reference,
        _phone: params.phone,
        _operator: params.operator,
        _amount: params.amount,
        _plan: params.plan,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['payment-status'] });
      qc.invalidateQueries({ queryKey: ['my-plan'] });
      qc.invalidateQueries({ queryKey: ['profile'] });
    },
  });
}

// --- Admin ---

export function useAdminPendingPayments() {
  return useQuery({
    queryKey: ['admin-payments'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('user_id,business_name,phone,payment_status,payment_reference,payment_phone,payment_operator,payment_amount,payment_submitted_at,payment_admin_note,plan,plan_expires_at,payment_plan')
        .in('payment_status', ['submitted', 'pending', 'rejected'])
        .order('payment_submitted_at', { ascending: false, nullsFirst: false });
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useValidatePayment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (params: { userId: string; decision: 'paid' | 'rejected' | 'offered' | 'pending'; note?: string; plan?: PlanId | null }) => {
      const { error } = await (supabase as any).rpc('validate_shop_payment', {
        _target_user: params.userId,
        _decision: params.decision,
        _note: params.note ?? null,
        _plan: params.plan ?? null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-payments'] });
      qc.invalidateQueries({ queryKey: ['admin-profiles'] });
      qc.invalidateQueries({ queryKey: ['my-plan'] });
    },
  });
}

export function useUpdatePaymentSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (params: { fee?: ActivationFee; accounts?: MomoAccounts; plans?: ShopPlansSetting }) => {
      const rows: { key: string; value: any }[] = [];
      if (params.plans) rows.push({ key: 'shop_plans', value: params.plans });
      if (params.fee) rows.push({ key: 'shop_activation_fee', value: params.fee });
      if (params.accounts) rows.push({ key: 'momo_accounts', value: params.accounts });
      if (rows.length === 0) return;
      const { error } = await supabase.from('app_settings').upsert(rows.map(r => ({ ...r, updated_at: new Date().toISOString() })));
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['app-settings'] }),
  });
}
