const RAW_API_BASE =
  import.meta.env.VITE_API_URL?.trim() || "http://localhost:8080/api/v1";

export const API_BASE_URL = RAW_API_BASE.replace(/\/+$/, "");

export class ApiError extends Error {
  status: number;
  code?: string;
  details?: unknown;

  constructor(
    message: string,
    status: number,
    code?: string,
    details?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export interface RequestOptions extends Omit<RequestInit, "headers"> {
  headers?: Record<string, string>;
  token?: string | null;
  skipAuth?: boolean;
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const { headers, token, skipAuth = false, body, ...rest } = options;

  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = `${API_BASE_URL}${normalizedPath}`;

  const resolvedToken =
    token !== undefined
      ? token
      : skipAuth
        ? null
        : localStorage.getItem("auth_token");

  const finalHeaders: Record<string, string> = {
    Accept: "application/json",
    ...(body !== undefined && !(body instanceof FormData)
      ? { "Content-Type": "application/json" }
      : {}),
    ...(resolvedToken ? { Authorization: `Bearer ${resolvedToken}` } : {}),
    ...headers,
  };

  const response = await fetch(url, {
    ...rest,
    body,
    headers: finalHeaders,
    credentials: rest.credentials ?? "omit",
  });

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const errObj =
      payload && typeof payload === "object" && "error" in payload
        ? (payload.error as { code?: string; message?: string; details?: unknown })
        : undefined;

    const message =
      errObj?.message ||
      (payload && typeof payload === "object" && "message" in payload
        ? String((payload as { message?: string }).message)
        : `Request failed (${response.status})`);

    throw new ApiError(message, response.status, errObj?.code, errObj?.details);
  }

  return payload as T;
}