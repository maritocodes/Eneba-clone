import { apiRequest } from "./client";
import type { OrderDetail } from "../types/api";

interface OrderResponse {
  order: OrderDetail;
}

export async function createOrder(
  paymentMethod = "simulated",
  signal?: AbortSignal,
): Promise<OrderDetail> {
  const data = await apiRequest<OrderResponse>("/checkout", {
    method: "POST",
    body: JSON.stringify({ paymentMethod }),
    signal,
    credentials: "omit",
  });
  return data.order;
}

export async function getOrderById(
  orderId: string,
  signal?: AbortSignal,
): Promise<OrderDetail> {
  const data = await apiRequest<OrderResponse>(
    `/orders/${encodeURIComponent(orderId)}`,
    {
      method: "GET",
      signal,
      credentials: "omit",
    },
  );
  return data.order;
}