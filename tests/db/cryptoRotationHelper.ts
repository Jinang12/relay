import { generateConversationKey, wrapConversationKey } from '@/lib/crypto/conversationKey';
import { createEncryptedIdentity, type UnlockedIdentity } from '@/lib/crypto/identity';
import type { Json } from '@/types/database';
import type { TestUser } from './testHarness';

interface WrappedEnvelope {
  wrappedKey: string;
  iv: string;
}

export interface UserCryptoContext {
  user: TestUser;
  unlocked: UnlockedIdentity;
  publicJwk: JsonWebKey;
}

export async function syncRealIdentity(
  user: TestUser,
  passphrase: string,
): Promise<UserCryptoContext> {
  const created = await createEncryptedIdentity(passphrase);
  const { error } = await user.client
    .from('user_keys')
    .update({
      public_key: created.payload.publicKey as unknown as NonNullable<Json>,
      encrypted_private_key: created.payload.encryptedPrivateKey,
      salt: created.payload.salt,
      iv: created.payload.iv,
      kdf_iterations: created.payload.kdfIterations,
    })
    .eq('user_id', user.id);
  if (error) {
    throw new Error(error.message);
  }
  return { user, unlocked: created.unlocked, publicJwk: created.payload.publicKey };
}

export async function wrapForMembers(
  sender: UserCryptoContext,
  recipients: UserCryptoContext[],
  conversationId: string,
  keyVersion: number,
): Promise<{
  conversationKey: CryptoKey;
  wrappedByUserId: Map<string, WrappedEnvelope>;
  rpcPayload: Array<{ user_id: string; wrapped_key: string; iv: string }>;
}> {
  const conversationKey = await generateConversationKey();
  const wrappedByUserId = new Map<string, WrappedEnvelope>();
  const rpcPayload: Array<{ user_id: string; wrapped_key: string; iv: string }> = [];

  for (const recipient of recipients) {
    const wrapped = await wrapConversationKey(
      conversationKey,
      sender.unlocked.privateKey,
      recipient.publicJwk,
      conversationId,
      keyVersion,
    );
    wrappedByUserId.set(recipient.user.id, wrapped);
    rpcPayload.push({
      user_id: recipient.user.id,
      wrapped_key: wrapped.wrappedKey,
      iv: wrapped.iv,
    });
  }

  return { conversationKey, wrappedByUserId, rpcPayload };
}
