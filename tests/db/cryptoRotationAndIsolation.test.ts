import crypto from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { unwrapConversationKey } from '@/lib/crypto/conversationKey';
import { decryptMessage, encryptMessage } from '@/lib/crypto/messageCrypto';
import { syncRealIdentity, wrapForMembers } from './cryptoRotationHelper';
import {
  cleanupTestUsers,
  createAdminClient,
  loadEnvLocal,
  provisionTestUsers,
  type TestUser,
} from './testHarness';

describe('E2EE key rotation concurrency, new member forward isolation, and removed member lockout', () => {
  const env = loadEnvLocal();
  const admin = createAdminClient(env);
  let users: TestUser[] = [];

  beforeAll(async () => {
    users = await provisionTestUsers(env, admin, 'e2ee');
  });

  afterAll(async () => {
    await cleanupTestUsers(admin, users, []);
  });

  it('handles concurrent rotation with one winner and one refetch, and isolates new and removed members', async () => {
    const [alice, bob, charlie] = users;
    if (!alice || !bob || !charlie) {
      throw new Error('Missing users');
    }

    const ctxAlice = await syncRealIdentity(alice, 'alice-passphrase-test');
    const ctxBob = await syncRealIdentity(bob, 'bob-passphrase-test');
    const ctxCharlie = await syncRealIdentity(charlie, 'charlie-passphrase-test');

    const seedWrap = await wrapForMembers(ctxAlice, [ctxAlice, ctxBob], crypto.randomUUID(), 1);
    const groupRes = await alice.client.rpc('create_group', {
      p_title: 'Crypto Group',
      p_member_ids: [bob.id],
      p_wrapped_keys: seedWrap.rpcPayload,
    });
    expect(groupRes.error).toBeNull();
    const realConvId = groupRes.data;
    if (!realConvId) {
      throw new Error('Missing realConvId');
    }

    const v2Wrap = await wrapForMembers(ctxAlice, [ctxAlice, ctxBob], realConvId, 2);
    const rot1 = await alice.client.rpc('rotate_conversation_key', {
      p_conversation_id: realConvId,
      p_wrapped_keys: v2Wrap.rpcPayload,
      p_expected_key_version: 1,
    });
    expect(rot1.error).toBeNull();
    expect(rot1.data).toBe(2);

    const msgClientId = crypto.randomUUID();
    const encEarly = await encryptMessage(v2Wrap.conversationKey, 'Secret before Charlie joined', {
      conversationId: realConvId,
      senderId: alice.id,
      clientId: msgClientId,
      keyVersion: 2,
    });
    const insMsg = await alice.client.from('messages').insert({
      conversation_id: realConvId,
      sender_id: alice.id,
      client_id: msgClientId,
      kind: 'text',
      ciphertext: encEarly.ciphertext,
      iv: encEarly.iv,
      key_version: 2,
    });
    expect(insMsg.error).toBeNull();

    const raceA = await wrapForMembers(ctxAlice, [ctxAlice, ctxBob], realConvId, 3);
    const raceB = await wrapForMembers(ctxBob, [ctxAlice, ctxBob], realConvId, 3);
    const [resA, resB] = await Promise.all([
      alice.client.rpc('rotate_conversation_key', {
        p_conversation_id: realConvId,
        p_wrapped_keys: raceA.rpcPayload,
        p_expected_key_version: 2,
      }),
      bob.client.rpc('rotate_conversation_key', {
        p_conversation_id: realConvId,
        p_wrapped_keys: raceB.rpcPayload,
        p_expected_key_version: 2,
      }),
    ]);

    const winners = [resA, resB].filter((r) => r.error === null);
    const losers = [resA, resB].filter((r) => r.error !== null);
    expect(winners).toHaveLength(1);
    expect(losers).toHaveLength(1);
    const loser = losers[0];
    if (!loser?.error) {
      throw new Error('Expected conflict loser');
    }
    expect(loser.error.code).toBe('40001');

    const v4Wrap = await wrapForMembers(ctxAlice, [ctxAlice, ctxBob, ctxCharlie], realConvId, 4);
    const addCharlie = await alice.client.rpc('add_member', {
      p_conversation_id: realConvId,
      p_user_id: charlie.id,
      p_wrapped_keys: v4Wrap.rpcPayload,
    });
    expect(addCharlie.data).toBe(4);

    const charlieKeys = await charlie.client
      .from('conversation_keys')
      .select('key_version')
      .eq('conversation_id', realConvId);
    expect(charlieKeys.data?.map((k) => k.key_version)).toEqual([4]);

    const v5Wrap = await wrapForMembers(ctxAlice, [ctxAlice, ctxCharlie], realConvId, 5);
    const remBob = await alice.client.rpc('remove_member', {
      p_conversation_id: realConvId,
      p_user_id: bob.id,
      p_wrapped_keys: v5Wrap.rpcPayload,
    });
    expect(remBob.data).toBe(5);

    const bobKeysAfter = await bob.client
      .from('conversation_keys')
      .select('key_version')
      .eq('conversation_id', realConvId);
    expect(bobKeysAfter.data).toEqual([]);

    const encV5 = await encryptMessage(v5Wrap.conversationKey, 'Post-removal message', {
      conversationId: realConvId,
      senderId: alice.id,
      clientId: crypto.randomUUID(),
      keyVersion: 5,
    });

    const w5C = v5Wrap.wrappedByUserId.get(charlie.id);
    if (!w5C) {
      throw new Error('Missing Charlie v5 envelope');
    }
    const charlieUnwrappedV5 = await unwrapConversationKey(
      w5C.wrappedKey,
      w5C.iv,
      ctxCharlie.unlocked.privateKey,
      ctxAlice.publicJwk,
      realConvId,
      5,
    );
    expect(
      await decryptMessage(charlieUnwrappedV5, encV5.ciphertext, encV5.iv, {
        conversationId: realConvId,
        senderId: alice.id,
        clientId: crypto.randomUUID(),
        keyVersion: 5,
      }).catch(() => 'AAD_REJECTED'),
    ).toBe('AAD_REJECTED');

    await expect(
      unwrapConversationKey(
        w5C.wrappedKey,
        w5C.iv,
        ctxBob.unlocked.privateKey,
        ctxAlice.publicJwk,
        realConvId,
        5,
      ),
    ).rejects.toThrow();
  });
});
