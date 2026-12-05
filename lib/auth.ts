
import { CONFIG } from "./config";
import { jwtDecode } from "jwt-decode";

interface TokenPayload {
  sub: number;
  username: string;
  role: "admin" | "customer" | "user";
  exp?: number;
}

export const getAccessToken = (): string | null => {
  if (typeof window === "undefined") return null;

  const token = localStorage.getItem(CONFIG.STORAGE_KEYS.ACCESS_TOKEN);

  if (!token || token === "undefined" || token === "null") {
    return null;
  }

  return token;
};

export const getCurrentUser = (): TokenPayload | null => {
  const token = getAccessToken();

  if (!token) return null;

  try {
    return jwtDecode<TokenPayload>(token);
  } catch {
    return null;
  }
};

export const getUserRole = (): string | null => {
  return getCurrentUser()?.role ?? null;
};

export const setTokens = (
  accessToken?: string,
  refreshToken?: string
): void => {
  if (typeof window === "undefined") return;

  if (accessToken) {
    localStorage.setItem(CONFIG.STORAGE_KEYS.ACCESS_TOKEN, accessToken);
  } else {
    localStorage.removeItem(CONFIG.STORAGE_KEYS.ACCESS_TOKEN);
  }

  if (refreshToken) {
    localStorage.setItem(CONFIG.STORAGE_KEYS.REFRESH_TOKEN, refreshToken);
  } else {
    localStorage.removeItem(CONFIG.STORAGE_KEYS.REFRESH_TOKEN);
  }
};

export const clearTokens = (): void => {
  if (typeof window === "undefined") return;

  localStorage.removeItem(CONFIG.STORAGE_KEYS.ACCESS_TOKEN);
  localStorage.removeItem(CONFIG.STORAGE_KEYS.REFRESH_TOKEN);
};

export const isAuthenticated = (): boolean => {
  return !!getAccessToken();
};