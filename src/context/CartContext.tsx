/**
 * Cart & Wishlist Context
 *
 * Keeps the signed-in user's cart and wishlist synced with the backend API,
 * calculates live subtotal/delivery previews, and prompts guests to sign in
 * before modifying their basket.
 */

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { CartItem, ProductRecord } from '../types/index.ts';
import { apiFetch } from '../lib/api.ts';
import { calculateOrderTotals, getEffectiveUnitPrice, type OrderCalculationResult } from '../lib/pricing.ts';
import { useAuth } from './AuthContext.tsx';
import { useToast } from './ToastContext.tsx';

interface CartContextValue {
  items: CartItem[];
  wishlistIds: string[];
  totals: OrderCalculationResult;
  isInCart: (productId: string) => boolean;
  addToCart: (product: ProductRecord, quantity?: number) => boolean;
  updateQuantity: (productId: string, quantity: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  toggleWishlist: (productId: string) => Promise<void>;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { user, openAuthPrompt } = useAuth();
  const { showToast } = useToast();
  const [items, setItems] = useState<CartItem[]>([]);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const itemsRef = React.useRef<CartItem[]>([]);
  itemsRef.current = items;

  useEffect(() => {
    if (!user) {
      itemsRef.current = [];
      setItems([]);
      setWishlistIds([]);
      return;
    }
    let active = true;
    (async () => {
      try {
        const [cartRes, wishRes] = await Promise.all([
          apiFetch<{ items: CartItem[] }>('/api/cart'),
          apiFetch<{ productIds: string[] }>('/api/wishlist'),
        ]);
        if (!active) return;
        setItems((prev) => {
          if (prev.length === 0) {
            itemsRef.current = cartRes.items;
            return cartRes.items;
          }
          const merged = [...cartRes.items];
          for (const localItem of prev) {
            const exists = merged.some((m) => m.productId === localItem.productId);
            if (!exists) {
              merged.push(localItem);
            }
          }
          itemsRef.current = merged;
          void apiFetch('/api/cart', {
            method: 'PUT',
            body: JSON.stringify({ items: merged }),
          }).catch(() => {});
          return merged;
        });
        setWishlistIds(wishRes.productIds);
      } catch {
        // Ignore transient sync error
      }
    })();
    return () => {
      active = false;
    };
  }, [user]);

  const syncServerCart = useCallback(
    (nextItems: CartItem[]) => {
      if (user) {
        void apiFetch('/api/cart', {
          method: 'PUT',
          body: JSON.stringify({ items: nextItems }),
        }).catch(() => {});
      }
    },
    [user]
  );

  const isInCart = useCallback(
    (productId: string) => items.some((i) => i.productId === productId),
    [items]
  );

  const addToCart = useCallback(
    (product: ProductRecord, quantity = 1): boolean => {
      if (!user) {
        openAuthPrompt({
          kind: 'cart',
          title: 'Sign in to add to cart',
          description:
            'Please log in or create a GreenBasket account to add groceries to your basket and check out.',
        });
        return false;
      }
      if (product.stock <= 0) {
        showToast(`${product.name} is currently out of stock.`, 'error');
        return false;
      }
      if (itemsRef.current.some((i) => i.productId === product._id)) {
        showToast(`${product.name} is already in your cart.`, 'info');
        return false;
      }
      const clampedQty = Math.min(product.stock, Math.max(1, quantity));
      const newItem: CartItem = {
        productId: product._id,
        name: product.name,
        imageUrl: product.imageUrl,
        storeId: product.storeId,
        storeName: product.storeName,
        unit: product.unit,
        unitPrice: getEffectiveUnitPrice(product),
        regularPrice: product.regularPrice,
        quantity: clampedQty,
        stock: product.stock,
      };
      const next = [...itemsRef.current, newItem];
      itemsRef.current = next;
      setItems(next);
      syncServerCart(next);
      showToast(`Added ${product.name} to cart.`, 'success');
      return true;
    },
    [openAuthPrompt, showToast, syncServerCart, user]
  );

  const updateQuantity = useCallback(
    (productId: string, quantity: number) => {
      setItems((prev) => {
        const next =
          quantity <= 0
            ? prev.filter((i) => i.productId !== productId)
            : prev.map((i) =>
                i.productId === productId
                  ? { ...i, quantity: Math.min(i.stock, Math.max(1, quantity)) }
                  : i
              );
        itemsRef.current = next;
        syncServerCart(next);
        return next;
      });
    },
    [syncServerCart]
  );

  const removeFromCart = useCallback(
    (productId: string) => {
      setItems((prev) => {
        const next = prev.filter((i) => i.productId !== productId);
        itemsRef.current = next;
        syncServerCart(next);
        return next;
      });
      showToast('Removed item from cart.', 'info');
    },
    [showToast, syncServerCart]
  );

  const clearCart = useCallback(() => {
    itemsRef.current = [];
    setItems([]);
    syncServerCart([]);
  }, [syncServerCart]);

  const toggleWishlist = useCallback(
    async (productId: string) => {
      if (!user) {
        openAuthPrompt({
          kind: 'wishlist',
          title: 'Sign in to save favorites',
          description:
            'Please log in or create a free GreenBasket account to save items to your wishlist.',
        });
        return;
      }
      try {
        const res = await apiFetch<{ saved: boolean; productIds: string[] }>('/api/wishlist/toggle', {
          method: 'POST',
          body: JSON.stringify({ productId }),
        });
        setWishlistIds(res.productIds);
        showToast(res.saved ? 'Saved to your wishlist.' : 'Removed from wishlist.', 'info');
      } catch (err) {
        showToast((err as Error).message || 'Could not update wishlist.', 'error');
      }
    },
    [openAuthPrompt, showToast, user]
  );

  const totals = useMemo(() => calculateOrderTotals({ items }), [items]);

  return (
    <CartContext.Provider
      value={{
        items,
        wishlistIds,
        totals,
        isInCart,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        toggleWishlist,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
