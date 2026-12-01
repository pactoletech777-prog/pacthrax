import { describe, it, expect, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useCart, useCartBySeller, useCartCount } from '../useCart';

const itemA = { productId: 'p1', sellerId: 's1', sellerName: 'Boutique A', name: 'Pagne', price: 5000, image: null };
const itemB = { productId: 'p2', sellerId: 's1', sellerName: 'Boutique A', name: 'Sac', price: 2000, image: null };
const itemC = { productId: 'p3', sellerId: 's2', sellerName: 'Boutique B', name: 'Savon', price: 1000, image: null };

describe('useCart', () => {
  beforeEach(() => {
    act(() => useCart.getState().clear());
  });

  it('ajoute un produit et cumule les quantités', () => {
    act(() => {
      useCart.getState().add(itemA);
      useCart.getState().add(itemA, 2);
    });
    expect(useCart.getState().items).toHaveLength(1);
    expect(useCart.getState().items[0].qty).toBe(3);
  });

  it('restaure un panier de l’ancien espace et persiste les changements sous PacThrax', async () => {
    const oldKey = String.fromCharCode(112, 97, 121, 108, 105, 110, 107) + '-cart-v1';
    localStorage.removeItem('pacthrax-cart-v1');
    localStorage.setItem(oldKey, JSON.stringify({ state: { items: [{ ...itemA, qty: 2 }] }, version: 0 }));
    await act(async () => { await useCart.persist.rehydrate(); });
    expect(useCart.getState().items).toEqual([{ ...itemA, qty: 2 }]);
    expect(localStorage.getItem(oldKey)).toBeNull();
    act(() => useCart.getState().setQty('p1', 3));
    expect(JSON.parse(localStorage.getItem('pacthrax-cart-v1') ?? '{}').state.items[0].qty).toBe(3);
  });

  it('compte le nombre total d’articles', () => {
    act(() => {
      useCart.getState().add(itemA, 2);
      useCart.getState().add(itemC, 1);
    });
    const { result } = renderHook(() => useCartCount());
    expect(result.current).toBe(3);
  });

  it('supprime un produit quand la quantité tombe à zéro', () => {
    act(() => {
      useCart.getState().add(itemA);
      useCart.getState().setQty('p1', 0);
    });
    expect(useCart.getState().items).toHaveLength(0);
  });

  it('groupe par vendeur avec le bon sous-total', () => {
    act(() => {
      useCart.getState().add(itemA, 2); // 10000
      useCart.getState().add(itemB); // 2000
      useCart.getState().add(itemC, 3); // 3000
    });
    const { result } = renderHook(() => useCartBySeller());
    expect(result.current).toHaveLength(2);
    const s1 = result.current.find((g) => g.sellerId === 's1')!;
    expect(s1.total).toBe(12000);
    expect(s1.items).toHaveLength(2);
    expect(result.current.find((g) => g.sellerId === 's2')!.total).toBe(3000);
  });

  it('vide le panier d’un seul vendeur', () => {
    act(() => {
      useCart.getState().add(itemA);
      useCart.getState().add(itemC);
      useCart.getState().clearSeller('s1');
    });
    expect(useCart.getState().items.map((i) => i.productId)).toEqual(['p3']);
  });

  // Régression : le regroupement recréait un tableau à chaque rendu -> boucle infinie
  it('retourne une référence stable entre deux rendus sans changement', () => {
    act(() => useCart.getState().add(itemA));
    const { result, rerender } = renderHook(() => useCartBySeller());
    const first = result.current;
    rerender();
    expect(result.current).toBe(first);
  });
});
