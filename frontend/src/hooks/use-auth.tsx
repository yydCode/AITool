"use client";

import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";

import {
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

interface AuthContextValue {
  token: string | null;
  user: UserProfile | null;
  loading: boolean;
  login: (payload: AuthPayload) => Promise<void>;
  register: (payload: AuthPayload) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => getStoredToken());
  const [user, setUser] = useState<UserProfile | null>(() => getStoredUser());
  const [loading] = useState(false);

  const login = useCallback(async (payload: AuthPayload) => {
    const response = await loginRequest(payload);
    setToken(response.access_token);
    setUser(response.user);
    setStoredAuth(response.access_token, response.user);
  }, []);

  const register = useCallback(async (payload: AuthPayload) => {
    const response = await registerRequest(payload);
    setToken(response.access_token);
    setUser(response.user);
    setStoredAuth(response.access_token, response.user);
  }, []);

  const logout = useCallback(() => {
    clearStoredAuth();
    setToken(null);
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    const currentToken = getStoredToken();
    if (!currentToken) {
      return;
    }
    const currentUser = await fetchCurrentUser(currentToken);
    setUser(currentUser);
    setStoredAuth(currentToken, currentUser);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ token, user, loading, login, register, logout, refreshUser }),
    [token, user, loading, login, register, logout, refreshUser],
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
