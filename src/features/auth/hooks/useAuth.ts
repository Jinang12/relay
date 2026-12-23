import { useQueryClient } from '@tanstack/react-query';
import type { Session, User } from '@supabase/supabase-js';
import { useCallback, useEffect, useState } from 'react';
import { fetchSession, signOutCurrentUser, subscribeAuthState } from '@/features/auth/api/authApi';
import { mapAuthError } from '@/features/auth/types/authTypes';

export interface AuthState {
  session: Session | null;
  user: User | null;
  isLoading: boolean;
  error: string | null;
  retry: () => void;
  signOut: () => Promise<void>;
}

export function useAuth(): AuthState {
  const queryClient = useQueryClient();
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let active = true;

    void fetchSession()
      .then((initialSession) => {
        if (!active) return;
        setSession(initialSession);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(mapAuthError(err));
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    const unsubscribe = subscribeAuthState((_event, nextSession) => {
      if (!active) return;
      setSession(nextSession);
      setError(null);
      setIsLoading(false);
      if (!nextSession) {
        queryClient.clear();
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [queryClient, reloadTick]);

  const retry = useCallback(() => {
    setIsLoading(true);
    setError(null);
    setReloadTick((prev) => prev + 1);
  }, []);

  const signOut = useCallback(async () => {
    await signOutCurrentUser();
    queryClient.clear();
  }, [queryClient]);

  return {
    session,
    user: session?.user ?? null,
    isLoading,
    error,
    retry,
    signOut,
  };
}
