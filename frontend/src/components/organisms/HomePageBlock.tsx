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
  onAddToCart?: (product: ProductCardData) => void;
}

const HomePageBlock = ({
  title,
  subtitle,
  products,
  viewAllHref,
  variant = "primary",
  className = "",
  onAddToCart,
}: HomePageBlockProps) => {
  return (
    <section
      className={`flex flex-col items-center relative pt-10 ${
        variant === "secondary" ? "bg-[rgba(0,0,0,0.25)]" : ""
      } ${className}`}
    >
      <h2 className="mt-2.5">{title}</h2>
      {subtitle && (
        <p className="mt-1 mb-6 text-sm opacity-75">{subtitle}</p>
      )}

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