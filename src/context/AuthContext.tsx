import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import * as SecureStore from "expo-secure-store";
import * as api from "../api/client";
import type { Session, User } from "../api/types";

const TOKEN_KEY = "kyc_session";

type AuthContextValue = {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (
    email: string,
    password: string,
    fullName: string,
  ) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

async function loadStoredSession(): Promise<Session | null> {
  try {
    const raw = await SecureStore.getItemAsync(TOKEN_KEY);
    if (!raw) return null;
    const session = JSON.parse(raw) as Session;
    if (!session.accessToken || !session.refreshToken) return null;
    return session;
  } catch {
    return null;
  }
}

async function saveSession(session: Session | null) {
  if (session) {
    await SecureStore.setItemAsync(TOKEN_KEY, JSON.stringify(session));
    api.setAccessToken(session.accessToken);
  } else {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
    api.setAccessToken(null);
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const applySession = useCallback(async (session: Session) => {
    await saveSession(session);
    const me = await api.getMe();
    setUser(me);
  }, []);

  const refreshUser = useCallback(async () => {
    const session = await loadStoredSession();
    if (!session) {
      setUser(null);
      return;
    }
    api.setAccessToken(session.accessToken);
    try {
      const me = await api.getMe();
      setUser(me);
    } catch {
      try {
        const newSession = await api.refresh(session.refreshToken);
        await applySession(newSession);
      } catch {
        await saveSession(null);
        setUser(null);
      }
    }
  }, [applySession]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const session = await loadStoredSession();
      if (cancelled) return;
      if (!session) {
        setIsLoading(false);
        return;
      }
      api.setAccessToken(session.accessToken);
      try {
        const me = await api.getMe();
        if (!cancelled) setUser(me);
      } catch {
        try {
          const newSession = await api.refresh(session.refreshToken);
          if (!cancelled) await applySession(newSession);
        } catch {
          if (!cancelled) {
            await saveSession(null);
            setUser(null);
          }
        }
      }
      if (!cancelled) setIsLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [applySession]);

  const login = useCallback(
    async (email: string, password: string) => {
      const session = await api.login(email, password);
      await applySession(session);
    },
    [applySession],
  );

  const register = useCallback(
    async (email: string, password: string, fullName: string) => {
      const session = await api.register(email, password, fullName);
      await applySession(session);
    },
    [applySession],
  );

  const logout = useCallback(async () => {
    await saveSession(null);
    setUser(null);
  }, []);

  const value: AuthContextValue = {
    user,
    isLoading,
    isAuthenticated: !!user,
    login,
    register,
    logout,
    refreshUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
