import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  cleanupTestUsers,
  createAdminClient,
  createPublicClient,
  loadEnvLocal,
  provisionTestUsers,
  type TestUser,
} from './testHarness';

describe('database RLS, RPC revocation, key privacy, and membership guards', () => {
  const env = loadEnvLocal();
  const admin = createAdminClient(env);
  const anon = createPublicClient(env);
  let users: TestUser[] = [];

  beforeAll(async () => {
    users = await provisionTestUsers(env, admin, 'rls1');
  });

  afterAll(async () => {
    await cleanupTestUsers(admin, users, []);
  });

  it('revokes RPC execution from anon and isolates private user_keys columns', async () => {
    const [alice, bob] = users;
    if (!alice || !bob) throw new Error('Missing users');

    const anonRpc = await anon.rpc('search_profiles', { p_query: 'rls1', p_limit: 5 });
    expect(anonRpc.error).not.toBeNull();

    const anonList = await anon.rpc('list_conversations');
    expect(anonList.error).not.toBeNull();

    const aliceReadsOwn = await alice.client
      .from('user_keys')
      .select('user_id, encrypted_private_key')
      .eq('user_id', alice.id);
    expect(aliceReadsOwn.error).toBeNull();
    expect(aliceReadsOwn.data).toHaveLength(1);

    const aliceReadsBobPrivate = await alice.client
      .from('user_keys')
      .select('user_id, encrypted_private_key')
      .eq('user_id', bob.id);
    expect(aliceReadsBobPrivate.error).toBeNull();
    expect(aliceReadsBobPrivate.data).toHaveLength(0);

    const aliceReadsBobPublic = await alice.client
      .from('user_public_keys')
      .select('user_id, public_key')
      .eq('user_id', bob.id);
    expect(aliceReadsBobPublic.error).toBeNull();
    expect(aliceReadsBobPublic.data).toHaveLength(1);

    const search = await alice.client.rpc('search_profiles', {
      p_query: bob.username.slice(0, 8),
      p_limit: 10,
    });
    expect(search.error).toBeNull();
    expect(search.data?.some((row) => row.id === bob.id)).toBe(true);
  });

  it('prevents users from modifying roles, membership, join dates, or other users rows', async () => {
    const [alice, bob, charlie] = users;
    if (!alice || !bob || !charlie) throw new Error('Missing users');

    const convRes = await alice.client.rpc('create_group', {
      p_title: 'Guard Check',
      p_member_ids: [bob.id],
      p_wrapped_keys: [
        { user_id: alice.id, wrapped_key: 'wk_a', iv: 'iv_a' },
        { user_id: bob.id, wrapped_key: 'wk_b', iv: 'iv_b' },
      ],
    });
    expect(convRes.error).toBeNull();
    const convId = convRes.data;
    if (!convId) throw new Error('Missing convId');

    const roleUpdate = await bob.client
      .from('conversation_members')
      .update({ role: 'owner' })
      .eq('conversation_id', convId)
      .eq('user_id', bob.id);
    expect(roleUpdate.error).not.toBeNull();

    const leftUpdate = await bob.client
      .from('conversation_members')
      .update({ left_at: new Date().toISOString() })
      .eq('conversation_id', convId)
      .eq('user_id', bob.id);
    expect(leftUpdate.error).not.toBeNull();

    const joinUpdate = await bob.client
      .from('conversation_members')
      .update({ joined_at: '2020-01-01T00:00:00Z' })
      .eq('conversation_id', convId)
      .eq('user_id', bob.id);
    expect(joinUpdate.error).not.toBeNull();

    const charlieProfileHack = await charlie.client
      .from('profiles')
      .update({ display_name: 'Hacked' })
      .eq('id', alice.id)
      .select();
    expect(charlieProfileHack.data).toEqual([]);

    const directInsertMember = await charlie.client.from('conversation_members').insert({
      conversation_id: convId,
      user_id: charlie.id,
      role: 'member',
    });
    expect(directInsertMember.error).not.toBeNull();
  });
});
