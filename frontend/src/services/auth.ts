import { apiRequest } from "@/lib/api-client";
import {
  AuthPayload,
  AuthResponse,
  UsageListResponse,
  UserProfile,
} from "@/types/contracts";

export async function register(payload: AuthPayload): Promise<AuthResponse> {
  return apiRequest<AuthResponse>("/api/v1/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function login(payload: AuthPayload): Promise<AuthResponse> {
  return apiRequest<AuthResponse>("/api/v1/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function fetchCurrentUser(token: string): Promise<UserProfile> {
  return apiRequest<UserProfile>("/api/v1/users/me", { method: "GET" }, token);
}

export async function fetchUsage(token: string): Promise<UsageListResponse> {
  return apiRequest<UsageListResponse>("/api/v1/users/me/usage", { method: "GET" }, token);
}
