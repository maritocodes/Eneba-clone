import { useCallback, useEffect, useState } from "react";
import { getOrders } from "../api/orders";
import type { OrderDetail } from "../types/api";

interface UseOrdersResult {
  orders: OrderDetail[];
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useOrders(enabled = true): UseOrdersResult {
  const [orders, setOrders] = useState<OrderDetail[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(enabled);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState<number>(0);

  const refetch = useCallback(() => {
    setReloadTick((prev) => prev + 1);
  }, []);

  useEffect(() => {
    if (!enabled) {
      setOrders([]);
      setIsLoading(false);
      return;
    }

    const controller = new AbortController();
    let isCurrent = true;

    async function load() {
      setIsLoading(true);
      setError(null);

      try {
        const list = await getOrders(controller.signal);
        if (!isCurrent) return;
        setOrders(list);
      } catch (err) {
        if (!isCurrent || (err as Error).name === "AbortError") return;
        setError((err as Error).message || "Failed to load orders");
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
  }, [enabled, reloadTick]);

  return { orders, isLoading, error, refetch };
}