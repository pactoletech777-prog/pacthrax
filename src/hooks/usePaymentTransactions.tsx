import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import type { PaymentProviderRow, TxStatus } from '@/lib/payments/providers';
import type { PlanId } from '@/lib/plans';

export interface PaymentTx {
  id: string; user_id: string; product: PlanId; amount: number; currency: string;
  provider: string; method: string; country: string; reference: string | null;
  payer_phone: string | null; status: TxStatus; provider_response: unknown;
  admin_note: string | null; created_at: string; validated_at: string | null;
}

const db = supabase as any;

export function usePaymentProviders() {
  return useQuery({
    queryKey: ['payment-providers'],
    queryFn: async () => {
      const { data, error } = await db.from('payment_providers').select('*').order('sort_order');
      if (error) throw error;
      return (data ?? []) as PaymentProviderRow[];
    },
    staleTime: 60_000,
  });
}

export function useMyTransactions() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['my-transactions', user?.id],
    queryFn: async () => {
      const { data, error } = await db.from('payment_transactions').select('*')
        .eq('user_id', user!.id).order('created_at', { ascending: false }).limit(10);
      if (error) throw error;
      return (data ?? []) as PaymentTx[];
    },
    enabled: !!user,
    refetchInterval: 30_000,
  });
}

export function useCreateTransaction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (p: { provider: string; method: string; country: string; plan: PlanId; reference?: string; phone?: string }) => {
      const { data, error } = await db.rpc('create_payment_transaction', {
        _provider: p.provider, _method: p.method, _country: p.country, _plan: p.plan,
        _reference: p.reference ?? null, _phone: p.phone ?? null,
      });
      if (error) throw error;
      if (p.provider === 'saspay') {
        // Alerts stay separate from payment validation; preparation never opens access.
        supabase.functions.invoke('notify-admin-payment', { body: { transactionId: data } }).catch(() => {});
        const { error: alertError } = await supabase.functions.invoke('notify-admin-payment-whatsapp', {
          body: { transactionId: data },
        });
        if (alertError) console.error('WhatsApp alert preparation failed:', alertError.message);
      }
      return data as string;
    },
    onSuccess: () => {
      ['my-transactions', 'payment-status', 'my-plan', 'admin-transactions'].forEach((k) => qc.invalidateQueries({ queryKey: [k] }));
    },
  });
}

export function useAdminTransactions(status?: TxStatus | 'ALL') {
  return useQuery({
    queryKey: ['admin-transactions', status],
    queryFn: async () => {
      let q = db.from('payment_transactions').select('*').order('created_at', { ascending: false }).limit(200);
      if (status && status !== 'ALL') q = q.eq('status', status);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as PaymentTx[];
    },
  });
}

export function useSetTransactionStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (p: { id: string; status: TxStatus; note?: string }) => {
      const { error } = await db.rpc('set_payment_transaction_status', { _id: p.id, _status: p.status, _note: p.note ?? null });
      if (error) throw error;
    },
    onSuccess: () => {
      ['admin-transactions', 'admin-payments', 'admin-profiles', 'my-plan'].forEach((k) => qc.invalidateQueries({ queryKey: [k] }));
    },
  });
}

export function useToggleProvider() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (p: { id: string; is_enabled: boolean }) => {
      const { error } = await db.from('payment_providers').update({ is_enabled: p.is_enabled, updated_at: new Date().toISOString() }).eq('id', p.id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['payment-providers'] }),
  });
}
