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
  getStoredToken,
  getStoredUser,
  setStoredAuth,
} from "@/lib/auth-storage";
import {
  fetchCurrentUser,
  login as loginRequest,
  register as registerRequest,
} from "@/services/auth";
import { AuthPayload, UserProfile } from "@/types/contracts";
import type { Locale } from "@/types/marketing";

interface AuthContextValue {
  token: string | null;
  user: UserProfile | null;
  loading: boolean;
  login: (payload: AuthPayload) => Promise<void>;
  register: (payload: AuthPayload) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

interface AuthSnapshot {
  token: string | null;
  user: UserProfile | null;
  userKey: string | null;
}

const EMPTY_AUTH_SNAPSHOT: AuthSnapshot = {
  token: null,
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
  const user = getStoredUser();
  const userKey = user ? JSON.stringify(user) : null;

  if (cachedAuthSnapshot.token === token && cachedAuthSnapshot.userKey === userKey) {
    return cachedAuthSnapshot;
  }

  cachedAuthSnapshot = {
    token,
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
    setStoredAuth(response.access_token, response.user);
  }, [locale]);

  const register = useCallback(async (payload: AuthPayload) => {
    const response = await registerRequest(payload, locale);
    setStoredAuth(response.access_token, response.user);
  }, [locale]);

  const logout = useCallback(() => {
    clearStoredAuth();
  }, []);

  const refreshUser = useCallback(async () => {
    const currentToken = getStoredToken();
    if (!currentToken) {
      clearStoredAuth();
      return;
    }

    try {
      const currentUser = await fetchCurrentUser(currentToken, locale);
      setStoredAuth(currentToken, currentUser);
    } catch {
      clearStoredAuth();
      throw new Error("failed to refresh auth user");
    }
  }, [locale]);

  const value = useMemo<AuthContextValue>(
    () => ({
      token: snapshot.token,
      user: snapshot.user,
      loading: !hydrated,
      login,
      register,
      logout,
      refreshUser,
    }),
    [snapshot.token, snapshot.user, hydrated, login, register, logout, refreshUser],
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
