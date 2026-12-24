import crypto from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  cleanupTestUsers,
  createAdminClient,
  loadEnvLocal,
  provisionTestUsers,
  type TestUser,
} from './testHarness';

describe('group roles, ownership transfer, system events, and removal isolation', () => {
  const env = loadEnvLocal();
  const admin = createAdminClient(env);
  let users: TestUser[] = [];

  beforeAll(async () => {
    users = await provisionTestUsers(env, admin, 'grp');
  });

  afterAll(async () => {
    await cleanupTestUsers(admin, users, []);
  });

  it('enforces owner/admin roles, ownership transfer, and blocks removed members from new data', async () => {
    const [alice, bob, charlie] = users;
    if (!alice || !bob || !charlie) throw new Error('Missing test users');

    await charlie.client.from('user_keys').delete().eq('user_id', charlie.id);
    await alice.client.from('user_keys').upsert({
      user_id: alice.id,
      public_key: { kty: 'EC', crv: 'P-256' },
      encrypted_private_key: 'enc_a',
      salt: 'salt_a',
      iv: 'iv_a',
      kdf_iterations: 600000,
    });

    const grpRes = await alice.client.rpc('create_group', {
      p_title: 'Relay Team',
      p_member_ids: [bob.id, charlie.id],
      p_wrapped_keys: [
        { user_id: alice.id, wrapped_key: 'wk_a_1', iv: 'iv1' },
        { user_id: bob.id, wrapped_key: 'wk_b_1', iv: 'iv1' },
      ],
    });
    expect(grpRes.error).toBeNull();
    const convId = grpRes.data;
    if (!convId) throw new Error('Missing group id');

    const membersRes = await alice.client.rpc('get_conversation_members', {
      p_conversation_id: convId,
    });
    expect(membersRes.error).toBeNull();
    const aliceRow = membersRes.data?.find((m) => m.user_id === alice.id);
    const charlieRow = membersRes.data?.find((m) => m.user_id === charlie.id);
    expect(aliceRow?.has_public_key).toBe(true);
    expect(charlieRow?.has_public_key).toBe(false);

    const nonOwnerRole = await bob.client.rpc('update_group_member_role', {
      p_conversation_id: convId,
      p_user_id: charlie.id,
      p_role: 'admin',
    });
    expect(nonOwnerRole.error).not.toBeNull();

    const promoteBob = await alice.client.rpc('update_group_member_role', {
      p_conversation_id: convId,
      p_user_id: bob.id,
      p_role: 'admin',
    });
    expect(promoteBob.error).toBeNull();

    const ownerLeaveBlocked = await alice.client.rpc('remove_member', {
      p_conversation_id: convId,
      p_user_id: alice.id,
      p_wrapped_keys: [],
    });
    expect(ownerLeaveBlocked.error).not.toBeNull();

    const adminRemoveAdminBlocked = await bob.client.rpc('remove_member', {
      p_conversation_id: convId,
      p_user_id: alice.id,
      p_wrapped_keys: [],
    });
    expect(adminRemoveAdminBlocked.error).not.toBeNull();

    const transfer = await alice.client.rpc('transfer_group_ownership', {
      p_conversation_id: convId,
      p_new_owner_id: bob.id,
    });
    expect(transfer.error).toBeNull();

    const sysId = crypto.randomUUID();
    const removeCharlie = await bob.client.rpc('remove_member', {
      p_conversation_id: convId,
      p_user_id: charlie.id,
      p_wrapped_keys: [
        { user_id: alice.id, wrapped_key: 'wk_a_2', iv: 'iv2' },
        { user_id: bob.id, wrapped_key: 'wk_b_2', iv: 'iv2' },
      ],
      p_system_client_id: sysId,
      p_system_ciphertext: 'cipher_removed_sys',
      p_system_iv: 'iv_sys',
    });
    expect(removeCharlie.error).toBeNull();
    expect(removeCharlie.data).toBe(2);

    const bobPostMsg = await bob.client.from('messages').insert({
      conversation_id: convId,
      sender_id: bob.id,
      client_id: crypto.randomUUID(),
      kind: 'text',
      ciphertext: 'secret_after_removal',
      iv: 'iv_sec',
      key_version: 2,
    });
    expect(bobPostMsg.error).toBeNull();

    const charlieReadMsgs = await charlie.client
      .from('messages')
      .select('id, ciphertext')
      .eq('conversation_id', convId);
    expect(charlieReadMsgs.data).toEqual([]);

    const charlieMembers = await charlie.client.rpc('get_conversation_members', {
      p_conversation_id: convId,
    });
    expect(charlieMembers.error).not.toBeNull();
  });
});
