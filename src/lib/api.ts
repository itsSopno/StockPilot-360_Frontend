export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api/v1";

export const TOKEN_STORAGE_KEY = "sp360_access_token";
export const REFRESH_STORAGE_KEY = "sp360_refresh_token";
export const THEME_STORAGE_KEY = "sp360_theme";

export interface ApiErrorPayload {
  success?: false;
  error?: {
    code?: string;
    message?: string;
    details?: unknown;
  };
  message?: string;
}

export class ApiClientError extends Error {
  status: number;
  code: string;
  details?: unknown;

  constructor(message: string, status: number, code = "API_ERROR", details?: unknown) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function getAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setTokens(accessToken: string, refreshToken?: string): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(TOKEN_STORAGE_KEY, accessToken);
  if (refreshToken) {
    window.localStorage.setItem(REFRESH_STORAGE_KEY, refreshToken);
  }
}

export function clearTokens(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  window.localStorage.removeItem(REFRESH_STORAGE_KEY);
}

interface RequestOptions extends RequestInit {
  auth?: boolean;
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const { auth = true, headers, body, ...rest } = options;
  const reqHeaders = new Headers(headers);

  if (body !== undefined && !reqHeaders.has("Content-Type")) {
    reqHeaders.set("Content-Type", "application/json");
  }

  if (auth) {
    const token = getAccessToken();
    if (token) {
      reqHeaders.set("Authorization", `Bearer ${token}`);
    }
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...rest,
      headers: reqHeaders,
      body,
      credentials: "include",
    });
  } catch {
    throw new ApiClientError(
      "Could not reach the StockPilot 360 backend API at http://localhost:5000. Make sure the backend server is running.",
      0,
      "NETWORK_ERROR",
    );
  }

  let json: unknown = null;
  const text = await response.text();
  if (text) {
    try {
      json = JSON.parse(text);
    } catch {
      json = null;
    }
  }

  if (!response.ok) {
    const payload = (json ?? {}) as ApiErrorPayload;
    const message =
      payload.error?.message ??
      payload.message ??
      `Request failed with status ${response.status}`;
    const code = payload.error?.code ?? "HTTP_ERROR";
    throw new ApiClientError(message, response.status, code, payload.error?.details);
  }

  return json as T;
}

export function formatMoney(value: string | number | null | undefined, currency = "BDT"): string {
  const num = Number(value ?? 0);
  if (Number.isNaN(num)) return `${currency === "BDT" ? "৳" : `${currency} `}0.00`;
  const formatted = num.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return currency === "BDT" ? `৳${formatted}` : `${currency} ${formatted}`;
}

export function formatQty(value: string | number | null | undefined): string {
  const num = Number(value ?? 0);
  if (Number.isNaN(num)) return "0";
  return num.toLocaleString("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
}

export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}
