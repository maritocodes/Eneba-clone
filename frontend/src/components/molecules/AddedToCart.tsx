import { useEffect, useRef, useState } from "react";
import AddedCartIcon from "../../assets/addedCart.svg?react";
import type { CartItem } from "../../types/api";
import Button from "../atoms/Button";

const AddedToCart = () => {
  const [isOpen, setIsOpen] = useState(true);
  const containerRef = useRef<HTMLDivElement>(null);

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
    <div ref={containerRef} className="">
      {isOpen && (
        <>
          <div
            aria-hidden="true"
            onClick={() => setIsOpen(false)}
            className="fixed inset-0 z-60 bg-black/50 transition-opacity duration-150 ease-in-out"
          />

          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center justify-center z-100 w-full max-w-125 p-10 text-center bg-main">
            <AddedCartIcon className="mb-5" />

            <span className="text-white font-extrabold mb-1.25">Added to Cart</span>

            <span className="text-white/60">
              You have{" "}
              <strong className="text-white font-extrabold">4 items</strong> in
              your cart
            </span>

            <div className="inline-flex gap-2.5 w-full mt-7.5">
              <Button className="w-full" onClick={() => setIsOpen(false)}>
                Continue shopping
              </Button>
              <Button className="w-full" variant="secondary" href="/cart">
                View cart
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default AddedToCart;
