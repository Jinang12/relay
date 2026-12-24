import crypto from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  cleanupTestUsers,
  createAdminClient,
  loadEnvLocal,
  provisionTestUsers,
  type TestUser,
} from './testHarness';

describe('Message edit window and delete-for-everyone enforcement', () => {
  const env = loadEnvLocal();
  const admin = createAdminClient(env);
  let users: TestUser[] = [];
  const uploadedPaths: string[] = [];

  beforeAll(async () => {
    users = await provisionTestUsers(env, admin, 'editdel');
  });

  afterAll(async () => {
    await cleanupTestUsers(admin, users, uploadedPaths);
  });

  it('allows edit within 15 minutes, blocks non-text edits, and wipes ciphertext and attachments on delete', async () => {
    const [alice, bob] = users;
    if (!alice || !bob) throw new Error('Missing users');

    const dmRes = await alice.client.rpc('get_or_create_direct', { p_other_user_id: bob.id });
    expect(dmRes.error).toBeNull();
    const convId = dmRes.data;
    if (!convId) throw new Error('Missing convId');

    const textInsert = await alice.client
      .from('messages')
      .insert({
        conversation_id: convId,
        sender_id: alice.id,
        client_id: crypto.randomUUID(),
        kind: 'text',
        ciphertext: 'v1-cipher',
        iv: 'v1-iv',
        key_version: 1,
      })
      .select('id')
      .single();
    expect(textInsert.error).toBeNull();
    const textMsgId = textInsert.data?.id;
    if (!textMsgId) throw new Error('Missing message id');

    const editOk = await alice.client
      .from('messages')
      .update({
        ciphertext: 'v2-cipher',
        iv: 'v2-iv',
        edited_at: new Date().toISOString(),
      })
      .eq('id', textMsgId);
    expect(editOk.error).toBeNull();

    const imgInsert = await alice.client
      .from('messages')
      .insert({
        conversation_id: convId,
        sender_id: alice.id,
        client_id: crypto.randomUUID(),
        kind: 'image',
        ciphertext: 'img-cipher',
        iv: 'img-iv',
        key_version: 1,
      })
      .select('id')
      .single();
    expect(imgInsert.error).toBeNull();
    const imgMsgId = imgInsert.data?.id;
    if (!imgMsgId) throw new Error('Missing image message id');

    const editNonText = await alice.client
      .from('messages')
      .update({ ciphertext: 'tampered', edited_at: new Date().toISOString() })
      .eq('id', imgMsgId);
    expect(editNonText.error).not.toBeNull();

    const storagePath = `${convId}/${alice.id}/${crypto.randomUUID()}`;
    uploadedPaths.push(storagePath);
    const upRes = await alice.client.storage
      .from('attachments')
      .upload(storagePath, new Uint8Array([1, 2, 3, 4]), {
        contentType: 'application/octet-stream',
      });
    expect(upRes.error).toBeNull();

    const attRow = await alice.client.from('attachments').insert({
      message_id: imgMsgId,
      storage_path: storagePath,
      size_bytes: 4,
      iv: 'file-iv',
      mime_type: 'application/octet-stream',
    });
    expect(attRow.error).toBeNull();

    const delRes = await alice.client.rpc('delete_message_for_everyone', {
      p_message_id: imgMsgId,
    });
    expect(delRes.error).toBeNull();
    expect(delRes.data).toEqual([storagePath]);

    const afterMsg = await admin
      .from('messages')
      .select('ciphertext, iv, deleted_at')
      .eq('id', imgMsgId)
      .single();
    expect(afterMsg.data?.ciphertext).toBe('[deleted]');
    expect(afterMsg.data?.iv).toBe('[deleted]');
    expect(afterMsg.data?.deleted_at).not.toBeNull();

    const afterAtt = await admin.from('attachments').select('id').eq('message_id', imgMsgId);
    expect(afterAtt.data).toEqual([]);

    const editDeleted = await alice.client
      .from('messages')
      .update({ ciphertext: 'revive' })
      .eq('id', imgMsgId);
    expect(editDeleted.error).not.toBeNull();
  });
});
