import { useCallback, useEffect, useState } from "react";
import { getHomepage } from "../api/homepage";
import type { HomepageBlock } from "../types/api";

interface UseHomepageResult {
  blocks: HomepageBlock[];
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useHomepage(): UseHomepageResult {
  const [blocks, setBlocks] = useState<HomepageBlock[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState<number>(0);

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
        const data = await getHomepage(controller.signal);
        if (!isCurrent) return;
        setBlocks(data.blocks ?? []);
      } catch (err) {
        if (!isCurrent || (err as Error).name === "AbortError") return;
        setError((err as Error).message || "Failed to load homepage");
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
  }, [reloadTick]);

  return { blocks, isLoading, error, refetch };
}