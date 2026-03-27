import { env } from "@/config/env";
import type { Locale } from "@/types/marketing";

export interface ApiFetchOptions extends Omit<RequestInit, "headers"> {
  next?: {
    revalidate?: number;
    tags?: string[];
  };
}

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
  fetchOptions?: ApiFetchOptions,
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
    /**
     * 默认继续保持实时请求，避免认证、额度、执行态等接口误读到缓存。
     *
     * 某些天然稳定的公共目录接口会通过 `fetchOptions` 显式覆盖成可缓存策略，
     * 从而把性能优化收敛在调用方，而不是偷偷影响整个请求层。
     */
    cache: "no-store",
    ...fetchOptions,
    ...options,
    headers,
  });

  if (!response.ok) {
    const text = await response.text();
    throw new ApiError(text || "Request failed", response.status);
  }

  return (await response.json()) as T;
}
