import { cacheConversationVersionKey } from '@/features/chat/api/keyCacheApi';
import { encodeMessageEnvelope } from '@/features/chat/lib/messagePayload';
import { ensureConversationKey } from '@/features/crypto/api/conversationKeyApi';
import { fetchPublicKeysForUsers } from '@/features/crypto/api/cryptoApi';
import { generateConversationKey, wrapConversationKey } from '@/lib/crypto/conversationKey';
import type { UnlockedIdentity } from '@/lib/crypto/identity';
import { encryptMessage } from '@/lib/crypto/messageCrypto';
import { supabase } from '@/lib/supabase';

export async function wrapFreshKeyForMemberIds(params: {
  conversationId: string;
  keyVersion: number;
  memberIds: string[];
  myIdentity: UnlockedIdentity;
}): Promise<{
  rawKey: CryptoKey;
  wrappedEntries: Array<{ user_id: string; wrapped_key: string; iv: string }>;
}> {
  const uniqueIds = Array.from(new Set(params.memberIds));
  const pubKeys = await fetchPublicKeysForUsers(uniqueIds);
  const rawKey = await generateConversationKey();
  const wrappedEntries: Array<{ user_id: string; wrapped_key: string; iv: string }> = [];

  for (const memberId of uniqueIds) {
    const peerJwk = pubKeys.get(memberId);
    if (!peerJwk) continue;
    const wrapped = await wrapConversationKey(
      rawKey,
      params.myIdentity.privateKey,
      peerJwk,
      params.conversationId,
      params.keyVersion,
    );
    wrappedEntries.push({
      user_id: memberId,
      wrapped_key: wrapped.wrappedKey,
      iv: wrapped.iv,
    });
  }

  return { rawKey, wrappedEntries };
}

export async function encryptSystemMessagePayload(params: {
  conversationId: string;
  senderId: string;
  clientId: string;
  keyVersion: number;
  key: CryptoKey;
  text: string;
}): Promise<{ ciphertext: string; iv: string }> {
  const payloadString = encodeMessageEnvelope({ text: params.text });
  return encryptMessage(params.key, payloadString, {
    conversationId: params.conversationId,
    senderId: params.senderId,
    clientId: params.clientId,
    keyVersion: params.keyVersion,
  });
}

export async function insertEncryptedSystemMessageApi(params: {
  conversationId: string;
  senderId: string;
  myIdentity: UnlockedIdentity;
  text: string;
}): Promise<void> {
  const { keyVersion, key } = await ensureConversationKey({
    conversationId: params.conversationId,
    myUserId: params.senderId,
    myIdentity: params.myIdentity,
  });
  cacheConversationVersionKey({
    userId: params.senderId,
    conversationId: params.conversationId,
    keyVersion,
    key,
  });
  const clientId = crypto.randomUUID();
  const encrypted = await encryptSystemMessagePayload({
    conversationId: params.conversationId,
    senderId: params.senderId,
    clientId,
    keyVersion,
    key,
    text: params.text,
  });
  const { error } = await supabase.from('messages').insert({
    conversation_id: params.conversationId,
    sender_id: params.senderId,
    client_id: clientId,
    kind: 'system',
    ciphertext: encrypted.ciphertext,
    iv: encrypted.iv,
    key_version: keyVersion,
  });
  if (error) throw error;
}
