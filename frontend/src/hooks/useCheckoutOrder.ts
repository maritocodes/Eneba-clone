import { useCallback, useEffect, useState } from "react";
import { createOrder, getOrderById } from "../api/orders";
import type { OrderDetail } from "../types/api";

const LAST_ORDER_STORAGE_KEY = "last_completed_order";

function readStoredOrder(): OrderDetail | null {
  try {
    const raw = sessionStorage.getItem(LAST_ORDER_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as OrderDetail;
  } catch {
    return null;
  }
}

function writeStoredOrder(order: OrderDetail | null): void {
  if (!order) {
    sessionStorage.removeItem(LAST_ORDER_STORAGE_KEY);
    return;
  }
  sessionStorage.setItem(LAST_ORDER_STORAGE_KEY, JSON.stringify(order));
}

export function useCheckoutOrder(orderId?: string) {
  const [order, setOrder] = useState<OrderDetail | null>(() =>
    orderId ? null : readStoredOrder(),
  );
  const [isPaying, setIsPaying] = useState(false);
  const [isLoading, setIsLoading] = useState(Boolean(orderId));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!orderId) return;

    const controller = new AbortController();
    let isCurrent = true;

    async function loadOrder() {
      setIsLoading(true);
      setError(null);
      try {
        const fetched = await getOrderById(orderId!, controller.signal);
        if (!isCurrent) return;
        setOrder(fetched);
        writeStoredOrder(fetched);
      } catch (err) {
        if (!isCurrent || (err as Error).name === "AbortError") return;
        setError((err as Error).message || "Failed to load order keys");
      } finally {
        if (isCurrent && !controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void loadOrder();
    return () => {
      isCurrent = false;
      controller.abort();
    };
  }, [orderId]);

  const payNow = useCallback(async (): Promise<OrderDetail> => {
    setIsPaying(true);
    setError(null);
    try {
      const created = await createOrder("simulated");
      setOrder(created);
      writeStoredOrder(created);
      return created;
    } catch (err) {
      const message = (err as Error).message || "Payment failed";
      setError(message);
      throw err;
    } finally {
      setIsPaying(false);
    }
  }, []);

  return {
    order,
    setOrder,
    isPaying,
    isLoading,
    error,
    payNow,
  };
}