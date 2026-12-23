import crypto from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  cleanupTestUsers,
  createAdminClient,
  loadEnvLocal,
  provisionTestUsers,
  type TestUser,
} from './testHarness';

describe('database DM blocks, unread aggregation, and send rate limits', () => {
  const env = loadEnvLocal();
  const admin = createAdminClient(env);
  let users: TestUser[] = [];

  beforeAll(async () => {
    users = await provisionTestUsers(env, admin, 'rls3');
  });

  afterAll(async () => {
    await cleanupTestUsers(admin, users, []);
  });

  it('enforces blocks on DMs, mark_read, list_conversations, and rate limit', async () => {
    const [alice, bob] = users;
    if (!alice || !bob) throw new Error('Missing users');

    const dm1 = await alice.client.rpc('get_or_create_direct', {
      p_other_user_id: bob.id,
      p_my_wrapped_key: 'dm_a',
      p_my_iv: 'dm_iv_a',
      p_other_wrapped_key: 'dm_b',
      p_other_iv: 'dm_iv_b',
    });
    const dm2 = await bob.client.rpc('get_or_create_direct', { p_other_user_id: alice.id });
    expect(dm1.error).toBeNull();
    expect(dm2.error).toBeNull();
    expect(dm1.data).toBe(dm2.data);
    const dmId = dm1.data;
    if (!dmId) throw new Error('Missing dmId');

    const sendRes = await bob.client
      .from('messages')
      .insert({
        conversation_id: dmId,
        sender_id: bob.id,
        client_id: crypto.randomUUID(),
        kind: 'text',
        ciphertext: 'cipher_from_bob',
        iv: 'iv_1',
        key_version: 1,
      })
      .select('id')
      .single();
    expect(sendRes.error).toBeNull();
    if (!sendRes.data) throw new Error('Missing message');

    const listBefore = await alice.client.rpc('list_conversations');
    expect(listBefore.error).toBeNull();
    const dmRowBefore = listBefore.data?.find((c) => c.conversation_id === dmId);
    expect(dmRowBefore?.unread_count).toBe(1);

    const markRes = await alice.client.rpc('mark_read', {
      p_conversation_id: dmId,
      p_message_id: sendRes.data.id,
    });
    expect(markRes.error).toBeNull();

    const listAfter = await alice.client.rpc('list_conversations');
    const dmRowAfter = listAfter.data?.find((c) => c.conversation_id === dmId);
    expect(dmRowAfter?.unread_count).toBe(0);

    const blockRes = await alice.client.from('blocks').insert({
      blocker_id: alice.id,
      blocked_id: bob.id,
    });
    expect(blockRes.error).toBeNull();

    const blockedMsg = await bob.client.from('messages').insert({
      conversation_id: dmId,
      sender_id: bob.id,
      client_id: crypto.randomUUID(),
      kind: 'text',
      ciphertext: 'should_fail',
      iv: 'iv_2',
      key_version: 1,
    });
    expect(blockedMsg.error).not.toBeNull();

    const groupRes = await alice.client.rpc('create_group', {
      p_title: 'Rate Limit Group',
      p_member_ids: [],
    });
    const rlConvId = groupRes.data;
    if (!rlConvId) throw new Error('Missing rlConvId');

    for (let i = 0; i < 15; i += 1) {
      const ok = await alice.client.from('messages').insert({
        conversation_id: rlConvId,
        sender_id: alice.id,
        client_id: crypto.randomUUID(),
        kind: 'text',
        ciphertext: `burst_${String(i)}`,
        iv: 'iv_burst',
        key_version: 1,
      });
      expect(ok.error).toBeNull();
    }

    const sixteenth = await alice.client.from('messages').insert({
      conversation_id: rlConvId,
      sender_id: alice.id,
      client_id: crypto.randomUUID(),
      kind: 'text',
      ciphertext: 'burst_16',
      iv: 'iv_burst',
      key_version: 1,
    });
    expect(sixteenth.error?.message).toContain('Send rate limit exceeded');
  });
});
