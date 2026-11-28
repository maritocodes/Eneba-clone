import ProductCard from "./ProductCard"
import type { ProductCardData } from "../../types/api";

interface ProductsCarrouselProps {
  products: ProductCardData[];
  onAddToCart?: (product: ProductCardData) => void;
}

const ProductsCarrousel = ({ products, onAddToCart }: ProductsCarrouselProps) => {
  return (
    <div className="max-w-full relative">
      <section className="scroll-smooth overflow-x-scroll grid grid-flow-col gap-5 mb-7.5 pb-5">
        {products.map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            onAddToCart={onAddToCart}
          />
        ))}
      </section>
    </div>
  );
};

export default ProductsCarrousel;