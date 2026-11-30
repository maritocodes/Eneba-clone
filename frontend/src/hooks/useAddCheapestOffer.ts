import { useCallback, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiRequest } from "../api/client";
import type { Offer, ProductCardData } from "../types/api";

interface ProductDetailResponse {
  offers: Offer[];
}

export function useAddCheapestOffer(
  addItem: (offerId: string, quantity?: number) => Promise<void>,
) {
  const navigate = useNavigate();
  const [addingProductId, setAddingProductId] = useState<string | null>(null);

  const addCheapestOffer = useCallback(
    async (product: ProductCardData) => {
      setAddingProductId(product.id);
      try {
        let offerId = product.cheapestOfferId ?? null;

        if (!offerId) {
          const detail = await apiRequest<ProductDetailResponse>(
            `/products/${encodeURIComponent(product.slug)}`,
            { method: "GET", skipAuth: true, credentials: "omit" },
          );
          offerId = detail.offers?.[0]?.id ?? null;
        }

        if (!offerId) {
          navigate(`/products/${product.slug}#offers`);
          return;
        }

        await addItem(offerId, 1);
      } finally {
        setAddingProductId(null);
      }
    },
    [addItem, navigate],
  );

  return { addCheapestOffer, addingProductId };
}