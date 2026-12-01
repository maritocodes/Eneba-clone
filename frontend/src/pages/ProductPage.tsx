import { useParams, useNavigate } from "react-router-dom";
import { useProduct } from "../hooks/useProduct";
import { useCartContext } from "../contexts/CartContext";
import Button from "../components/atoms/Button";
import { formatEur } from "../utils/money";
import CartIcon from "../assets/cart.svg?react";
import OtherOffers from "../components/organisms/OtherOffers";

const ProductPage = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { product, offers, isLoading, error } = useProduct(slug);
  const { addItem } = useCartContext();

  if (isLoading) {
    return (
      <div className="py-16 text-center text-white/70">Loading product...</div>
    );
  }

  if (error || !product) {
    return (
      <div className="py-16 text-center space-y-4">
        <p className="text-red-400">{error || "Product not found"}</p>
        <Button href="/store">Back to store</Button>
      </div>
    );
  }

  const cheapestOffer = offers[0] ?? null;
  const secondaryOffers = offers.slice(1);
  const nextCheapestPriceCents =
    secondaryOffers[0]?.priceCents ?? product.lowestPriceCents;

  const currentPriceCents =
    cheapestOffer?.priceCents ?? product.lowestPriceCents;

  const hasPromo =
    product.promoPriceCents !== null &&
    product.promoPriceCents > 0 &&
    product.promoPriceCents < product.lowestPriceCents;

  const displayPriceCents = hasPromo
    ? product.promoPriceCents!
    : (cheapestOffer?.priceCents ?? product.lowestPriceCents);

  const promoDiscountPercent = hasPromo
    ? Math.round(
        ((product.lowestPriceCents - product.promoPriceCents!) /
          product.lowestPriceCents) *
          100,
      )
    : null;

  const handleAddCheapest = async () => {
    if (!cheapestOffer) return;
    await addItem(cheapestOffer.id, 1);
  };

  const handleBuyNow = async () => {
    if (!cheapestOffer) return;
    await addItem(cheapestOffer.id, 1);
    navigate("/checkout/payment");
  };

  return (
    <>
      <div className="grid grid-cols-[1fr] justify-center">
        <div className="w-380 pb-25 flex justify-between mt-16">
          <div className="flex gap-8 w-full mr-8">
            <img
              className="w-60 h-auto object-cover"
              src={product.imageUrl}
              alt={product.name}
            />
            <div className="flex flex-col w-full">
              <h1 className="text-2xl font-extrabold mb-16">{product.name}</h1>

              <div className="grid grid-cols-2 grid-rows-2 w-full space-y-8">
                <div className="inline-flex gap-4">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    className="text-white"
                    style={{ maxWidth: 35, minWidth: 35, height: "auto" }}
                    aria-hidden="true"
                  >
                    <path
                      fill="currentColor"
                      fillRule="evenodd"
                      d="M12 .25a11.75 11.75 0 1 0 0 23.5 11.75 11.75 0 0 0 0-23.5Zm-7.25 4.5a10.25 10.25 0 1 1 14.5 14.5 10.25 10.25 0 0 1-14.5-14.5Zm13.7 2.66a.75.75 0 0 0-1.17-.93l-7.67 9.7v.01a.28.28 0 0 1-.46-.01v-.02l-2.4-3.4a.75.75 0 0 0-1.23.87l2.4 3.4a1.78 1.78 0 0 0 2.87.08l7.67-9.7Z"
                      clipRule="evenodd"
                    />
                  </svg>
                  <div className="flex flex-col gap-1">
                    <span className="text-lg font-extrabold">
                      {product.region || "Global"}
                    </span>
                    <span className="text-white/60 text-xs">
                      Can be activated{" "}
                      <span className="text-white">everywhere</span>
                    </span>
                  </div>
                </div>
                <div />
                <div className="inline-flex gap-4">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="42"
                    height="41.99"
                    viewBox="0 0 42 41.99"
                    className="mj6tQW"
                    style={{ maxWidth: 35, minWidth: 35, height: "auto" }}
                  >
                    <ellipse
                      cx="2.46"
                      cy="2.95"
                      rx="2.46"
                      ry="2.95"
                      fill="currentColor"
                      transform="translate(27.52 8.85)"
                    />
                    <path
                      d="M41.55 13.6a23.93 23.93 0 00-5.16-8.1A23.38 23.38 0 0028.33.42a6.6 6.6 0 00-7 1.49L14.9 8.33a6.57 6.57 0 00-1.37 7.28c.34.76.7 1.5 1.1 2.22L.48 31.97A1.64 1.64 0 000 33.13v7.22A1.64 1.64 0 001.64 42h7.22a1.64 1.64 0 001.64-1.64V37.4h2.95a1.64 1.64 0 001.64-1.65V32.8h2.96a1.64 1.64 0 100-3.28h-4.6a1.64 1.64 0 00-1.64 1.64v2.95H8.86a1.64 1.64 0 00-1.64 1.65v2.95H3.28v-4.9l14.55-14.55a1.64 1.64 0 00.24-2.01 26.55 26.55 0 01-1.55-2.98 3.27 3.27 0 01.69-3.62l6.44-6.4a3.31 3.31 0 013.5-.75 20.09 20.09 0 016.92 4.32 20.64 20.64 0 014.42 6.99 3.26 3.26 0 01-.73 3.5l-6.52 6.49a3.3 3.3 0 01-3.61.7 21.3 21.3 0 01-2.96-1.51 1.64 1.64 0 00-1.71 2.8 24.59 24.59 0 003.4 1.74 6.58 6.58 0 007.2-1.4l6.51-6.5a6.54 6.54 0 001.48-7.02z"
                      fill="currentColor"
                    />
                  </svg>
                  <div className="flex flex-col gap-1">
                    <span className="text-lg font-extrabold">Digital key</span>
                    <span className="text-white/60 text-xs">
                      This is a digital edition of the product
                    </span>
                  </div>
                </div>
                <div className="inline-flex gap-4">
                  <svg
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 26 26"
                    className="mj6tQW"
                    style={{ maxWidth: 35, minWidth: 35, height: "auto" }}
                  >
                    <path
                      d="M1 15.399v9.6M1 23.399h17.599a3.2 3.2 0 0 0-3.2-3.2h-4a3.2 3.2 0 0 0-3.2-3.2H1M7.4 20.198h4M19.508 4.978h-2.315a1.483 1.483 0 0 0-1.525 1.44 1.44 1.44 0 0 0 .96 1.334l2.346.896a1.44 1.44 0 0 1 .96 1.333 1.483 1.483 0 0 1-1.525 1.44h-2.314M17.8 4.979V3.667M17.8 12.733V11.42"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M10.6 8.2a7.2 7.2 0 1 0 14.4 0 7.2 7.2 0 0 0-14.4 0Z"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  <div className="flex flex-col gap-1">
                    <span className="text-lg font-extrabold">
                      Instant refunds
                    </span>
                    <span className="text-white/60 text-xs w-76">
                      Unlike in other marketplaces, get an instant refund for
                      unviewed keys, under the Vendor’s refund terms.
                    </span>
                  </div>
                </div>
              </div>

              <div className="border-t border-t-black/20 w-full text-left py-4">
                <span className="text-white/60 text-xs">
                  Works on:{" "}
                  <span className="text-white">
                    {product.platform || "Anything"}
                  </span>
                </span>
              </div>
            </div>
          </div>

          <div className="bg-main-bright py-5 px-4 shadow-xl h-fit shrink-0">
            {hasPromo && (
              <div className="text-[#b3aac9] text-xs flex items-center gap-1.5 mb-1">
                <span className="line-through opacity-75">
                  {formatEur(product.lowestPriceCents)}
                </span>
                {promoDiscountPercent !== null && promoDiscountPercent > 0 && (
                  <span className="text-discount">
                    -{promoDiscountPercent}%
                  </span>
                )}
              </div>
            )}

            <span className={`text-3xl font-extrabold`}>
              {formatEur(displayPriceCents)}
            </span>

            <div className="inline-flex gap-4 w-full mt-4">
              <Button
                className="w-full"
                disabled={!cheapestOffer}
                onClick={() => void handleBuyNow()}
              >
                Buy now
              </Button>
              <Button
                variant="secondary"
                className="inline-flex font-extrabold px-2"
                disabled={!cheapestOffer}
                onClick={() => void handleAddCheapest()}
              >
                <span className="text-2xl">+</span>
                <CartIcon />
              </Button>
            </div>
            {offers.length > 1 && (
              <a
                href="#other-offers"
                className="block w-full text-center border-t border-t-black/20 pt-4 text-sm"
                onClick={(event) => {
                  event.preventDefault();
                  document
                    .getElementById("other-offers")
                    ?.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
              >
                +{offers.length - 1} offers from{" "}
                {formatEur(nextCheapestPriceCents)}
              </a>
            )}
          </div>
        </div>

        <OtherOffers offers={offers} />
      </div>
    </>
  );
};

export default ProductPage;
