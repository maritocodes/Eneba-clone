import { apiRequest } from "./client";
import type { HomepageResponse } from "../types/api";

export function getHomepage(signal?: AbortSignal): Promise<HomepageResponse> {
  return apiRequest<HomepageResponse>("/homepage", {
    method: "GET",
    signal,
    skipAuth: true,
  });
}