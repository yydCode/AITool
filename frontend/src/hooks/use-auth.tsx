"use client";

import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
} from "react";

import {
  AUTH_STORAGE_EVENT,
  clearStoredAuth,
  getStoredRefreshToken,
  getStoredToken,
  getStoredUser,
  setStoredAuth,
} from "@/lib/auth-storage";
import {
  fetchCurrentUser,
  login as loginRequest,
  logout as logoutRequest,
  register as registerRequest,
} from "@/services/auth";
import { AuthPayload, UserProfile } from "@/types/contracts";
import type { Locale } from "@/types/marketing";

interface AuthContextValue {
  token: string | null;
  refreshToken: string | null;
  user: UserProfile | null;
  loading: boolean;
  login: (payload: AuthPayload) => Promise<void>;
  register: (payload: AuthPayload) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

interface AuthSnapshot {
  token: string | null;
  refreshToken: string | null;
  user: UserProfile | null;
  userKey: string | null;
}

const EMPTY_AUTH_SNAPSHOT: AuthSnapshot = {
  token: null,
  refreshToken: null,
  user: null,
  userKey: null,
};

let cachedAuthSnapshot = EMPTY_AUTH_SNAPSHOT;

const AuthContext = createContext<AuthContextValue | null>(null);

function subscribeToHydration() {
  return () => undefined;
}

function subscribeToAuthSnapshot(onStoreChange: () => void) {
  if (typeof window === "undefined") {
    return () => undefined;
  }

  const handler = () => onStoreChange();
  window.addEventListener("storage", handler);
  window.addEventListener(AUTH_STORAGE_EVENT, handler);

  return () => {
    window.removeEventListener("storage", handler);
    window.removeEventListener(AUTH_STORAGE_EVENT, handler);
  };
}

function getAuthSnapshot(): AuthSnapshot {
  const token = getStoredToken();
  const refreshToken = getStoredRefreshToken();
  const user = getStoredUser();
  const userKey = user ? JSON.stringify(user) : null;

  if (
    cachedAuthSnapshot.token === token &&
    cachedAuthSnapshot.refreshToken === refreshToken &&
    cachedAuthSnapshot.userKey === userKey
  ) {
    return cachedAuthSnapshot;
  }

  cachedAuthSnapshot = {
    token,
    refreshToken,
    user,
    userKey,
  };
  return cachedAuthSnapshot;
}

export function AuthProvider({ children, locale }: { children: ReactNode; locale: Locale }) {
  const hydrated = useSyncExternalStore(subscribeToHydration, () => true, () => false);
  const snapshot = useSyncExternalStore(subscribeToAuthSnapshot, getAuthSnapshot, () => EMPTY_AUTH_SNAPSHOT);

  const login = useCallback(async (payload: AuthPayload) => {
    const response = await loginRequest(payload, locale);
    setStoredAuth(response.access_token, response.refresh_token, response.user);
  }, [locale]);

  const register = useCallback(async (payload: AuthPayload) => {
    const response = await registerRequest(payload, locale);
    setStoredAuth(response.access_token, response.refresh_token, response.user);
  }, [locale]);

  const logout = useCallback(() => {
    const currentToken = getStoredToken();
    const currentRefreshToken = getStoredRefreshToken();
    if (currentToken && currentRefreshToken) {
      void logoutRequest({ refresh_token: currentRefreshToken }, currentToken, locale).catch(() => undefined);
    }
    clearStoredAuth();
  }, [locale]);

  const refreshUser = useCallback(async () => {
    const currentToken = getStoredToken();
    if (!currentToken) {
      clearStoredAuth();
      return;
    }

    try {
      const currentUser = await fetchCurrentUser(currentToken, locale);
      const currentRefreshToken = getStoredRefreshToken();
      if (!currentRefreshToken) {
        clearStoredAuth();
        return;
      }
      setStoredAuth(currentToken, currentRefreshToken, currentUser);
    } catch {
      clearStoredAuth();
      throw new Error("failed to refresh auth user");
    }
  }, [locale]);

  const value = useMemo<AuthContextValue>(
    () => ({
      token: snapshot.token,
      refreshToken: snapshot.refreshToken,
      user: snapshot.user,
      loading: !hydrated,
      login,
      register,
      logout,
      refreshUser,
    }),
    [snapshot.token, snapshot.refreshToken, snapshot.user, hydrated, login, register, logout, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}

export function useOptionalAuth(): AuthContextValue | null {
  return useContext(AuthContext);
}
