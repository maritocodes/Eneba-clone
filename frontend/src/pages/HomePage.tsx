/* The landing page is assembled from several different blocks, such as a
banner, best sellers or deals. Each block gets its content from its own backend service or
database, so the frontend only displays what it receives and nothing is hardcoded there. */

import { useNavigate } from "react-router-dom";
import HomePageBlock from "../components/organisms/HomePageBlock";
import { useHomepage } from "../hooks/useHomepage";
import type { ProductCardData } from "../types/api";

const HomePage = () => {
  const { blocks, isLoading, error } = useHomepage();
  const navigate = useNavigate();

  // Until CartContext is wired up, clicking "Add to cart" opens the product's cheapest offer
  const handleAddToCart = (product: ProductCardData) => {
    navigate(`/products/${product.slug}`);
  };

  if (isLoading) {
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
    <>
      {blocks.map((block) => {
        if (block.type === "banner") {
          return <></>;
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
    </>
  );
};

export default HomePage;