import { Link, useLocation, useNavigate } from "react-router-dom";
import { useCartContext } from "../contexts/CartContext";
import type { CartItem } from "../types/api";
import CheckoutCartItem from "../components/molecules/CheckoutCartItem";
import Button from "../components/atoms/Button";
import { formatEur } from "../utils/money";
import InfoIcon from "../assets/info.svg?react";
import { useCheckoutOrder } from "../hooks/useCheckoutOrder";
import { useAuth } from "../contexts/AuthContext";

const getCheckoutStep = (pathname: string): number => {
  if (pathname.startsWith("/checkout/product")) return 3;
  if (pathname.startsWith("/checkout/payment")) return 2;
  return 1;
};

const CheckoutPage = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { pathname, state } = useLocation();
  const step = getCheckoutStep(pathname);
  const { cart, refetch: refetchCart } = useCartContext();
  const { payNow, isPaying, error } = useCheckoutOrder();

  const handlePayNow = async () => {
    if (!isAuthenticated) {
      navigate("/login", { state: { from: "/checkout/payment" } });
      return;
    }

    try {
      const completedOrder = await payNow();
      refetchCart();
      navigate("/checkout/product", {
        state: { order: completedOrder },
      });
    } catch {
      // Error state is already stored in `error`
    }
  };

  const cartItems = cart.items ?? [];

  if (step === 3 && state?.order) {
    return (
      <div className="max-w-2xl mx-auto py-10 space-y-6">
        <h1 className="text-2xl font-extrabold">Payment complete</h1>

        <div className="bg-main-darkest border border-main p-6 space-y-2">
          <p className="font-bold">Your order is confirmed.</p>
          <p className="text-sm text-white/70">
            Your game key is available in your{" "}
            <Link
              to={`/account/orders?search=${encodeURIComponent(state.order.id)}`}
              className="text-action hover:text-action-hover"
            >
              order details
            </Link>
            .
          </p>
        </div>

        <div className="flex justify-end">
          <Button href="/" variant="primary">
            Continue shopping
          </Button>
        </div>
      </div>
    );
  }

  if (step === 2 && cart.itemCount > 0) {
    return (
      <div className="max-w-2xl mx-auto py-10 space-y-6">
        <h1 className="text-2xl font-extrabold">Payment</h1>

        <div className="bg-main-darkest border border-main p-6 space-y-4">
          <div className="flex justify-between text-sm text-white/70">
            <span>Items ({cart.itemCount})</span>
            <span>Simulated instant checkout</span>
          </div>

          <ul className="divide-y divide-white/10">
            {cart.items.map((item) => (
              <li
                key={item.offerId}
                className="py-3 flex items-center justify-between text-sm"
              >
                <div>
                  <p className="font-bold">{item.product.name}</p>
                  <p className="text-xs text-white/60">
                    {item.sellerName} · Qty: {item.quantity}
                  </p>
                </div>
                <strong>{formatEur(item.lineTotalCents)}</strong>
              </li>
            ))}
          </ul>

          <div className="pt-4 border-t border-white/10 flex items-center justify-between text-lg font-extrabold">
            <span>Total</span>
            <span>{formatEur(cart.totalPriceCents)}</span>
          </div>
        </div>

        {error && <p className="text-sm text-red-400">{error}</p>}

        <div className="flex justify-end gap-3">
          <Button
            className="px-5"
            variant="secondary"
            onClick={() => navigate("/checkout")}
            disabled={isPaying}
          >
            Back to cart
          </Button>
          <Button
            className="px-10"
            variant="primary"
            onClick={handlePayNow}
            disabled={isPaying}
          >
            {isPaying ? "Processing payment..." : "Pay now"}
          </Button>
        </div>
      </div>
    );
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
                <Button href="/checkout/payment" className="w-full">
                  Proceed to checkout
                </Button>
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
          <Button href={"/"} className="mt-4 px-16">
            Shop now
          </Button>
        </div>
      )}
    </div>
  );
};

export default CheckoutPage;
