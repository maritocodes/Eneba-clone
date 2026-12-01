import { apiRequest } from "./client";
import type { Offer, ProductCardData, ProductFiltersResponse } from "../types/api";

export interface ProductsListResponse {
  items: ProductCardData[];
  pagination: {
    page: number;
    limit: number;
    totalItems: number;
    totalPages: number;
  };
}

export function getProducts(
  queryString: string,
  signal?: AbortSignal,
): Promise<ProductsListResponse> {
  const qs = queryString.startsWith("?") ? queryString : `?${queryString}`;
  return apiRequest<ProductsListResponse>(`/products${qs}`, {
    method: "GET",
    signal,
    skipAuth: true,
    credentials: "omit",
  });
}

export function getProductFilters(
  searchQuery?: string,
  signal?: AbortSignal,
): Promise<ProductFiltersResponse> {
  const params = new URLSearchParams();
  const trimmed = searchQuery?.trim();
  if (trimmed) {
    params.set("q", trimmed);
  }
  const suffix = params.toString() ? `?${params.toString()}` : "";

  return apiRequest<ProductFiltersResponse>(`/products/filters${suffix}`, {
    method: "GET",
    signal,
    skipAuth: true,
    credentials: "omit",
  });
}

export interface ProductDetailData extends ProductCardData {
  description: string;
}

export interface ProductDetailResponse {
  product: ProductDetailData;
  offers: Offer[];
}

export function getProductBySlug(
  slug: string,
  signal?: AbortSignal,
): Promise<ProductDetailResponse> {
  return apiRequest<ProductDetailResponse>(
    `/products/${encodeURIComponent(slug)}`,
    {
      method: "GET",
      signal,
      skipAuth: true,
      credentials: "omit",
    },
  );
}

// ...keep getProducts and getProductFilters below...