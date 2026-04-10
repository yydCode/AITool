import { apiRequest } from "@/lib/api-client";
import {
  AuthPayload,
  AuthResponse,
  LogoutRequest,
  RefreshTokenRequest,
  UsageListResponse,
  UserProfile,
} from "@/types/contracts";
import type { Locale } from "@/types/marketing";

export async function register(payload: AuthPayload, locale: Locale): Promise<AuthResponse> {
  return apiRequest<AuthResponse>("/api/v1/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
  }, undefined, locale);
}

export async function login(payload: AuthPayload, locale: Locale): Promise<AuthResponse> {
  return apiRequest<AuthResponse>("/api/v1/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  }, undefined, locale);
}

export async function fetchCurrentUser(token: string, locale: Locale): Promise<UserProfile> {
  return apiRequest<UserProfile>("/api/v1/users/me", { method: "GET" }, token, locale);
}

export async function fetchUsage(token: string, locale: Locale): Promise<UsageListResponse> {
  return apiRequest<UsageListResponse>("/api/v1/users/me/usage", { method: "GET" }, token, locale);
}

export async function refreshToken(payload: RefreshTokenRequest, locale: Locale): Promise<AuthResponse> {
  return apiRequest<AuthResponse>(
    "/api/v1/auth/refresh",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    undefined,
    locale,
  );
}

export async function logout(payload: LogoutRequest, token: string, locale: Locale): Promise<{ ok: boolean }> {
  return apiRequest<{ ok: boolean }>(
    "/api/v1/auth/logout",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    token,
    locale,
  );
}
