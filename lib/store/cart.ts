'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type CartItem = {
  product_id: string;
  name: string;
  price: number;
  qty: number;
  image_url: string | null;
  stock: number;
};

type CartState = {
  itemsByStore: Record<string, CartItem[]>;
  addItem: (slug: string, item: Omit<CartItem, 'qty'>, qty?: number) => void;
  removeItem: (slug: string, productId: string) => void;
  updateQty: (slug: string, productId: string, qty: number) => void;
  clearStore: (slug: string) => void;
};

const EMPTY_CART: CartItem[] = [];

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      itemsByStore: {},
      addItem: (slug, item, qty = 1) =>
        set((state) => {
          const items = state.itemsByStore[slug] ? [...state.itemsByStore[slug]] : [];
          const idx = items.findIndex((i) => i.product_id === item.product_id);
          if (idx >= 0) {
            const nextQty = Math.min(items[idx].qty + qty, item.stock);
            items[idx] = { ...items[idx], ...item, qty: nextQty };
          } else {
            items.push({ ...item, qty: Math.min(qty, item.stock) });
          }
          return { itemsByStore: { ...state.itemsByStore, [slug]: items } };
        }),
      removeItem: (slug, productId) =>
        set((state) => {
          const items = (state.itemsByStore[slug] || []).filter((i) => i.product_id !== productId);
          return { itemsByStore: { ...state.itemsByStore, [slug]: items } };
        }),
      updateQty: (slug, productId, qty) =>
        set((state) => {
          const items = (state.itemsByStore[slug] || [])
            .map((i) => {
              if (i.product_id !== productId) return i;
              const clamped = Math.max(0, Math.min(qty, i.stock));
              return { ...i, qty: clamped };
            })
            .filter((i) => i.qty > 0);
          return { itemsByStore: { ...state.itemsByStore, [slug]: items } };
        }),
      clearStore: (slug) =>
        set((state) => ({ itemsByStore: { ...state.itemsByStore, [slug]: [] } })),
    }),
    { name: 'toko-gratis-cart' }
  )
);

export function getCartItems(state: CartState, slug: string): CartItem[] {
  return state.itemsByStore[slug] ?? EMPTY_CART;
}

export function getCartTotal(items: CartItem[]): number {
  return items.reduce((sum, i) => sum + i.price * i.qty, 0);
}

export function getCartCount(items: CartItem[]): number {
  return items.reduce((sum, i) => sum + i.qty, 0);
}
