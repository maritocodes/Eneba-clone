import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import StoreSort from "../atoms/StoreSort";
import type { ProductCardData } from "../../types/api";
import ProductCard from "../molecules/ProductCard";

const API_BASE_URL =
  import.meta.env.VITE_API_URL?.replace(/\/+$/, "") ||
  "http://localhost:8080/api/v1";

const PAGE_SIZE = 12;

interface ProductsListResponse {
  items: ProductCardData[];
  pagination: {
    page: number;
    limit: number;
    totalItems: number;
    totalPages: number;
  };
}

interface StoreResultsProps {
  onAddToCart?: (product: ProductCardData) => void;
}

const formatResultsCount = (count: number): string =>
  count > 1000 ? "1000+" : String(count);

const StoreResults = ({ onAddToCart }: StoreResultsProps) => {
  const [searchParams, setSearchParams] = useSearchParams();

  const rawPage = Number(searchParams.get("page") || "1");
  const currentPage =
    Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;

  const [products, setProducts] = useState<ProductCardData[]>([]);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    const loadProducts = async () => {
      setIsLoading(true);
      setError(null);

      try {
        const params = new URLSearchParams(searchParams);
        params.set("page", String(currentPage));
        params.set("limit", String(PAGE_SIZE));

        const res = await fetch(
          `${API_BASE_URL}/products?${params.toString()}`,
          { signal: controller.signal },
        );
        if (!res.ok) {
          throw new Error(`Failed to load products (${res.status})`);
        }

        const data: ProductsListResponse = await res.json();
        setProducts((data.items ?? []).slice(0, PAGE_SIZE));
        setTotalItems(data.pagination?.totalItems ?? 0);
        setTotalPages(data.pagination?.totalPages ?? 0);
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          setError((err as Error).message || "Failed to load products");
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    };

    loadProducts();
    return () => controller.abort();
  }, [searchParams, currentPage]);

  const goToPage = (nextPage: number) => {
    if (nextPage < 1 || (totalPages > 0 && nextPage > totalPages)) return;
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (nextPage === 1) {
        next.delete("page");
      } else {
        next.set("page", String(nextPage));
      }
      return next;
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <section className="w-full">
      <div className="flex items-center mb-2.5">
        <span className="w-full mr-5 mb-2.5 text-sm">
          Results found:{` `}
          <span className="font-extrabold">
            {formatResultsCount(totalItems)}
          </span>
        </span>
        <StoreSort />
      </div>

      {isLoading ? (
        <div className="py-10 text-sm text-white/70">Loading products...</div>
      ) : error ? (
        <div className="py-10 text-sm text-red-400">{error}</div>
      ) : products.length === 0 ? (
        <div className="py-10 text-sm text-white/70">
          No products match your filters.
        </div>
      ) : (
        <div className="grid grid-cols-4 gap-4">
          {products.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onAddToCart={onAddToCart}
            />
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <ul className="flex items-center justify-center gap-2 mt-6">
          <li>
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => goToPage(currentPage - 1)}
              className="px-3 py-1.5 text-sm font-bold border border-white/25 bg-main-bright disabled:opacity-40 disabled:cursor-not-allowed hover:cursor-pointer"
            >
              Prev
            </button>
          </li>

          {Array.from({ length: totalPages }, (_, idx) => idx + 1).map(
            (pageNum) => {
              const isActive = pageNum === currentPage;
              return (
                <li key={pageNum}>
                  <button
                    type="button"
                    aria-current={isActive ? "page" : undefined}
                    onClick={() => goToPage(pageNum)}
                    className={`px-3 py-1.5 text-sm font-extrabold border cursor-pointer ${
                      isActive
                        ? "bg-action text-black border-action"
                        : "bg-main-bright text-white border-white/25 hover:border-white/60"
                    }`}
                  >
                    {pageNum}
                  </button>
                </li>
              );
            },
          )}

          <li>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => goToPage(currentPage + 1)}
              className="px-3 py-1.5 text-sm font-bold border border-white/25 bg-main-bright disabled:opacity-40 disabled:cursor-not-allowed hover:cursor-pointer"
            >
              Next
            </button>
          </li>
        </ul>
      )}
    </section>
  );
};

export default StoreResults;