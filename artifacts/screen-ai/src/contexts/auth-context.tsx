import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { setAuthTokenGetter } from "@workspace/api-client-react";

interface AuthContextValue {
  accessKey: string | null;
  isValidating: boolean;
  isAuthenticated: boolean;
  login: (key: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const STORAGE_KEY = "screen-ai-access-key";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [accessKey, setAccessKey] = useState<string | null>(null);
  const [isValidating, setIsValidating] = useState(true);

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      validateAndSet(stored, true);
    } else {
      setIsValidating(false);
    }
  }, []);

  const validateAndSet = async (key: string, silent = false) => {
    if (!silent) setIsValidating(true);
    try {
      const res = await fetch("/api/auth/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key }),
      });
      const data = await res.json() as { valid: boolean; reason?: string };
      if (data.valid) {
        setAccessKey(key);
        localStorage.setItem(STORAGE_KEY, key);
        setAuthTokenGetter(() => key);
        return { success: true };
      } else {
        localStorage.removeItem(STORAGE_KEY);
        setAccessKey(null);
        setAuthTokenGetter(null);
        return { success: false, error: data.reason === "expired" ? "Key has expired" : "Invalid key" };
      }
    } catch {
      return { success: false, error: "Could not connect to server" };
    } finally {
      setIsValidating(false);
    }
  };

  const login = useCallback(async (key: string) => {
    return validateAndSet(key);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setAccessKey(null);
    setAuthTokenGetter(null);
  }, []);

  return (
    <AuthContext.Provider value={{ accessKey, isValidating, isAuthenticated: !!accessKey, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
