import { createContext, useContext, type ReactNode } from "react";
import { useAuth } from "./AuthContext";
import { useCart, type UseCartResult } from "../hooks/useCart";
import AddedToCart from "../components/molecules/AddedToCart"; // adjust path if needed

const CartContext = createContext<UseCartResult | null>(null);

export const CartProvider = ({ children }: { children: ReactNode }) => {
  const { isAuthenticated } = useAuth();
  const cartState = useCart({ isAuthenticated });

  return (
    <CartContext.Provider value={cartState}>
      {children}
      <AddedToCart
        cart={cartState.cart}
        isOpen={cartState.isAddedModalOpen}
        onClose={cartState.closeAddedModal}
      />
    </CartContext.Provider>
  );
};

export const useCartContext = (): UseCartResult => {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCartContext must be used inside a CartProvider");
  }
  return ctx;
};