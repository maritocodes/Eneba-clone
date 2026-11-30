import { useState } from "react";
import { Link } from "react-router-dom";
import Button from "../atoms/Button";
import ProductCardPlatform from "../atoms/ProductCardPlatform";
import type { ProductCardData } from "../../types/api";
import { formatEur } from "../../utils/money";
import { useAddCheapestOffer } from "../../hooks/useAddCheapestOffer";

interface ProductCardProps {
  product: ProductCardData;
  onAddToCart?: (product: ProductCardData) => void;
  addItem?: (offerId: string, quantity?: number) => Promise<void>;
}

const ProductCard = ({ product, onAddToCart, addItem }: ProductCardProps) => {
  const [imageLoaded, setImageLoaded] = useState(false);
  const { addCheapestOffer, addingProductId } = useAddCheapestOffer(
    async (offerId, quantity) => {
      await addItem?.(offerId, quantity);
    },
  );
  const isAdding = addingProductId === product.id;
  const productUrl = `/products/${product.slug}`;
  const hasPromo =
    product.promoPriceCents !== null &&
    product.promoPriceCents > 0 &&
    product.promoPriceCents < product.lowestPriceCents;

  const displayPriceCents = hasPromo
    ? product.promoPriceCents!
    : product.lowestPriceCents;

  const promoDiscountPercent = hasPromo
    ? Math.round(
        ((product.lowestPriceCents - product.promoPriceCents!) /
          product.lowestPriceCents) *
          100,
      )
    : null;

  return (
    <div className="grid min-w-50 overflow-hidden">
      {/* `group` covers the Link AND the buttons so hover stays active on both */}
      <div
        className={`group overflow-hidden border border-main ${
          hasPromo ? "border-discount!" : ""
        } relative font-extrabold text-[1.2rem] bg-main-darkest h-105 flex flex-col`}
      >
        {/* Full-card clickable overlay link below action buttons */}
        <Link
          to={productUrl}
          aria-label={product.name}
          className="h-66 w-full shrink-0 block"
        >
          {/* Cover image */}
          <img
            src={product.imageUrl}
            alt={imageLoaded ? product.name : ""}
            loading="lazy"
            onLoad={() => setImageLoaded(true)}
            className="size-full bg-main-bright object-cover object-top"
          />
        </Link>

        {/* Sliding content panel: sits below the image at rest, slides up on card hover */}
        <div className="relative z-20 flex flex-col bg-main-darkest transition-transform duration-300 ease-out group-hover:-translate-y-23">
          <Link
            to={productUrl}
            className="absolute inset-x-0 -inset-y-5 z-10"
          />
          {/* Platform bar overlaps bottom edge of image */}
          <div className="-mt-5.5">
            <ProductCardPlatform platform={product.platform} />
          </div>

          {/* Spacious Title & Region */}
          <div className="grid pt-3.75 px-3.75 pb-2.5">
            <div className="overflow-hidden min-h-10">
              <span className="line-clamp-2 text-xs leading-snug">
                {product.name}
              </span>
            </div>
            <div className="text-[#23c299] text-xs uppercase whitespace-nowrap text-ellipsis overflow-hidden">
              {product.region}
            </div>
          </div>

          {/* Price & Promo Discount */}
          <div className="px-3.75 pb-3.75">
            <div className="text-[#b3aac9] text-xs flex items-center gap-1.5 min-h-4">
              <span>From</span>
              {hasPromo && (
                <>
                  <span className="line-through opacity-75">
                    {formatEur(product.lowestPriceCents)}
                  </span>
                  {promoDiscountPercent !== null &&
                    promoDiscountPercent > 0 && (
                      <span className="text-discount">
                        -{promoDiscountPercent}%
                      </span>
                    )}
                </>
              )}
            </div>
            <div className="flex items-center gap-2.5 mb-4.5">
              <span className="text-2xl font-bold leading-none whitespace-nowrap">
                {formatEur(displayPriceCents)}
              </span>
            </div>
          </div>

          <div className="gap-2 px-3.75 pb-3.75 flex flex-col relative z-20">
            <Button
              variant="primary"
              disabled={isAdding}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();

                const trigger = addItem
                  ? addCheapestOffer(product)
                  : onAddToCart?.(product);
                void Promise.resolve(trigger).catch((err) => {
                  console.error("Failed to add item to cart:", err);
                });
              }}
            >
              {isAdding ? "Adding..." : "Add to cart"}
            </Button>
            <Button variant="secondary" href={`${productUrl}#offers`}>
              View offers
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductCard;
