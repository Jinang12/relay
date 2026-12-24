import crypto from 'node:crypto';
import type { TestUser } from './testHarness';

export interface SeededGroup {
  convId: string;
  messageId: number;
  storagePath: string;
  pngBytes: Uint8Array;
}

export async function seedGroupWithAttachmentAndReaction(
  alice: TestUser,
  bob: TestUser,
  uploadedPaths: string[],
): Promise<SeededGroup> {
  const groupRes = await alice.client.rpc('create_group', {
    p_title: 'Private Group',
    p_member_ids: [bob.id],
    p_wrapped_keys: [
      { user_id: alice.id, wrapped_key: 'wk_a_v1', iv: 'iv_a1' },
      { user_id: bob.id, wrapped_key: 'wk_b_v1', iv: 'iv_b1' },
    ],
  });
  if (groupRes.error || !groupRes.data) {
    throw new Error(`create_group failed: ${groupRes.error?.message ?? 'missing id'}`);
  }
  const convId = groupRes.data;

  const storagePath = `${convId}/${alice.id}/${crypto.randomUUID()}.bin`;
  uploadedPaths.push(storagePath);
  const encryptedBytes = new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]);
  const uploadRes = await alice.client.storage
    .from('attachments')
    .upload(storagePath, encryptedBytes, {
      contentType: 'application/octet-stream',
      cacheControl: '0',
    });
  if (uploadRes.error) {
    throw new Error(`upload failed: ${uploadRes.error.message}`);
  }

  const msgRes = await alice.client
    .from('messages')
    .insert({
      conversation_id: convId,
      sender_id: alice.id,
      client_id: crypto.randomUUID(),
      kind: 'image',
      ciphertext: 'cipher_v1',
      iv: 'iv_m1',
      key_version: 1,
    })
    .select('id')
    .single();
  if (msgRes.error) {
    throw new Error(`message insert failed: ${msgRes.error.message}`);
  }
  const messageId = msgRes.data.id;

  const attachRes = await alice.client.from('attachments').insert({
    message_id: messageId,
    storage_path: storagePath,
    size_bytes: encryptedBytes.byteLength,
    iv: 'iv_att1',
    mime_type: 'image/png',
  });
  if (attachRes.error) {
    throw new Error(`attachment insert failed: ${attachRes.error.message}`);
  }

  const reactRes = await bob.client.from('message_reactions').insert({
    message_id: messageId,
    user_id: bob.id,
    emoji: 'lock',
  });
  if (reactRes.error) {
    throw new Error(`reaction insert failed: ${reactRes.error.message}`);
  }

  return { convId, messageId, storagePath, pngBytes: encryptedBytes };
}
