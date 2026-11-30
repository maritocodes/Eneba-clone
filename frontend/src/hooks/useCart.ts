import { useCallback, useEffect, useState } from "react";
import {
  addCartItem,
  buildGuestCart,
  getCart,
  hydrateOffers,
  mergeCart,
  removeCartItem,
  updateCartItem,
  type GuestCartItemInput,
} from "../api/cart";
import type { Cart } from "../types/api";

const GUEST_CART_STORAGE_KEY = "guest_cart_items";
const MAX_ITEM_QUANTITY = 10;

const EMPTY_CART: Cart = {
  items: [],
  itemCount: 0,
  totalPriceCents: 0,
};

function readGuestItems(): GuestCartItemInput[] {
  try {
    const raw = localStorage.getItem(GUEST_CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is GuestCartItemInput =>
        item &&
        typeof item.offerId === "string" &&
        typeof item.quantity === "number" &&
        item.quantity >= 1,
    );
  } catch {
    return [];
  }
}

function writeGuestItems(items: GuestCartItemInput[]): void {
  if (items.length === 0) {
    localStorage.removeItem(GUEST_CART_STORAGE_KEY);
    return;
  }
  localStorage.setItem(GUEST_CART_STORAGE_KEY, JSON.stringify(items));
}

export interface UseCartOptions {
  isAuthenticated: boolean;
}

export interface UseCartResult {
  cart: Cart;
  isLoading: boolean;
  error: string | null;
  addItem: (offerId: string, quantity?: number) => Promise<void>;
  updateQuantity: (offerId: string, quantity: number) => Promise<void>;
  removeItem: (offerId: string) => Promise<void>;
  mergeGuestCart: () => Promise<void>;
  refetch: () => void;
}

export function useCart({ isAuthenticated }: UseCartOptions): UseCartResult {
  const [cart, setCart] = useState<Cart>(EMPTY_CART);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState<number>(0);

  const refetch = useCallback(() => {
    setReloadTick((prev) => prev + 1);
  }, []);

  const loadGuestCart = useCallback(async (signal?: AbortSignal) => {
    const guestItems = readGuestItems();
    if (guestItems.length === 0) {
      setCart(EMPTY_CART);
      return;
    }

    const hydrated = await hydrateOffers(
      guestItems.map((i) => i.offerId),
      signal,
    );
    if (signal?.aborted) return;
    setCart(buildGuestCart(guestItems, hydrated));
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let isCurrent = true;

    async function load() {
      setIsLoading(true);
      setError(null);

      try {
        if (isAuthenticated) {
          const guestItems = readGuestItems();
          if (guestItems.length > 0) {
            const merged = await mergeCart(guestItems, controller.signal);
            if (!isCurrent) return;
            writeGuestItems([]);
            setCart(merged);
          } else {
            const serverCart = await getCart(controller.signal);
            if (!isCurrent) return;
            setCart(serverCart);
          }
        } else {
          await loadGuestCart(controller.signal);
        }
      } catch (err) {
        if (!isCurrent || (err as Error).name === "AbortError") return;
        setError((err as Error).message || "Failed to load cart");
      } finally {
        if (isCurrent && !controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void load();

    return () => {
      isCurrent = false;
      controller.abort();
    };
  }, [isAuthenticated, reloadTick, loadGuestCart]);

  const addItem = useCallback(
    async (offerId: string, quantity = 1) => {
      setError(null);
      const safeQty = Math.max(1, Math.min(MAX_ITEM_QUANTITY, Math.floor(quantity)));

      if (!isAuthenticated) {
        const current = readGuestItems();
        const existingIndex = current.findIndex((i) => i.offerId === offerId);
        let next: GuestCartItemInput[];

        if (existingIndex >= 0) {
          next = current.map((item, idx) =>
            idx === existingIndex
              ? {
                  ...item,
                  quantity: Math.min(MAX_ITEM_QUANTITY, item.quantity + safeQty),
                }
              : item,
          );
        } else {
          next = [...current, { offerId, quantity: safeQty }];
        }

        writeGuestItems(next);
        await loadGuestCart();
        return;
      }

      setIsLoading(true);
      try {
        const updated = await addCartItem(offerId, safeQty);
        setCart(updated);
      } catch (err) {
        setError((err as Error).message || "Failed to add item to cart");
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [isAuthenticated, loadGuestCart],
  );

  const updateQuantity = useCallback(
    async (offerId: string, quantity: number) => {
      setError(null);
      const clampedQty = Math.max(0, Math.min(MAX_ITEM_QUANTITY, Math.floor(quantity)));

      if (!isAuthenticated) {
        const current = readGuestItems();
        const next =
          clampedQty === 0
            ? current.filter((i) => i.offerId !== offerId)
            : current.map((i) =>
                i.offerId === offerId ? { ...i, quantity: clampedQty } : i,
              );

        writeGuestItems(next);
        await loadGuestCart();
        return;
      }

      setIsLoading(true);
      try {
        const updated = await updateCartItem(offerId, clampedQty);
        setCart(updated);
      } catch (err) {
        setError((err as Error).message || "Failed to update cart item");
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [isAuthenticated, loadGuestCart],
  );

  const removeItem = useCallback(
    async (offerId: string) => {
      setError(null);

      if (!isAuthenticated) {
        const next = readGuestItems().filter((i) => i.offerId !== offerId);
        writeGuestItems(next);
        await loadGuestCart();
        return;
      }

      setIsLoading(true);
      try {
        const updated = await removeCartItem(offerId);
        setCart(updated);
      } catch (err) {
        setError((err as Error).message || "Failed to remove cart item");
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [isAuthenticated, loadGuestCart],
  );

  const mergeGuestCart = useCallback(async () => {
    const guestItems = readGuestItems();
    if (!isAuthenticated) return;

    setIsLoading(true);
    setError(null);
    try {
      if (guestItems.length > 0) {
        const merged = await mergeCart(guestItems);
        writeGuestItems([]);
        setCart(merged);
      } else {
        const serverCart = await getCart();
        setCart(serverCart);
      }
    } catch (err) {
      setError((err as Error).message || "Failed to merge guest cart");
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated]);

  return {
    cart,
    isLoading,
    error,
    addItem,
    updateQuantity,
    removeItem,
    mergeGuestCart,
    refetch,
  };
}