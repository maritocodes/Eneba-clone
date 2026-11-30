import { useCallback, useEffect, useState } from "react";
import { getProducts } from "../api/products";
import type { ProductCardData } from "../types/api";

interface UseProductsResult {
  products: ProductCardData[];
  totalItems: number;
  totalPages: number;
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useProducts(queryString: string): UseProductsResult {
  const [products, setProducts] = useState<ProductCardData[]>([]);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const refetch = useCallback(() => {
    setReloadTick((prev) => prev + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let isCurrent = true;

    async function load() {
      setIsLoading(true);
      setError(null);

      try {
        const data = await getProducts(queryString, controller.signal);
        if (!isCurrent) return;
        setProducts(data.items ?? []);
        setTotalItems(data.pagination?.totalItems ?? 0);
        setTotalPages(data.pagination?.totalPages ?? 0);
      } catch (err) {
        if (!isCurrent || (err as Error).name === "AbortError") return;
        setError((err as Error).message || "Failed to load products");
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
  }, [queryString, reloadTick]);

  return { products, totalItems, totalPages, isLoading, error, refetch };
}