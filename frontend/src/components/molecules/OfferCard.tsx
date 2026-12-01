import type { Offer } from "../../types/api";
import { formatEur } from "../../utils/money";
import { useCartContext } from "../../contexts/CartContext";
import Button from "../atoms/Button";
import CartIcon from "../../assets/cart.svg?react";

interface OfferInterface {
  offer: Offer;
}

const OfferCard = ({ offer }: OfferInterface) => {
  const { addItem, isMutating } = useCartContext();

  return (
    <div className="w-full px-4 py-6 bg-main-dark hover:bg-main-dark/60 group flex items-center justify-between">
      <div className="flex gap-4">
        <div className="bg-main-darkest rounded-full size-12" />
        <div className="flex flex-col">
          <span className="text-semibold">{offer.sellerName}</span>
          <span className="text-extrabold">{offer.sellerRating}% rating</span>
        </div>
      </div>
      <div className="inline-flex items-center gap-4">
        <span>{formatEur(offer.priceCents)}</span>
        <Button
          variant="secondary"
          className="inline-flex font-extrabold px-2"
          disabled={isMutating}
          aria-label={`Add ${offer.sellerName}'s offer to cart`}
          onClick={() => {
            void addItem(offer.id, 1).catch((err) => {
              console.error("Failed to add offer to cart:", err);
            });
          }}
        >
          <span className="text-2xl">+</span>
          <CartIcon />
        </Button>
        <Button className="bg-transparent border border-white text-white group-hover:text-black group-hover:border-none group-hover:bg-action">
          Buy now
        </Button>
      </div>
    </div>
  );
};
export default OfferCard;
