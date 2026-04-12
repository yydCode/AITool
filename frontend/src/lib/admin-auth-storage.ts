import type { AdminProfileDTO } from "@/types/admin-auth";

const TOKEN_KEY = "tool_website_admin_token";
const REFRESH_TOKEN_KEY = "tool_website_admin_refresh_token";
const PROFILE_KEY = "tool_website_admin_profile";
export const ADMIN_AUTH_STORAGE_EVENT = "toolwebsite-admin-auth-change";

function notifyAdminAuthStorageChanged(): void {
  if (typeof window === "undefined") {
    return;
  }
  window.dispatchEvent(new Event(ADMIN_AUTH_STORAGE_EVENT));
}

export function getStoredAdminToken(): string | null {
  if (typeof window === "undefined") {
    return null;
  }
  return window.localStorage.getItem(TOKEN_KEY);
}

export function getStoredAdminRefreshToken(): string | null {
  if (typeof window === "undefined") {
    return null;
  }
  return window.localStorage.getItem(REFRESH_TOKEN_KEY);
}

export function setStoredAdminAuth(token: string, refreshToken: string, profile: AdminProfileDTO): void {
  if (typeof window === "undefined") {
    return;
  }
  window.localStorage.setItem(TOKEN_KEY, token);
  window.localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
  window.localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  notifyAdminAuthStorageChanged();
}

export function getStoredAdminProfile(): AdminProfileDTO | null {
  if (typeof window === "undefined") {
    return null;
  }
  const raw = window.localStorage.getItem(PROFILE_KEY);
  if (!raw) {
    return null;
  }
  try {
    return JSON.parse(raw) as AdminProfileDTO;
  } catch {
    return null;
  }
}

export function clearStoredAdminAuth(): void {
  if (typeof window === "undefined") {
    return;
  }
  window.localStorage.removeItem(TOKEN_KEY);
  window.localStorage.removeItem(REFRESH_TOKEN_KEY);
  window.localStorage.removeItem(PROFILE_KEY);
  notifyAdminAuthStorageChanged();
}
