/* The landing page is assembled from several different blocks, such as a
banner, best sellers or deals. Each block gets its content from its own backend service or
database, so the frontend only displays what it receives and nothing is hardcoded there. */

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import HomePageBlock from "../components/organisms/HomePageBlock";
import Button from "../components/atoms/Button";
import type {
  HomepageBlock,
  HomepageResponse,
  ProductCardData,
} from "../types/api";

const API_BASE = import.meta.env.VITE_API_URL ?? "http://localhost:8080/api/v1";

const HomePage = () => {
  const [blocks, setBlocks] = useState<HomepageBlock[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const controller = new AbortController();

    async function loadHomepage() {
      try {
        setLoading(true);
        setError(null);
        const res = await fetch(`${API_BASE}/homepage`, {
          signal: controller.signal,
        });
        if (!res.ok) {
          throw new Error(`Failed to load homepage (${res.status})`);
        }
        const json: HomepageResponse = await res.json();
        setBlocks(json.blocks ?? []);
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          setError((err as Error).message);
        }
      } finally {
        setLoading(false);
      }
    }

    loadHomepage();
    return () => controller.abort();
  }, []);

  // Until CartContext is wired up, clicking "Add to cart" opens the product's cheapest offer
  const handleAddToCart = (product: ProductCardData) => {
    navigate(`/products/${product.slug}`);
  };

  if (loading) {
    return (
      <div className="py-20 text-center opacity-75">
        Loading storefront deals...
      </div>
    );
  }

  if (error) {
    return (
      <div className="py-20 text-center text-red-400">
        {error}
      </div>
    );
  }

  let carouselIndex = 0;

  return (
    <div className="max-w-310 mx-auto px-5">
      {blocks.map((block) => {
        if (block.type === "banner") {
          return (
            <></>
          );
        }

        const variant = carouselIndex % 2 === 0 ? "primary" : "secondary";
        carouselIndex++;

        return (
          <HomePageBlock
            key={block.id}
            title={block.title}
            subtitle={block.subtitle}
            products={block.data.products}
            viewAllHref={block.data.viewAllHref}
            variant={variant}
            onAddToCart={handleAddToCart}
          />
        );
      })}
    </div>
  );
};

export default HomePage;