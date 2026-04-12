"use client";

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
} from "react";

import {
  ADMIN_AUTH_STORAGE_EVENT,
  clearStoredAdminAuth,
  getStoredAdminProfile,
  getStoredAdminRefreshToken,
  getStoredAdminToken,
  setStoredAdminAuth,
} from "@/lib/admin-auth-storage";
import { adminLogin, adminLogout, fetchAdminSession } from "@/services/admin-auth";
import type { AdminLoginPayload, AdminProfileDTO } from "@/types/admin-auth";
import type { Locale } from "@/types/marketing";

interface AdminAuthContextValue {
  token: string | null;
  refreshToken: string | null;
  profile: AdminProfileDTO | null;
  loading: boolean;
  login: (payload: AdminLoginPayload) => Promise<void>;
  logout: () => void;
  refreshProfile: () => Promise<void>;
}

interface AdminAuthSnapshot {
  token: string | null;
  refreshToken: string | null;
  profile: AdminProfileDTO | null;
  profileKey: string | null;
}

const EMPTY_ADMIN_AUTH_SNAPSHOT: AdminAuthSnapshot = {
  token: null,
  refreshToken: null,
  profile: null,
  profileKey: null,
};

let cachedAdminAuthSnapshot = EMPTY_ADMIN_AUTH_SNAPSHOT;

const AdminAuthContext = createContext<AdminAuthContextValue | null>(null);

function subscribeToHydration() {
  return () => undefined;
}

function subscribeToAdminAuthSnapshot(onStoreChange: () => void) {
  if (typeof window === "undefined") {
    return () => undefined;
  }

  const handler = () => onStoreChange();
  window.addEventListener("storage", handler);
  window.addEventListener(ADMIN_AUTH_STORAGE_EVENT, handler);

  return () => {
    window.removeEventListener("storage", handler);
    window.removeEventListener(ADMIN_AUTH_STORAGE_EVENT, handler);
  };
}

function getAdminAuthSnapshot(): AdminAuthSnapshot {
  const token = getStoredAdminToken();
  const refreshToken = getStoredAdminRefreshToken();
  const profile = getStoredAdminProfile();
  const profileKey = profile ? JSON.stringify(profile) : null;

  if (
    cachedAdminAuthSnapshot.token === token &&
    cachedAdminAuthSnapshot.refreshToken === refreshToken &&
    cachedAdminAuthSnapshot.profileKey === profileKey
  ) {
    return cachedAdminAuthSnapshot;
  }

  cachedAdminAuthSnapshot = {
    token,
    refreshToken,
    profile,
    profileKey,
  };
  return cachedAdminAuthSnapshot;
}

export function AdminAuthProvider({ children, locale }: { children: ReactNode; locale: Locale }) {
  const hydrated = useSyncExternalStore(subscribeToHydration, () => true, () => false);
  const snapshot = useSyncExternalStore(
    subscribeToAdminAuthSnapshot,
    getAdminAuthSnapshot,
    () => EMPTY_ADMIN_AUTH_SNAPSHOT,
  );

  const login = useCallback(
    async (payload: AdminLoginPayload) => {
      const response = await adminLogin(payload, locale);
      setStoredAdminAuth(response.access_token, response.refresh_token, response.profile);
    },
    [locale],
  );

  const logout = useCallback(() => {
    const currentToken = getStoredAdminToken();
    const currentRefreshToken = getStoredAdminRefreshToken();
    if (currentToken && currentRefreshToken) {
      void adminLogout({ refresh_token: currentRefreshToken }, currentToken, locale).catch(() => undefined);
    }
    clearStoredAdminAuth();
  }, [locale]);

  const refreshProfile = useCallback(async () => {
    const currentToken = getStoredAdminToken();
    const currentRefreshToken = getStoredAdminRefreshToken();
    if (!currentToken || !currentRefreshToken) {
      clearStoredAdminAuth();
      return;
    }

    try {
      const response = await fetchAdminSession(currentToken, locale);
      setStoredAdminAuth(currentToken, currentRefreshToken, response.profile);
    } catch {
      clearStoredAdminAuth();
      throw new Error("failed to refresh admin profile");
    }
  }, [locale]);

  const value = useMemo<AdminAuthContextValue>(
    () => ({
      token: snapshot.token,
      refreshToken: snapshot.refreshToken,
      profile: snapshot.profile,
      loading: !hydrated,
      login,
      logout,
      refreshProfile,
    }),
    [snapshot.token, snapshot.refreshToken, snapshot.profile, hydrated, login, logout, refreshProfile],
  );

  return <AdminAuthContext.Provider value={value}>{children}</AdminAuthContext.Provider>;
}

export function useAdminAuth(): AdminAuthContextValue {
  const context = useContext(AdminAuthContext);
  if (!context) {
    throw new Error("useAdminAuth must be used within AdminAuthProvider");
  }
  return context;
}
