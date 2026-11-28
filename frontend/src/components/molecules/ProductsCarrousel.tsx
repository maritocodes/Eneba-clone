import { useCallback, useEffect, useRef, useState } from "react";
import ProductCard from "./ProductCard";
import type { ProductCardData } from "../../types/api";

interface ProductsCarrouselProps {
  products: ProductCardData[];
  onAddToCart?: (product: ProductCardData) => void;
}

const STEP_COUNT = 5;

const ProductsCarrousel = ({
  products,
  onAddToCart,
}: ProductsCarrouselProps) => {
  const trackRef = useRef<HTMLElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollState = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;

    const maxScrollLeft = el.scrollWidth - el.clientWidth;
    setCanScrollLeft(el.scrollLeft > 2);
    setCanScrollRight(maxScrollLeft - el.scrollLeft > 2);
  }, []);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;

    updateScrollState();

    el.addEventListener("scroll", updateScrollState, { passive: true });
    window.addEventListener("resize", updateScrollState);

    const observer =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(updateScrollState)
        : null;
    observer?.observe(el);

    return () => {
      el.removeEventListener("scroll", updateScrollState);
      window.removeEventListener("resize", updateScrollState);
      observer?.disconnect();
    };
  }, [products.length, updateScrollState]);

  const getPageStepPx = (el: HTMLElement): number => {
    const firstCard = el.firstElementChild as HTMLElement | null;
    if (!firstCard) return el.clientWidth;

    const gap =
      parseFloat(
        getComputedStyle(el).columnGap || getComputedStyle(el).gap || "0",
      ) || 0;
    const cardWidth = firstCard.getBoundingClientRect().width;

    return STEP_COUNT * cardWidth + STEP_COUNT * gap;
  };

  const handleScroll = (direction: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;

    const maxScrollLeft = Math.max(0, el.scrollWidth - el.clientWidth);
    const step = getPageStepPx(el);
    const targetLeft =
      direction === -1
        ? Math.max(0, el.scrollLeft - step)
        : Math.min(maxScrollLeft, el.scrollLeft + step);

    el.scrollTo({
      left: targetLeft,
      behavior: "smooth",
    });
  };

  return (
    <div className="group/carousel max-w-full relative">
      <button
        type="button"
        onClick={() => handleScroll(-1)}
        disabled={!canScrollLeft}
        aria-label="Scroll left"
        className="flex items-center justify-center absolute left-0 top-2/5 z-40 -translate-y-1/2 text-black p-5 bg-[rgba(255,255,255,.7)] hover:bg-white hover:cursor-pointer border-none opacity-0 pointer-events-none transition-opacity duration-200 group-hover/carousel:opacity-100 group-hover/carousel:pointer-events-auto disabled:opacity-0 disabled:pointer-events-none disabled:group-hover/carousel:opacity-0 disabled:cursor-not-allowed"
      >
        <svg width="9" height="15" viewBox="0 0 9 15" aria-hidden="true">
          <path
            fill="currentColor"
            fillRule="nonzero"
            d="M8.35 14.36c.2-.2.2-.51 0-.7L1.76 7.5l6.59-6.17c.2-.19.2-.5 0-.7a.55.55 0 0 0-.75 0L.65 7.14c-.1.1-.15.22-.15.35 0 .13.05.26.15.35l6.95 6.5c.2.21.54.21.75.02z"
          />
        </svg>
      </button>

      <section
        ref={trackRef}
        className="scroll-smooth overflow-x-scroll grid grid-flow-col gap-5 mb-7.5 pb-5"
      >
        {products.map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            onAddToCart={onAddToCart}
          />
        ))}
      </section>

      <button
        type="button"
        onClick={() => handleScroll(1)}
        disabled={!canScrollRight}
        aria-label="Scroll right"
        className="flex items-center justify-center absolute right-0 top-2/5 z-40 -translate-y-1/2 text-black p-5 bg-[rgba(255,255,255,.7)] hover:bg-white hover:cursor-pointer border-none opacity-0 pointer-events-none transition-opacity duration-200 group-hover/carousel:opacity-100 group-hover/carousel:pointer-events-auto disabled:opacity-0 disabled:pointer-events-none disabled:group-hover/carousel:opacity-0 disabled:cursor-not-allowed"
      >
        <svg width="9" height="15" viewBox="0 0 9 15" aria-hidden="true">
          <path
            fill="currentColor"
            fillRule="nonzero"
            d="M8.35 14.36c.2-.2.2-.51 0-.7L1.76 7.5l6.59-6.17c.2-.19.2-.5 0-.7a.55.55 0 0 0-.75 0L.65 7.14c-.1.1-.15.22-.15.35 0 .13.05.26.15.35l6.95 6.5c.2.21.54.21.75.02z"
            transform="translate(9 0) scale(-1 1)"
          />
        </svg>
      </button>
    </div>
  );
};

export default ProductsCarrousel;