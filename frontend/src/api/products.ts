import { apiRequest } from "./client";
import type { ProductCardData, ProductFiltersResponse } from "../types/api";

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