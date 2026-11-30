import { useState } from "react";
import { Link } from "react-router-dom";
import type { CartItem } from "../../types/api";
import TrashIcon from "../../assets/trash.svg?react";
import { formatEur } from "../../utils/money";
import { useCartContext } from "../../contexts/CartContext";

const MAX_QUANTITY = 10;

const CartItemComponent = (cartItem: CartItem) => {
  const { updateQuantity, removeItem } = useCartContext();
  const [isMutating, setIsMutating] = useState(false);

  const link = `/products/${cartItem.product.slug}`;

  const handleQuantityChange = async (nextQuantity: number) => {
    if (isMutating) return;
    setIsMutating(true);
    try {
      await updateQuantity(cartItem.offerId, nextQuantity);
    } finally {
      setIsMutating(false);
    }
  };

  const handleRemove = async () => {
    if (isMutating) return;
    setIsMutating(true);
    try {
      await removeItem(cartItem.offerId);
    } finally {
      setIsMutating(false);
    }
  };

  return (
    <li className="py-2.5 px-5 grid grid-cols-[50px_1fr] gap-x-2.5 gap-y-1.25 relative border-t border-t-white/10 first:border-t-0">
      <Link to={link} className="block h-full min-h-16">
        <div className="relative overflow-hidden w-full h-fit rounded-xs bg-main-darkest">
          <img
            className="w-full h-full object-contain object-top"
            src={cartItem.product.imageUrl}
            alt={cartItem.product.name} 
          />
        </div>
      </Link>

      <div className="col-start-2 flex flex-col justify-between gap-1.25 h-full">
        <div className="flex flex-col justify-between gap-1.25">
          <div className="flex justify-between items-start gap-2">
            <span className="text-sm">{cartItem.sellerName}</span>

            <button
              type="button"
              onClick={handleRemove}
              disabled={isMutating}
              aria-label={`Remove ${cartItem.product.name} from cart`}
              className="cursor-pointer hover:text-action-hover disabled:opacity-40 disabled:cursor-default shrink-0"
            >
              <TrashIcon />
            </button>
          </div>

          <Link to={link} className="font-extrabold">
            {cartItem.product.name}
          </Link>

          <div className="flex justify-between items-center mt-2">
            <div className="grid grid-flow-col gap-1.25 items-center">
              <button
                type="button"
                onClick={() => handleQuantityChange(cartItem.quantity - 1)}
                disabled={isMutating || cartItem.quantity <= 1}
                aria-label="Decrease quantity"
                className="text-xs font-semibold w-4.25 text-white enabled:hover:bg-[rgba(0,0,0,0.25)] enabled:hover:border enabled:hover:border-action disabled:opacity-40 disabled:cursor-default enabled:hover:cursor-pointer"
              >
                -
              </button>

              <span className="text-xs">{cartItem.quantity}</span>

              <button
                type="button"
                onClick={() => handleQuantityChange(cartItem.quantity + 1)}
                disabled={isMutating || cartItem.quantity >= MAX_QUANTITY}
                aria-label="Increase quantity"
                className="text-xs font-semibold w-4.25 text-white hover:bg-[rgba(0,0,0,0.25)] hover:border hover:border-action disabled:opacity-40 disabled:cursor-default hover:cursor-pointer"
              >
                +
              </button>
            </div>

            <strong>{formatEur(cartItem.lineTotalCents || cartItem.unitPriceCents)}</strong>
          </div>
        </div>
      </div>
    </li>
  );
};

export default CartItemComponent;