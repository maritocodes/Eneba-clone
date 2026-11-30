import { useLocation } from "react-router-dom";
import { useCartContext } from "../contexts/CartContext";
import type { CartItem } from "../types/api";
import CheckoutCartItem from "../components/atoms/CheckoutCartItem";
import Button from "../components/atoms/Button";
import { formatEur } from "../utils/money";
import InfoIcon from "../assets/info.svg?react"

const getCheckoutStep = (pathname: string): number => {
  if (pathname.startsWith("/checkout/product")) return 3;
  if (pathname.startsWith("/checkout/payment")) return 2;
  return 1;
};

const CheckoutPage = () => {
  const { pathname } = useLocation();
  const step = getCheckoutStep(pathname);
  const { cart } = useCartContext();
  const cartItems = cart.items ?? [];

  if (step === 3 && cart.itemCount > 0) {
    return <div className="checkout-product">Product</div>;
  }

  if (step === 2 && cart.itemCount > 0) {
    return <div className="checkout-payment">Payment</div>;
  }

  return (
    <div className="checkout-cart">
      {cart.itemCount > 0 ? (
        <form className="flex items-start px-1.25 mx-auto max-w-260 w-full">
          <div className="flex-[1_1_560px] mx-2.5 mb-7.5 p-5 bg-[#351183]">
            <h1 className="font-extrabold mb-5 text-lg">My cart</h1>
            <ul>
              {cartItems.map((cartItem: CartItem) => (
                <CheckoutCartItem item={cartItem} />
              ))}
            </ul>
          </div>
          <div className="mx-2.5 mb-12.5 sticky top-20 z-1 flex-[1_1_280px]">
            <div className="bg-[#351183] w-full px-7.5 py-5 relative">
              <h2 className="font-extrabold text-lg! mb-3.75!">Summary</h2>
              <div className=" pb-1.25 mb-2">
                <Button href="/checkout/payment" className="w-full">Proceed to checkout</Button>
              </div>
              <div className="inline-flex justify-between w-full">
                <span className="text-xs">{cart.itemCount} products</span>
                <strong className="text-sm">
                  {formatEur(cart.totalPriceCents)}
                </strong>
              </div>
              <div className="inline-flex justify-between w-full after:absolute after:left-0 after:w-full after:border-t after:border-t-white/20 after:-translate-y-4 mt-4 pt-4">
                <span className="font-extrabold">Total</span>
                <strong className="text-3xl font-extrabold">
                  {formatEur(cart.totalPriceCents)}
                </strong>
              </div>
            </div>
          </div>
        </form>
      ) : (
        <div className="w-full flex flex-col my-54 gap-2 items-center justify-center">
          <InfoIcon className="text-white/60 mb-4" />
          <h3 className="font-extrabold text-xl tracking-wide">
            Your cart is empty
          </h3>
          <p className="text-white/60 text-xs">
            It seems you haven't chosen your products yet
          </p>
          <Button href={"/"} className="mt-4 px-16">Shop now</Button>
        </div>
      )}
    </div>
  );
};

export default CheckoutPage;
