import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import StoreSort from "../molecules/StoreSort";
import ProductCard from "../molecules/ProductCard";
import Pagination from "../molecules/Pagination";
import ActiveFiltersBar from "../molecules/ActiveFiltersBar";
import { useProducts } from "../../hooks/useProducts";
import { useCartContext } from "../../contexts/CartContext";
import { useAddCheapestOffer } from "../../hooks/useAddCheapestOffer";

const PAGE_SIZE = 12;

const formatResultsCount = (count: number): string =>
  count > 1000 ? "1000+" : String(count);

const StoreResults = () => {
  const { addItem } = useCartContext();
  const { addCheapestOffer } = useAddCheapestOffer(addItem);
  const [searchParams, setSearchParams] = useSearchParams();

  const rawPage = Number(searchParams.get("page") || "1");
  const currentPage =
    Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;

  const queryString = useMemo(() => {
    const params = new URLSearchParams(searchParams);
    params.set("page", String(currentPage));
    params.set("limit", String(PAGE_SIZE));
    return params.toString();
  }, [searchParams, currentPage]);

  const { products, totalItems, totalPages, isLoading, error } =
    useProducts(queryString);

  const visibleProducts = products.slice(0, PAGE_SIZE);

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
      <ActiveFiltersBar />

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
      ) : visibleProducts.length === 0 ? (
        <div className="py-10 text-sm text-white/70">
          No products match your filters.
        </div>
      ) : (
        <div className="grid grid-cols-4 gap-4">
          {visibleProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onAddToCart={addCheapestOffer}
            />
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={goToPage}
        />
      )}
    </section>
  );
};

export default StoreResults;
