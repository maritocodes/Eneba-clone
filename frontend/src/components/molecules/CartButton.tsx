import { useEffect, useRef, useState } from "react";
import CartIcon from "../../assets/cart.svg?react";
import InfoIcon from "../../assets/info.svg?react";
import CartItemComponent from "./CartItem";
import type { CartItem } from "../../types/api";
import { useCartContext } from "../../contexts/CartContext";
import { formatEur } from "../../utils/money";
import Button from "../atoms/Button";

const CartButton = () => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const { cart } = useCartContext();
  const cartItems = cart.items ?? [];

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false);
      }
    };

    const handleMouseDown = (e: globalThis.MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleMouseDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleMouseDown);
    };
  }, [isOpen]);

  return (
    <div ref={containerRef} className="relative h-full">
      {isOpen && (
        <div
          aria-hidden="true"
          onClick={() => setIsOpen(false)}
          className="fixed inset-0 z-60 bg-black/50 transition-opacity duration-150 ease-in-out"
        />
      )}

      <button
        className="p-2.5 h-full cursor-pointer"
        onClick={() => setIsOpen(true)}
      >
        <CartIcon />
        {cart.itemCount > 0 ? (
          <strong className="absolute top-2.5 right-0.5 flex items-center justify-center bg-[#d32252] h-4 min-w-4 rounded-lg font-extrabold text-sm px-1 pt-[0.5px] whitespace-nowrap">
            {cart.itemCount}
          </strong>
        ) : null}
      </button>

      {isOpen && (
        <div className="absolute top-20 right-0 max-w-340 z-70">
          <div
            className="bg-main-bright w-90"
            style={{ filter: "drop-shadow(0 6px 12px rgba(0, 0, 0, 0.25))" }}
          >
            <svg
              viewBox="0 0 16 12"
              aria-hidden="true"
              className="text-main-bright w-6 scale-x-300 scale-y-200 h-2 absolute -top-2  right-4"
            >
              <path fill="currentColor" d="M8 0L16 12H0L8 0Z" />
            </svg>

            <div className="flex items-center justify-between h-13.75 px-5 border-b border-b-white/10 w-full">
              <strong className="text-xl cursor-default">
                My shopping cart
              </strong>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close"
                className="px-2 py-1 text-white text-xl hover:text-action-hover hover:cursor-pointer font-extrabold"
              >
                ✕
              </button>
            </div>

            {cartItems.length > 0 ? (
              <>
                <ul className="py-2.5 text-sm max-h-52 overflow-y-auto">
                  {cartItems.map((cartItem: CartItem) => (
                    <CartItemComponent key={cartItem.offerId} {...cartItem} />
                  ))}
                </ul>

                <div className="flex justify-between pt-5 pb-2.5 px-5 border-t border-t-white/10 font-extrabold">
                  <span className="">Total</span>
                  <span className="text-3xl">{formatEur(cart.totalPriceCents)}</span>
                </div>
                <div className="flex flex-col gap-2.5 w-full mt-2.5 pb-5 px-5 ">
                  <Button href="/checkout">View Cart</Button>
                  <Button href="/checkout/payment" variant="secondary">Checkout now</Button>
                </div>
              </>
            ) : (
              <div className="w-full flex flex-col py-8 gap-2 items-center justify-center">
                <InfoIcon className="text-white/60" />
                <h3 className="font-extrabold tracking-wide">
                  Your shopping cart is empty
                </h3>
                <p className="text-white/60 text-xs">
                  It seems you haven't chosen your products yet
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default CartButton;
