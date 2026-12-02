import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { formatActivationCode } from '@/lib/activation-code';

export interface ActivationCode {
  id: string;
  code: string;
  qr_token: string;
  status: 'unused' | 'used' | 'revoked';
  used_by: string | null;
  used_at: string | null;
  expires_at: string;
  created_by: string | null;
  note: string | null;
  created_at: string;
  plan: 'basic' | 'pro' | 'business';
}

export function formatCode(c: string) {
  return formatActivationCode(c);
}

export function qrPayloadFor(code: string, origin?: string) {
  const base = origin ?? (typeof window !== 'undefined' ? window.location.origin : '');
  return `${base}/paiement?code=${code}`;
}

export function useActivationCodes() {
  return useQuery({
    queryKey: ['activation-codes'],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('activation_codes')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(500);
      if (error) throw error;
      return (data ?? []) as ActivationCode[];
    },
  });
}

export function useGenerateActivationCodes() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (params: { count: number; note?: string; days?: number; plan?: 'basic' | 'pro' | 'business' }) => {
      const { data, error } = await (supabase as any).rpc('generate_activation_codes', {
        _count: params.count,
        _note: params.note ?? null,
        _days: params.days ?? 60,
        _plan: params.plan ?? 'pro',
      });
      if (error) throw error;
      return (data ?? []) as ActivationCode[];
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['activation-codes'] }),
  });
}

export function useRevokeActivationCode() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase as any).rpc('revoke_activation_code', { _id: id });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['activation-codes'] }),
  });
}

export function useRedeemActivationCode() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (code: string) => {
      const { data, error } = await (supabase as any).rpc('redeem_activation_code', { _code: code });
      if (error) throw error;
      if (data?.ok !== true) throw new Error(data?.error ?? 'Vérification impossible');
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['payment-status'] });
      qc.invalidateQueries({ queryKey: ['profile'] });
      qc.invalidateQueries({ queryKey: ['my-plan'] });
    },
  });
}
