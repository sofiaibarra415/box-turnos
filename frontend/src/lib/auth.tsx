"use client";

import { createContext, useCallback, useContext, useMemo, useSyncExternalStore } from "react";
import { api, ApiError, type Session } from "./api";

const KEY = "box-turnos-session";
const listeners = new Set<() => void>();

function readRaw(): string | null {
  return window.localStorage.getItem(KEY);
}

function write(session: Session | null) {
  if (session) {
    window.localStorage.setItem(KEY, JSON.stringify(session));
  } else {
    window.localStorage.removeItem(KEY);
  }
  listeners.forEach((notify) => notify());
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  window.addEventListener("storage", notify);
  return () => {
    listeners.delete(notify);
    window.removeEventListener("storage", notify);
  };
}

type AuthValue = {
  /** False on the server and during the first render, before the browser session is read. */
  ready: boolean;
  session: Session | null;
  login: (email: string, password: string) => Promise<Session>;
  register: (name: string, email: string, password: string) => Promise<Session>;
  logout: () => void;
  /** Calls the API with the session token and signs out if the token is no longer valid. */
  call: <T>(path: string, options?: { method?: string; body?: unknown }) => Promise<T>;
};

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  // undefined on the server, null when signed out, the stored JSON when signed in.
  const raw = useSyncExternalStore<string | null | undefined>(subscribe, readRaw, () => undefined);
  const session = useMemo<Session | null>(() => (raw ? (JSON.parse(raw) as Session) : null), [raw]);

  const login = useCallback(async (email: string, password: string) => {
    const result = await api<Session>("/api/auth/login", { method: "POST", body: { email, password } });
    write(result);
    return result;
  }, []);

  const register = useCallback(async (name: string, email: string, password: string) => {
    const result = await api<Session>("/api/auth/register", { method: "POST", body: { name, email, password } });
    write(result);
    return result;
  }, []);

  const logout = useCallback(() => write(null), []);

  const call = useCallback(
    async <T,>(path: string, options: { method?: string; body?: unknown } = {}) => {
      try {
        return await api<T>(path, { ...options, token: session?.token });
      } catch (error) {
        if (error instanceof ApiError && error.status === 401 && session) {
          write(null);
        }
        throw error;
      }
    },
    [session],
  );

  const value = useMemo(
    () => ({ ready: raw !== undefined, session, login, register, logout, call }),
    [raw, session, login, register, logout, call],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return value;
}
