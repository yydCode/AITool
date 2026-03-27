import { env } from "@/config/env";
import type { Locale } from "@/types/marketing";

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

function getApiBaseUrl(): string {
  if (typeof window === "undefined") {
    return env.internalApiBaseUrl;
  }

  return env.apiBaseUrl;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  token?: string,
  locale?: Locale,
): Promise<T> {
  const apiBaseUrl = getApiBaseUrl();
  const headers = new Headers(options.headers ?? {});
  headers.set("Content-Type", "application/json");
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  if (locale) {
    headers.set("X-Locale", locale);
    headers.set("Accept-Language", locale);
  }

  const response = await fetch(`${apiBaseUrl}${path}`, {
    ...options,
    headers,
    cache: "no-store",
  });

  if (!response.ok) {
    const text = await response.text();
    throw new ApiError(text || "Request failed", response.status);
  }

  return (await response.json()) as T;
}
