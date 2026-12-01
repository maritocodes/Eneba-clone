import Button from "../atoms/Button";
import ProductsCarrousel from "../molecules/ProductsCarrousel";
import type { ProductCardData } from "../../types/api";

export type HomePageBlockVariant = "primary" | "secondary";

interface HomePageBlockProps {
  title: string;
  subtitle?: string | null;
  products: ProductCardData[];
  viewAllHref: string;
  variant?: HomePageBlockVariant;
  className?: string;
  isFirst?: boolean;
  onAddToCart?: (product: ProductCardData) => void;
}

const HomePageBlock = ({
  title,
  products,
  viewAllHref,
  variant = "primary",
  className = "",
  isFirst = false,
  onAddToCart,
}: HomePageBlockProps) => {
  return (
    <section
      className={`flex flex-col items-center relative pt-10 ${
        isFirst ? "mt-90" : ""
      } ${
        variant === "secondary"
          ? "after:absolute after: after:inset-y-0 after:left-1/2 after:w-screen after:-translate-x-1/2 after:content-[''] after:bg-[rgba(0,0,0,0.25)] after:-z-10"
          : ""
      } ${className}`}
    >
      <h2 className="mt-2.5">{title}</h2>

      <section className="self-stretch">
        <ProductsCarrousel
          products={products}
          onAddToCart={onAddToCart}
        />
        <div className="flex">
          <Button
            className="min-w-48.5 mb-10 mx-auto"
            variant="secondary"
            href={viewAllHref}
          >
            Show all
          </Button>
        </div>
      </section>
    </section>
  );
};

export default HomePageBlock;