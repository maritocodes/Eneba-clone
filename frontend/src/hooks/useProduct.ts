import { useCallback, useEffect, useState } from "react";
import { getProductBySlug, type ProductDetailData } from "../api/products";
import type { Offer } from "../types/api";

interface UseProductResult {
  product: ProductDetailData | null;
  offers: Offer[];
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useProduct(slug: string | undefined): UseProductResult {
  const [product, setProduct] = useState<ProductDetailData | null>(null);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(Boolean(slug));
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState<number>(0);

  const refetch = useCallback(() => {
    setReloadTick((prev) => prev + 1);
  }, []);

  useEffect(() => {
    const trimmedSlug = slug?.trim();
    if (!trimmedSlug) {
      setProduct(null);
      setOffers([]);
      setIsLoading(false);
      setError("Product not found");
      return;
    }

    const controller = new AbortController();
    let isCurrent = true;

    async function load() {
      setIsLoading(true);
      setError(null);

      try {
        const data = await getProductBySlug(trimmedSlug!, controller.signal);
        if (!isCurrent) return;
        setProduct(data.product ?? null);
        setOffers(data.offers ?? []);
      } catch (err) {
        if (!isCurrent || (err as Error).name === "AbortError") return;
        setProduct(null);
        setOffers([]);
        setError((err as Error).message || "Failed to load product");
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
  }, [slug, reloadTick]);

  return { product, offers, isLoading, error, refetch };
}