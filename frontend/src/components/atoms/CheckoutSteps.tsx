import { Link } from "react-router-dom";

interface CheckoutStepsProps {
  step: number;
}

const CheckoutSteps = ({ step }: CheckoutStepsProps) => {
  return (
    <ul className="flex -m-y-1.25 mx-10 flex-1 text-xs w-full gap-2.5">
      <li className={`${step >= 1 ? "text-accent" : ""} w-auto`}>
        <Link
          className="inline-flex gap-2.5 w-full items-center"
          to="/checkout"
        >
          <span
            className={`flex size-6 items-center justify-center rounded-full font-semibold ${
              step >= 1 ? "bg-accent text-white" : "bg-white/20 text-main-dark/70"
            }`}
          >
            1
          </span>
          <span>Cart</span>
        </Link>
      </li>
      <li className={`${step < 2 ? "text-white/40" : "text-accent"} w-full`}>
        <Link
          className="inline-flex gap-2.5 w-full items-center"
          to="/checkout/payment"
        >
          <div className="w-full border-b h-0"></div>
          <span className={`flex size-6 shrink-0 items-center justify-center rounded-full font-semibold ${
              step >= 2 ? "bg-accent text-white" : "bg-white/40 text-main-dark/70"
            }`}>2</span>
          <span>Payment</span>
        </Link>
      </li>
      <li className={`${step < 3 ? "text-white/20" : "text-accent"} w-full`}>
        <div className="inline-flex gap-2.5 w-full items-center">
          <div className="w-full border-b h-0 text-white/40"></div>
          <span className={`flex size-6 shrink-0 items-center justify-center rounded-full font-semibold ${
              step >= 3 ? "bg-accent text-white" : "bg-white/20 text-main-dark/70"
            }`}>3</span>
          <span className=" whitespace-nowrap">Get your product</span>
        </div>
      </li>
    </ul>
  );
};
export default CheckoutSteps;
