import { apiRequest } from "@/lib/api-client";
import type {
  AdminLoginPayload,
  AdminLogoutPayload,
  AdminRefreshPayload,
  AdminSessionDTO,
  AdminSessionStateResponse,
} from "@/types/admin-auth";
import type { Locale } from "@/types/marketing";

export async function adminLogin(payload: AdminLoginPayload, locale: Locale): Promise<AdminSessionDTO> {
  return apiRequest<AdminSessionDTO>(
    "/api/v1/admin-auth/login",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    undefined,
    locale,
  );
}

export async function adminRefresh(payload: AdminRefreshPayload, locale: Locale): Promise<AdminSessionDTO> {
  return apiRequest<AdminSessionDTO>(
    "/api/v1/admin-auth/refresh",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    undefined,
    locale,
  );
}

export async function adminLogout(payload: AdminLogoutPayload, token: string, locale: Locale): Promise<{ ok: boolean }> {
  return apiRequest<{ ok: boolean }>(
    "/api/v1/admin-auth/logout",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    token,
    locale,
  );
}

export async function fetchAdminSession(token: string, locale: Locale): Promise<AdminSessionStateResponse> {
  return apiRequest<AdminSessionStateResponse>("/api/v1/admin-auth/session", { method: "GET" }, token, locale);
}
