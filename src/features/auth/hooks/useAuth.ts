import { useQueryClient } from '@tanstack/react-query';
import type { Session, User } from '@supabase/supabase-js';
import { useCallback, useEffect, useState } from 'react';
import { fetchSession, signOutCurrentUser, subscribeAuthState } from '@/features/auth/api/authApi';
import { mapAuthError } from '@/features/auth/types/authTypes';
import { useChatStore } from '@/features/chat/hooks/useChatStore';
import { useCryptoRuntimeStore } from '@/features/crypto/hooks/useCryptoIdentity';
import { clearIdentityKey } from '@/lib/crypto/keyStore';
import { supabase } from '@/lib/supabase';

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
  const clearUnlocked = useCryptoRuntimeStore((s) => s.clearUnlocked);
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
      if (nextSession?.access_token) {
        void supabase.realtime.setAuth(nextSession.access_token);
      }
      setError(null);
      setIsLoading(false);
      if (!nextSession) {
        clearUnlocked();
        useChatStore.getState().resetChatSession();
        queryClient.clear();
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [clearUnlocked, queryClient, reloadTick]);

  const retry = useCallback(() => {
    setIsLoading(true);
    setError(null);
    setReloadTick((prev) => prev + 1);
  }, []);

  const signOut = useCallback(async () => {
    const uid = session?.user.id;
    await clearIdentityKey(uid);
    clearUnlocked();
    useChatStore.getState().resetChatSession();
    await signOutCurrentUser();
    queryClient.clear();
  }, [clearUnlocked, queryClient, session?.user.id]);

  return {
    session,
    user: session?.user ?? null,
    isLoading,
    error,
    retry,
    signOut,
  };
}
