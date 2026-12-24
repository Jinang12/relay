import crypto from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { seedGroupWithAttachmentAndReaction } from './groupSeedHelper';
import {
  cleanupTestUsers,
  createAdminClient,
  loadEnvLocal,
  provisionTestUsers,
  subscribePrivateChannel,
  type TestUser,
} from './testHarness';

async function expectZeroGroupReads(user: TestUser, convId: string, messageId: number) {
  expect((await user.client.from('conversations').select('id').eq('id', convId)).data).toHaveLength(
    0,
  );
  expect(
    (await user.client.from('conversation_members').select('user_id').eq('conversation_id', convId))
      .data,
  ).toHaveLength(0);
  expect(
    (
      await user.client
        .from('conversation_keys')
        .select('key_version')
        .eq('conversation_id', convId)
    ).data,
  ).toHaveLength(0);
  expect(
    (await user.client.from('messages').select('id').eq('conversation_id', convId)).data,
  ).toHaveLength(0);
  expect(
    (await user.client.from('message_reactions').select('emoji').eq('message_id', messageId)).data,
  ).toHaveLength(0);
  expect(
    (await user.client.from('attachments').select('id').eq('message_id', messageId)).data,
  ).toHaveLength(0);
}

describe('outsider and removed member isolation across tables, storage, and realtime', () => {
  const env = loadEnvLocal();
  const admin = createAdminClient(env);
  let users: TestUser[] = [];
  const uploadedPaths: string[] = [];

  beforeAll(async () => {
    users = await provisionTestUsers(env, admin, 'rls2');
  });

  afterAll(async () => {
    await cleanupTestUsers(admin, users, uploadedPaths);
  });

  it('blocks outsider and removed member from reading, writing, subscribing, or downloading', async () => {
    const [alice, bob, charlie] = users;
    if (!alice || !bob || !charlie) throw new Error('Missing users');

    const { convId, messageId, storagePath, pngBytes } = await seedGroupWithAttachmentAndReaction(
      alice,
      bob,
      uploadedPaths,
    );

    const rejectPlainPng = await alice.client.storage
      .from('attachments')
      .upload(`${convId}/${alice.id}/plain.png`, pngBytes, { contentType: 'image/png' });
    expect(rejectPlainPng.error).not.toBeNull();

    const rejectOversizedRow = await alice.client.from('attachments').insert({
      message_id: messageId,
      storage_path: `${convId}/${alice.id}/too-big.bin`,
      size_bytes: 10551297,
      iv: 'iv_big',
      mime_type: 'application/octet-stream',
    });
    expect(rejectOversizedRow.error).not.toBeNull();

    const avatarPath = `${alice.id}/avatar.png`;
    const avatarUpload = await alice.client.storage
      .from('avatars')
      .upload(avatarPath, new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), {
        contentType: 'image/png',
      });
    expect(avatarUpload.error).toBeNull();
    await admin.storage.from('avatars').remove([avatarPath]);

    expect(
      (await bob.client.from('messages').select('id').eq('conversation_id', convId)).data,
    ).toHaveLength(1);
    expect(
      (
        await bob.client
          .from('conversation_keys')
          .select('key_version')
          .eq('conversation_id', convId)
      ).data,
    ).toHaveLength(1);
    expect(
      (await bob.client.from('attachments').select('id').eq('message_id', messageId)).data,
    ).toHaveLength(1);
    expect(
      (await bob.client.from('message_reactions').select('emoji').eq('message_id', messageId)).data,
    ).toHaveLength(1);
    expect((await bob.client.storage.from('attachments').download(storagePath)).error).toBeNull();
    expect(await subscribePrivateChannel(bob.client, `conversation:${convId}`)).toBe('SUBSCRIBED');
    await bob.client.realtime.removeAllChannels();

    await expectZeroGroupReads(charlie, convId, messageId);

    const charlieInsertMsg = await charlie.client.from('messages').insert({
      conversation_id: convId,
      sender_id: charlie.id,
      client_id: crypto.randomUUID(),
      kind: 'text',
      ciphertext: 'intruder',
      iv: 'iv_x',
      key_version: 1,
    });
    expect(charlieInsertMsg.error).not.toBeNull();
    expect(
      (await charlie.client.storage.from('attachments').download(storagePath)).error,
    ).not.toBeNull();
    expect(
      (
        await charlie.client.storage
          .from('attachments')
          .upload(`${convId}/${charlie.id}/x.bin`, pngBytes, {
            contentType: 'application/octet-stream',
          })
      ).error,
    ).not.toBeNull();
    expect(await subscribePrivateChannel(charlie.client, `conversation:${convId}`)).toBe(
      'CHANNEL_ERROR',
    );
    expect(await subscribePrivateChannel(charlie.client, `user:${alice.id}`)).toBe('CHANNEL_ERROR');

    const removeRes = await alice.client.rpc('remove_member', {
      p_conversation_id: convId,
      p_user_id: bob.id,
      p_wrapped_keys: [{ user_id: alice.id, wrapped_key: 'wk_a_v2', iv: 'iv_a2' }],
    });
    expect(removeRes.error).toBeNull();
    expect(removeRes.data).toBe(2);

    await expectZeroGroupReads(bob, convId, messageId);

    const bobPostRemoveMsg = await bob.client.from('messages').insert({
      conversation_id: convId,
      sender_id: bob.id,
      client_id: crypto.randomUUID(),
      kind: 'text',
      ciphertext: 'removed_attempt',
      iv: 'iv_r',
      key_version: 2,
    });
    expect(bobPostRemoveMsg.error).not.toBeNull();
    expect(
      (
        await bob.client.from('message_reactions').insert({
          message_id: messageId,
          user_id: bob.id,
          emoji: 'wave',
        })
      ).error,
    ).not.toBeNull();
    const postRemovePath = `${convId}/${alice.id}/${crypto.randomUUID()}.bin`;
    uploadedPaths.push(postRemovePath);
    const postRemoveUpload = await alice.client.storage
      .from('attachments')
      .upload(postRemovePath, pngBytes, { contentType: 'application/octet-stream' });
    expect(postRemoveUpload.error).toBeNull();

    expect(
      (await bob.client.storage.from('attachments').createSignedUrl(storagePath, 60)).error,
    ).not.toBeNull();
    expect(
      (await bob.client.storage.from('attachments').download(postRemovePath)).error,
    ).not.toBeNull();
    expect(
      (
        await bob.client.storage
          .from('attachments')
          .upload(`${convId}/${bob.id}/late.bin`, pngBytes, {
            contentType: 'application/octet-stream',
          })
      ).error,
    ).not.toBeNull();
    expect(await subscribePrivateChannel(bob.client, `conversation:${convId}`)).toBe(
      'CHANNEL_ERROR',
    );
  });
});
