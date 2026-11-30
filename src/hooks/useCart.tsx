import { useMemo } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { brandedStorage } from '@/lib/branded-storage';

export interface CartItem {
  productId: string;
  sellerId: string;
  sellerName: string;
  sellerSlug?: string | null;
  name: string;
  price: number;
  image?: string | null;
  qty: number;
}

interface CartState {
  items: CartItem[];
  add: (item: Omit<CartItem, 'qty'>, qty?: number) => void;
  remove: (productId: string) => void;
  setQty: (productId: string, qty: number) => void;
  clear: () => void;
  clearSeller: (sellerId: string) => void;
}

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      add: (item, qty = 1) =>
        set((s) => {
          const existing = s.items.find((i) => i.productId === item.productId);
          if (existing) {
            return {
              items: s.items.map((i) =>
                i.productId === item.productId ? { ...i, qty: i.qty + qty } : i,
              ),
            };
          }
          return { items: [...s.items, { ...item, qty }] };
        }),
      remove: (productId) =>
        set((s) => ({ items: s.items.filter((i) => i.productId !== productId) })),
      setQty: (productId, qty) =>
        set((s) => ({
          items: qty <= 0
            ? s.items.filter((i) => i.productId !== productId)
            : s.items.map((i) => (i.productId === productId ? { ...i, qty } : i)),
        })),
      clear: () => set({ items: [] }),
      clearSeller: (sellerId) =>
        set((s) => ({ items: s.items.filter((i) => i.sellerId !== sellerId) })),
    }),
    { name: 'pacthrax-cart-v1', storage: createJSONStorage(() => brandedStorage) },
  ),
);

export function useCartCount() {
  return useCart((s) => s.items.reduce((n, i) => n + i.qty, 0));
}

export function useCartBySeller() {
  const items = useCart((s) => s.items);
  return useMemo(() => {
    const groups = new Map<string, { sellerId: string; sellerName: string; sellerSlug?: string | null; items: CartItem[]; total: number }>();
    for (const it of items) {
      const g = groups.get(it.sellerId) ?? {
        sellerId: it.sellerId,
        sellerName: it.sellerName,
        sellerSlug: it.sellerSlug,
        items: [],
        total: 0,
      };
      g.items.push(it);
      g.total += it.price * it.qty;
      groups.set(it.sellerId, g);
    }
    return Array.from(groups.values());
  }, [items]);
}
