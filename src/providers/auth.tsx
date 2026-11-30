import { useQueryClient } from '@tanstack/react-query';
import { createContext, use, useCallback, useEffect, useState, type ReactNode } from 'react';

import { api, loadApiUrl, setToken, setUnauthorizedHandler } from '@/lib/api';
import { storage } from '@/lib/storage';
import type { LoginPayload, Permission, User } from '@/lib/types';

const TOKEN_KEY = 'galangan.token';
const USER_KEY = 'galangan.user';

type AuthContextValue = {
  isLoading: boolean;
  user: User | null;
  can: (permission: Permission) => boolean;
  signIn: (payload: LoginPayload) => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [isLoading, setLoading] = useState(true);
  const [user, setUser] = useState<User | null>(null);

  const clearSession = useCallback(async () => {
    setToken(null);
    setUser(null);
    queryClient.clear();
    await Promise.all([storage.remove(TOKEN_KEY), storage.remove(USER_KEY)]);
  }, [queryClient]);

  useEffect(() => {
    setUnauthorizedHandler(() => void clearSession());
    return () => setUnauthorizedHandler(null);
  }, [clearSession]);

  // Restore the session. The cached profile lets the app open while offline.
  useEffect(() => {
    let active = true;

    async function restore() {
      try {
        // The server address must be in place before the first request.
        await loadApiUrl();
        const [token, cached] = await Promise.all([storage.get(TOKEN_KEY), storage.get(USER_KEY)]);
        if (!token || !cached || !active) return;
        setToken(token);
        setUser(JSON.parse(cached));

        // Refresh permissions in the background; a 401 signs the user out.
        api
          .me()
          .then((fresh) => {
            if (!active) return;
            setUser(fresh);
            return storage.set(USER_KEY, JSON.stringify(fresh));
          })
          .catch(() => {});
      } catch {
        // An unreadable store just means signing in again.
      } finally {
        if (active) setLoading(false);
      }
    }

    void restore();
    return () => {
      active = false;
    };
  }, []);

  const signIn = useCallback(
    async (payload: LoginPayload) => {
      const result = await api.login(payload);
      queryClient.clear();
      setToken(result.token);
      await Promise.all([
        storage.set(TOKEN_KEY, result.token),
        storage.set(USER_KEY, JSON.stringify(result.user)),
      ]);
      setUser(result.user);
    },
    [queryClient],
  );

  const signOut = useCallback(async () => {
    // Best effort and not awaited, so a slow or offline server never delays signing out.
    // The request reads the token and server address before clearSession changes them.
    void api.logout().catch(() => {});
    await clearSession();
  }, [clearSession]);

  const can = (permission: Permission) => user?.permissions.includes(permission) ?? false;

  return <AuthContext value={{ isLoading, user, can, signIn, signOut }}>{children}</AuthContext>;
}

export function useAuth() {
  const value = use(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}
