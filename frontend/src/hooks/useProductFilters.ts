import { useCallback, useEffect, useState } from "react";
import { getProductFilters } from "../api/products";
import type { FilterFacet } from "../types/api";

type PriceRange = {
  minCents: number;
  maxCents: number;
};

interface UseProductFiltersResult {
  categories: FilterFacet[];
  platforms: FilterFacet[];
  regions: FilterFacet[];
  genres: FilterFacet[];
  priceRange: PriceRange;
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

const DEFAULT_PRICE_RANGE: PriceRange = { minCents: 0, maxCents: 0 };

export function useProductFilters(searchQuery: string): UseProductFiltersResult {
  const [categories, setCategories] = useState<FilterFacet[]>([]);
  const [platforms, setPlatforms] = useState<FilterFacet[]>([]);
  const [regions, setRegions] = useState<FilterFacet[]>([]);
  const [genres, setGenres] = useState<FilterFacet[]>([]);
  const [priceRange, setPriceRange] = useState<PriceRange>(DEFAULT_PRICE_RANGE);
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
        const data = await getProductFilters(searchQuery, controller.signal);
        if (!isCurrent) return;
        setCategories(data.categories ?? []);
        setPlatforms(data.platforms ?? []);
        setRegions(data.regions ?? []);
        setGenres(data.genres ?? []);
        setPriceRange(data.priceRange ?? DEFAULT_PRICE_RANGE);
      } catch (err) {
        if (!isCurrent || (err as Error).name === "AbortError") return;
        setError((err as Error).message || "Failed to load filters");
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
  }, [searchQuery, reloadTick]);

  return {
    categories,
    platforms,
    regions,
    genres,
    priceRange,
    isLoading,
    error,
    refetch,
  };
}