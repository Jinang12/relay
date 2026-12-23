import type { EncryptedIdentityPayload } from '@/lib/crypto/identity';
import { supabase } from '@/lib/supabase';
import type { Json } from '@/types/database';

export function toJsonWebKey(value: Json): JsonWebKey {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Invalid JWK payload.');
  }
  return value;
}

export async function fetchMyUserKeys(userId: string): Promise<EncryptedIdentityPayload | null> {
  const { data, error } = await supabase
    .from('user_keys')
    .select('public_key, encrypted_private_key, salt, iv, kdf_iterations')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    throw error;
  }
  if (!data) {
    return null;
  }
  return {
    publicKey: toJsonWebKey(data.public_key),
    encryptedPrivateKey: data.encrypted_private_key,
    salt: data.salt,
    iv: data.iv,
    kdfIterations: data.kdf_iterations,
  };
}

export async function upsertMyUserKeys(
  userId: string,
  payload: EncryptedIdentityPayload,
): Promise<void> {
  const { error } = await supabase.from('user_keys').upsert(
    {
      user_id: userId,
      public_key: payload.publicKey as unknown as NonNullable<Json>,
      encrypted_private_key: payload.encryptedPrivateKey,
      salt: payload.salt,
      iv: payload.iv,
      kdf_iterations: payload.kdfIterations,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' },
  );
  if (error) {
    throw error;
  }
}

export async function fetchPublicKeysForUsers(userIds: string[]): Promise<Map<string, JsonWebKey>> {
  const uniqueIds = Array.from(new Set(userIds));
  if (uniqueIds.length === 0) {
    return new Map();
  }
  const { data, error } = await supabase
    .from('user_public_keys')
    .select('user_id, public_key')
    .in('user_id', uniqueIds);
  if (error) {
    throw error;
  }
  const result = new Map<string, JsonWebKey>();
  for (const row of data) {
    if (row.user_id && row.public_key) {
      result.set(row.user_id, toJsonWebKey(row.public_key));
    }
  }
  return result;
}

export async function searchContactsWithKeys(query: string): Promise<
  Array<{
    id: string;
    username: string;
    displayName: string;
    publicKey: JsonWebKey | null;
  }>
> {
  const { data, error } = await supabase.rpc('search_profiles', {
    p_query: query,
    p_limit: 10,
  });
  if (error) {
    throw error;
  }
  const pubMap = await fetchPublicKeysForUsers(data.map((row) => row.id));
  return data.map((row) => ({
    id: row.id,
    username: row.username,
    displayName: row.display_name,
    publicKey: pubMap.get(row.id) ?? null,
  }));
}
