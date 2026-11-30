import { Link } from "react-router-dom";
import type { CartItem } from "../../types/api";
import { useCartContext } from "../../contexts/CartContext";
import { useState } from "react";
import { formatEur } from "../../utils/money";
import TrashIcon from "../../assets/trash.svg?react";

interface CheckoutCartItemInterface {
  item: CartItem;
}

const MAX_QUANTITY = 10;

const CheckoutCartItem = ({ item }: CheckoutCartItemInterface) => {
  const { updateQuantity, removeItem } = useCartContext();
  const [isMutating, setIsMutating] = useState(false);

  const link = `/products/${item.product.slug}`;

  const handleQuantityChange = async (nextQuantity: number) => {
    if (isMutating) return;
    setIsMutating(true);
    try {
      await updateQuantity(item.offerId, nextQuantity);
    } finally {
      setIsMutating(false);
    }
  };

  const handleRemove = async () => {
    if (isMutating) return;
    setIsMutating(true);
    try {
      await removeItem(item.offerId);
    } finally {
      setIsMutating(false);
    }
  };

  return (
    <li className="relative mb-2.5 pt-2.5 pr-5 pb-1.25 grid grid-cols-[90px_1fr] gap-5 items-center min-h-25 bg-main-dark">
      <Link to={link} className="block h-full min-h-16">
        <div className="overflow-hidden w-full h-full">
          <img
            className="absolute top-0 w-auto h-full object-fill object-top"
            src={item.product.imageUrl}
            alt={item.product.name}
          />
        </div>
      </Link>

      <div className="col-start-2 flex flex-col justify-between gap-1.25 h-full">
        <div className="flex flex-col justify-between gap-1.25">
          <div className="flex justify-between items-start gap-2">
            <span className="text-xs font-extrabold">Sold by {item.sellerName}</span>

            <button
              type="button"
              onClick={handleRemove}
              disabled={isMutating}
              aria-label={`Remove ${item.product.name} from cart`}
              className="cursor-pointer hover:text-action-hover disabled:opacity-40 disabled:cursor-default shrink-0"
            >
              <TrashIcon />
            </button>
          </div>

          <Link to={link} className="font-extrabold">
            {item.product.name}
          </Link>

          <div className="flex justify-end gap-12 items-center mt-2 mb-1">
            <div className="grid grid-flow-col gap-3 items-center text-lg">
              <button
                type="button"
                onClick={() => handleQuantityChange(item.quantity - 1)}
                disabled={isMutating || item.quantity <= 1}
                aria-label="Decrease quantity"
                className=" font-semibold w-7 border border-transparent text-white enabled:hover:bg-[rgba(0,0,0,0.25)] enabled:hover:border-action disabled:opacity-40 disabled:cursor-default enabled:hover:cursor-pointer"
              >
                -
              </button>

              <span className="">{item.quantity}</span>

              <button
                type="button"
                onClick={() => handleQuantityChange(item.quantity + 1)}
                disabled={isMutating || item.quantity >= MAX_QUANTITY}
                aria-label="Increase quantity"
                className=" font-semibold w-7 border border-transparent text-white hover:bg-[rgba(0,0,0,0.25)] enabledhover:border-action disabled:opacity-40 disabled:cursor-default hover:cursor-pointer"
              >
                +
              </button>
            </div>

            <strong>
              {formatEur(item.lineTotalCents || item.unitPriceCents)}
            </strong>
          </div>
        </div>
      </div>
    </li>
  );
};
export default CheckoutCartItem;
