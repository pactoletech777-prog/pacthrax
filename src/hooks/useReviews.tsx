import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface Review {
  id: string;
  product_id: string;
  shop_id: string;
  author_name: string;
  rating: number;
  comment: string | null;
  created_at: string;
}

async function hashPhone(phone: string): Promise<string | null> {
  if (!phone) return null;
  try {
    const buf = new TextEncoder().encode(phone.replace(/[^0-9]/g, ''));
    const digest = await crypto.subtle.digest('SHA-256', buf);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('')
      .slice(0, 32);
  } catch {
    return null;
  }
}

export function useProductReviews(productId: string | undefined) {
  return useQuery({
    queryKey: ['reviews', productId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('reviews')
        .select('id, product_id, shop_id, author_name, rating, comment, created_at')
        .eq('product_id', productId!)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as Review[];
    },
    enabled: !!productId,
  });
}

export function useProductRatingSummary(productId: string | undefined) {
  const { data } = useProductReviews(productId);
  if (!data || data.length === 0) return { avg: 0, count: 0 };
  const sum = data.reduce((s, r) => s + r.rating, 0);
  return { avg: sum / data.length, count: data.length };
}

export function useAddReview() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      productId: string;
      shopId: string;
      authorName: string;
      authorPhone?: string;
      rating: number;
      comment?: string;
    }) => {
      const phoneHash = input.authorPhone ? await hashPhone(input.authorPhone) : null;
      const { error } = await supabase.from('reviews').insert({
        product_id: input.productId,
        shop_id: input.shopId,
        author_name: input.authorName,
        author_phone_hash: phoneHash,
        rating: input.rating,
        comment: input.comment ?? null,
      });
      if (error) throw error;
    },
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ['reviews', vars.productId] });
    },
  });
}
