import { apiRequest } from "./client";
import type { Cart, CartItem, HydratedOffer } from "../types/api";

export interface GuestCartItemInput {
  offerId: string;
  quantity: number;
}

interface HydrateOffersResponse {
  offers: HydratedOffer[];
}

export function getCart(signal?: AbortSignal): Promise<Cart> {
  return apiRequest<Cart>("/cart", {
    method: "GET",
    signal,
    credentials: "omit",
  });
}

export function addCartItem(
  offerId: string,
  quantity = 1,
  signal?: AbortSignal,
): Promise<Cart> {
  return apiRequest<Cart>("/cart/items", {
    method: "POST",
    body: JSON.stringify({ offerId, quantity }),
    signal,
    credentials: "omit",
  });
}

export function updateCartItem(
  offerId: string,
  quantity: number,
  signal?: AbortSignal,
): Promise<Cart> {
  return apiRequest<Cart>(`/cart/items/${encodeURIComponent(offerId)}`, {
    method: "PATCH",
    body: JSON.stringify({ quantity }),
    signal,
    credentials: "omit",
  });
}

export function removeCartItem(
  offerId: string,
  signal?: AbortSignal,
): Promise<Cart> {
  return apiRequest<Cart>(`/cart/items/${encodeURIComponent(offerId)}`, {
    method: "DELETE",
    signal,
    credentials: "omit",
  });
}

export function mergeCart(
  items: GuestCartItemInput[],
  signal?: AbortSignal,
): Promise<Cart> {
  return apiRequest<Cart>("/cart/merge", {
    method: "POST",
    body: JSON.stringify({ items }),
    signal,
    credentials: "omit",
  });
}

export async function hydrateOffers(
  offerIds: string[],
  signal?: AbortSignal,
): Promise<HydratedOffer[]> {
  const uniqueIds = Array.from(
    new Set(offerIds.map((id) => id.trim()).filter(Boolean)),
  );
  if (uniqueIds.length === 0) {
    return [];
  }

  const params = new URLSearchParams({ ids: uniqueIds.join(",") });
  const data = await apiRequest<HydrateOffersResponse>(
    `/offers?${params.toString()}`,
    {
      method: "GET",
      signal,
      skipAuth: true,
      credentials: "omit",
    },
  );

  return data.offers ?? [];
}

/**
 * Builds a client-side Cart view from unsigned/guest { offerId, quantity } entries
 * using hydrated offer data from GET /api/v1/offers.
 */
export function buildGuestCart(
  guestItems: GuestCartItemInput[],
  hydratedOffers: HydratedOffer[],
): Cart {
  const offerMap = new Map<string, HydratedOffer>(
    hydratedOffers.map((o) => [o.offerId, o]),
  );

  const items: CartItem[] = [];
  let itemCount = 0;
  let totalPriceCents = 0;

  for (const entry of guestItems) {
    const offer = offerMap.get(entry.offerId);
    if (!offer || entry.quantity < 1) continue;

    const quantity = Math.min(10, Math.floor(entry.quantity));
    const lineTotalCents = offer.unitPriceCents * quantity;

    items.push({
      offerId: offer.offerId,
      quantity,
      unitPriceCents: offer.unitPriceCents,
      lineTotalCents,
      sellerName: offer.sellerName,
      sellerRating: offer.sellerRating,
      product: offer.product,
    });

    itemCount += quantity;
    totalPriceCents += lineTotalCents;
  }

  return {
    items,
    itemCount,
    totalPriceCents,
  };
}