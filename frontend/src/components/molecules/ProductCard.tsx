import { Link } from "react-router-dom";
import Button from "../atoms/Button";
import ProductCardPlatform from "../atoms/ProductCardPlatform";
import type { ProductCardData } from "../../types/api";
import { formatEur } from "../../utils/money";

interface ProductCardProps {
  product: ProductCardData;
  onAddToCart?: (product: ProductCardData) => void;
}

const ProductCard = ({ product, onAddToCart }: ProductCardProps) => {
  const productUrl = `/products/${product.slug}`;
  const hasDiscount =
    product.originalPriceCents !== null &&
    product.discountPercent !== null &&
    product.discountPercent > 0;

  return (
    <div className="grid min-w-50 overflow-hidden">
      <div className="overflow-hidden border border-[#63e3c2] grid relative font-extrabold leading-1 text-[1.2rem] bg-main-darkest">
        <div className="grid grid-cols-1 grid-rows-[auto_1fr_auto] [grid-template-areas:'img''top''bottom']">
          {/* Full-card clickable overlay link below action buttons */}
          <Link
            to={productUrl}
            aria-label={product.name}
            className="absolute inset-0 z-10"
          />

          <img
            src={product.imageUrl}
            alt={product.name}
            loading="lazy"
            className="w-full aspect-[3/4] object-cover"
          />

          <div className="flex flex-col">
            <div>
              <ProductCardPlatform platform={product.platform} />
            </div>

            <div className="relative grid pt-3.75 px-3.75 pb-2.5">
              <div className="overflow-hidden mb-2">
                <span className="overflow-hidden text-ellipsis leading-1.5 max-h-[3em] block">
                  {product.name}
                </span>
              </div>
              <div className="text-[#23c299] uppercase whitespace-nowrap text-ellipsis overflow-hidden">
                {product.region}
              </div>
            </div>

            <div className="flex flex-col justify-between px-3.75 pb-3.75 h-full">
              {/* Price & discount */}
              <div className="grid">
                <div className="text-[#b3aac9] relative flex items-center gap-1.5">
                  <span>From</span>
                  {hasDiscount && (
                    <>
                      <span className="line-through opacity-75">
                        {formatEur(product.originalPriceCents!)}
                      </span>
                      <span className="text-[#63e3c2]">
                        -{product.discountPercent}%
                      </span>
                    </>
                  )}
                </div>
                <div className="flex items-center gap-2.5 mt-2.5">
                  <span className="text-[2.2rem] whitespace-nowrap">
                    {formatEur(product.lowestPriceCents)}
                  </span>
                </div>
              </div>

              {/* Action buttons sit above the card overlay link (z-20) */}
              <div className="gap-2.5 mt-auto pt-3.75 flex flex-col relative z-20">
                <Button
                  variant="primary"
                  onClick={() => onAddToCart?.(product)}
                >
                  Add to cart
                </Button>
                <Button variant="secondary" href={`${productUrl}#offers`}>
                  View offers ({product.offersCount})
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductCard;