import { fetchPublicKeysForUsers } from '@/features/crypto/api/cryptoApi';
import { unwrapConversationKey } from '@/lib/crypto/conversationKey';
import type { UnlockedIdentity } from '@/lib/crypto/identity';
import { decryptMessage } from '@/lib/crypto/messageCrypto';
import { supabase } from '@/lib/supabase';

const convVersionCache = new Map<string, CryptoKey>();

function buildCacheKey(userId: string, conversationId: string, keyVersion: number): string {
  return `${userId}:${conversationId}:${String(keyVersion)}`;
}

export function clearConversationKeyCache(): void {
  convVersionCache.clear();
}

export function cacheConversationVersionKey(params: {
  userId: string;
  conversationId: string;
  keyVersion: number;
  key: CryptoKey;
}): void {
  convVersionCache.set(
    buildCacheKey(params.userId, params.conversationId, params.keyVersion),
    params.key,
  );
}

export async function getConversationVersionKey(params: {
  userId: string;
  conversationId: string;
  keyVersion: number;
  identity: UnlockedIdentity;
}): Promise<CryptoKey | null> {
  const { userId, conversationId, keyVersion, identity } = params;
  const cacheKey = buildCacheKey(userId, conversationId, keyVersion);
  const hit = convVersionCache.get(cacheKey);
  if (hit) {
    return hit;
  }

  const { data, error } = await supabase
    .from('conversation_keys')
    .select('wrapped_key, iv, wrapped_by')
    .eq('conversation_id', conversationId)
    .eq('key_version', keyVersion)
    .eq('user_id', userId)
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  const wrapperId = data.wrapped_by ?? userId;
  const pubKeys = await fetchPublicKeysForUsers([wrapperId]);
  const wrapperJwk = pubKeys.get(wrapperId) ?? identity.publicJwk;

  try {
    const key = await unwrapConversationKey(
      data.wrapped_key,
      data.iv,
      identity.privateKey,
      wrapperJwk,
      conversationId,
      keyVersion,
    );
    convVersionCache.set(cacheKey, key);
    return key;
  } catch {
    return null;
  }
}

export async function decryptMessageWithVersionKey(params: {
  userId: string;
  conversationId: string;
  senderId: string;
  clientId: string;
  keyVersion: number;
  ciphertext: string;
  iv: string;
  identity: UnlockedIdentity | null;
}): Promise<{ status: 'ok' | 'locked' | 'unavailable'; text: string }> {
  if (!params.identity) {
    return { status: 'locked', text: 'Private message' };
  }

  const key = await getConversationVersionKey({
    userId: params.userId,
    conversationId: params.conversationId,
    keyVersion: params.keyVersion,
    identity: params.identity,
  });

  if (!key) {
    return { status: 'unavailable', text: 'Earlier private message' };
  }

  try {
    const text = await decryptMessage(key, params.ciphertext, params.iv, {
      conversationId: params.conversationId,
      senderId: params.senderId,
      clientId: params.clientId,
      keyVersion: params.keyVersion,
    });
    return { status: 'ok', text };
  } catch {
    return { status: 'unavailable', text: 'Earlier private message' };
  }
}
