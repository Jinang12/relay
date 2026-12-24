import crypto from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  cleanupTestUsers,
  createAdminClient,
  loadEnvLocal,
  provisionTestUsers,
  type TestUser,
} from './testHarness';

describe('starred messages and report isolation', () => {
  const env = loadEnvLocal();
  const admin = createAdminClient(env);
  let users: TestUser[] = [];
  const convIds: string[] = [];

  beforeAll(async () => {
    users = await provisionTestUsers(env, admin, 'star');
  });

  afterAll(async () => {
    await cleanupTestUsers(admin, users, convIds);
  });

  it('isolates starred_messages and reports from outsiders and removed members', async () => {
    const [alice, bob, charlie] = users;
    if (!alice || !bob || !charlie) throw new Error('Missing test users');

    await admin.from('user_keys').upsert([
      {
        user_id: alice.id,
        public_key: { kty: 'EC', crv: 'P-256' },
        encrypted_private_key: 'e_a',
        salt: 's_a',
        iv: 'i_a',
        kdf_iterations: 600000,
      },
      {
        user_id: bob.id,
        public_key: { kty: 'EC', crv: 'P-256' },
        encrypted_private_key: 'e_b',
        salt: 's_b',
        iv: 'i_b',
        kdf_iterations: 600000,
      },
    ]);

    const grp = await alice.client.rpc('create_group', {
      p_title: 'Star Test Room',
      p_member_ids: [bob.id],
      p_wrapped_keys: [
        { user_id: alice.id, wrapped_key: 'wk_a', iv: 'iv1' },
        { user_id: bob.id, wrapped_key: 'wk_b', iv: 'iv1' },
      ],
    });
    expect(grp.error).toBeNull();
    const convId = grp.data;
    if (!convId) throw new Error('Missing convId');
    convIds.push(convId);

    const msgRes = await alice.client
      .from('messages')
      .insert({
        conversation_id: convId,
        sender_id: alice.id,
        client_id: crypto.randomUUID(),
        kind: 'text',
        ciphertext: 'ciph_star',
        iv: 'iv_star',
        key_version: 1,
      })
      .select('id')
      .single();
    expect(msgRes.error).toBeNull();
    const msgId = msgRes.data?.id;
    if (!msgId) throw new Error('Missing msgId');

    const bobStar = await bob.client
      .from('starred_messages')
      .insert({ user_id: bob.id, message_id: msgId });
    expect(bobStar.error).toBeNull();

    const aliceReadBobStar = await alice.client
      .from('starred_messages')
      .select('*')
      .eq('user_id', bob.id);
    expect(aliceReadBobStar.data).toHaveLength(0);

    const charlieStar = await charlie.client
      .from('starred_messages')
      .insert({ user_id: charlie.id, message_id: msgId });
    expect(charlieStar.error).not.toBeNull();

    const charlieSpoofStar = await charlie.client
      .from('starred_messages')
      .insert({ user_id: bob.id, message_id: msgId });
    expect(charlieSpoofStar.error).not.toBeNull();

    const charlieReportDenied = await charlie.client.from('reports').insert({
      reporter_id: charlie.id,
      reported_user_id: alice.id,
      conversation_id: convId,
      message_id: msgId,
      reason: 'spam',
      details: 'Outside user attempting report',
    });
    expect(charlieReportDenied.error).not.toBeNull();

    const bobReportAllowed = await bob.client.from('reports').insert({
      reporter_id: bob.id,
      reported_user_id: alice.id,
      conversation_id: convId,
      message_id: msgId,
      reason: 'spam',
      details: 'Member report',
    });
    expect(bobReportAllowed.error).toBeNull();

    const aliceReadBobReport = await alice.client
      .from('reports')
      .select('*')
      .eq('reporter_id', bob.id);
    expect(aliceReadBobReport.data).toHaveLength(0);

    const removeBob = await alice.client.rpc('remove_member', {
      p_conversation_id: convId,
      p_user_id: bob.id,
      p_wrapped_keys: [{ user_id: alice.id, wrapped_key: 'wk_a2', iv: 'iv2' }],
    });
    expect(removeBob.error).toBeNull();

    const removedBobStars = await bob.client
      .from('starred_messages')
      .select('*')
      .eq('message_id', msgId);
    expect(removedBobStars.data).toHaveLength(0);
  });
});
