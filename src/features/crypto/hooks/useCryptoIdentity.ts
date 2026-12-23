import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { create } from 'zustand';
import { fetchMyUserKeys, upsertMyUserKeys } from '@/features/crypto/api/cryptoApi';
import {
  createEncryptedIdentity,
  type EncryptedIdentityPayload,
  type UnlockedIdentity,
  unlockEncryptedIdentity,
} from '@/lib/crypto/identity';
import { clearIdentityKey, loadIdentityKey, saveIdentityKey } from '@/lib/crypto/keyStore';

interface CryptoRuntimeState {
  unlockedUserId: string | null;
  identity: UnlockedIdentity | null;
  setUnlocked: (userId: string, identity: UnlockedIdentity) => void;
  clearUnlocked: () => void;
}

export const useCryptoRuntimeStore = create<CryptoRuntimeState>((set) => ({
  unlockedUserId: null,
  identity: null,
  setUnlocked: (userId, identity) => {
    set({ unlockedUserId: userId, identity });
  },
  clearUnlocked: () => {
    set({ unlockedUserId: null, identity: null });
  },
}));

export function useMyUserKeys(userId: string | null) {
  return useQuery<EncryptedIdentityPayload | null>({
    queryKey: ['user-keys', userId],
    queryFn: () => {
      if (!userId) {
        return Promise.resolve(null);
      }
      return fetchMyUserKeys(userId);
    },
    enabled: userId !== null,
    staleTime: 60_000,
  });
}

export function useHydrateIdentity(userId: string | null): {
  hydrating: boolean;
  identity: UnlockedIdentity | null;
} {
  const unlockedUserId = useCryptoRuntimeStore((s) => s.unlockedUserId);
  const identity = useCryptoRuntimeStore((s) => s.identity);
  const setUnlocked = useCryptoRuntimeStore((s) => s.setUnlocked);
  const [hydratedFor, setHydratedFor] = useState<string | null>(null);

  const inMemoryReady = Boolean(userId && unlockedUserId === userId && identity);

  useEffect(() => {
    if (!userId || inMemoryReady) {
      return;
    }

    let cancelled = false;
    void loadIdentityKey(userId)
      .then((stored) => {
        if (cancelled) return;
        if (stored) {
          setUnlocked(userId, {
            privateKey: stored.privateKey,
            publicJwk: stored.publicJwk,
          });
        }
        setHydratedFor(userId);
      })
      .catch(() => {
        if (!cancelled) {
          setHydratedFor(userId);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [inMemoryReady, setUnlocked, userId]);

  if (!userId) {
    return { hydrating: false, identity: null };
  }
  if (inMemoryReady) {
    return { hydrating: false, identity };
  }
  return { hydrating: hydratedFor !== userId, identity: null };
}

export function useSetupIdentityMutation(userId: string) {
  const queryClient = useQueryClient();
  const setUnlocked = useCryptoRuntimeStore((s) => s.setUnlocked);

  return useMutation({
    mutationFn: async (passphrase: string) => {
      const { payload, unlocked } = await createEncryptedIdentity(passphrase);
      await upsertMyUserKeys(userId, payload);
      await saveIdentityKey(userId, unlocked.privateKey, unlocked.publicJwk);
      return { payload, unlocked };
    },
    onSuccess: ({ payload, unlocked }) => {
      queryClient.setQueryData(['user-keys', userId], payload);
      setUnlocked(userId, unlocked);
    },
  });
}

export function useUnlockIdentityMutation(userId: string) {
  const setUnlocked = useCryptoRuntimeStore((s) => s.setUnlocked);

  return useMutation({
    mutationFn: async (input: { passphrase: string; payload: EncryptedIdentityPayload }) => {
      const unlocked = await unlockEncryptedIdentity(input.passphrase, input.payload);
      await saveIdentityKey(userId, unlocked.privateKey, unlocked.publicJwk);
      return unlocked;
    },
    onSuccess: (unlocked) => {
      setUnlocked(userId, unlocked);
    },
  });
}

export function useResetIdentityMutation(userId: string) {
  const queryClient = useQueryClient();
  const setUnlocked = useCryptoRuntimeStore((s) => s.setUnlocked);

  return useMutation({
    mutationFn: async (passphrase: string) => {
      await clearIdentityKey(userId);
      const { payload, unlocked } = await createEncryptedIdentity(passphrase);
      await upsertMyUserKeys(userId, payload);
      await saveIdentityKey(userId, unlocked.privateKey, unlocked.publicJwk);
      return { payload, unlocked };
    },
    onSuccess: ({ payload, unlocked }) => {
      queryClient.setQueryData(['user-keys', userId], payload);
      setUnlocked(userId, unlocked);
    },
  });
}
