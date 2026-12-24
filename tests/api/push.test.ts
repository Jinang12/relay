import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mockSendNotification = vi.fn();
const mockSetVapidDetails = vi.fn();
const mockDeleteIn = vi.fn();

const senderId = '11111111-1111-4111-8111-111111111111';
const activeUserId = '22222222-2222-4222-8222-222222222222';
const mutedUserId = '33333333-3333-4333-8333-333333333333';
const blockedUserId = '44444444-4444-4444-8444-444444444444';
const conversationId = '55555555-5555-4555-8555-555555555555';

vi.mock('web-push', () => ({
  default: {
    setVapidDetails: mockSetVapidDetails,
    sendNotification: mockSendNotification,
  },
}));

vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({
    from: (table: string) => {
      if (table === 'conversation_members') {
        const chain = {
          select: () => chain,
          eq: () => chain,
          is: () => chain,
          neq: () =>
            Promise.resolve({
              data: [
                { user_id: activeUserId, muted_until: null },
                { user_id: mutedUserId, muted_until: '2099-01-01T00:00:00.000Z' },
                { user_id: blockedUserId, muted_until: null },
              ],
              error: null,
            }),
        };
        return chain;
      }
      if (table === 'blocks') {
        const chain = {
          select: () => chain,
          or: () =>
            Promise.resolve({
              data: [{ blocker_id: blockedUserId, blocked_id: senderId }],
              error: null,
            }),
        };
        return chain;
      }
      if (table === 'push_subscriptions') {
        const chain = {
          select: () => chain,
          in: () =>
            Promise.resolve({
              data: [
                { id: 'sub-alive', endpoint: 'https://push.example/1', p256dh: 'k1', auth: 'a1' },
                { id: 'sub-dead', endpoint: 'https://push.example/2', p256dh: 'k2', auth: 'a2' },
              ],
              error: null,
            }),
          delete: () => ({
            in: (col: string, ids: string[]) => {
              mockDeleteIn(col, ids);
              return Promise.resolve({ error: null });
            },
          }),
        };
        return chain;
      }
      throw new Error(`Unexpected table ${table}`);
    },
  }),
}));

describe('api/push webhook handler', () => {
  const prevEnv = { ...process.env };

  beforeEach(() => {
    process.env.SUPABASE_WEBHOOK_SECRET = 'test-webhook-secret';
    process.env.SUPABASE_URL = 'https://example.supabase.co';
    process.env.SUPABASE_SECRET_KEY = 'sb_secret_test';
    process.env.VAPID_PUBLIC_KEY = 'pub-test';
    process.env.VAPID_PRIVATE_KEY = 'priv-test';
    process.env.VAPID_SUBJECT = 'mailto:notifications@relay.app';
    mockSendNotification.mockReset();
    mockSetVapidDetails.mockReset();
    mockDeleteIn.mockReset();
  });

  afterEach(() => {
    process.env = { ...prevEnv };
  });

  it('rejects requests without matching secret header', async () => {
    const { POST } = await import('../../api/push');
    const req = new Request('https://relay.example/api/push', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-relay-webhook-secret': 'wrong' },
      body: JSON.stringify({}),
    });
    const res = await POST(req);
    expect(res.status).toBe(401);
  });

  it('skips sender/muted/blocked users, omits message content, and deletes expired subscriptions', async () => {
    const { POST } = await import('../../api/push');
    mockSendNotification
      .mockResolvedValueOnce({ statusCode: 201 })
      .mockRejectedValueOnce({ statusCode: 410 });

    const req = new Request('https://relay.example/api/push', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-relay-webhook-secret': 'test-webhook-secret',
      },
      body: JSON.stringify({
        type: 'INSERT',
        schema: 'public',
        table: 'messages',
        record: {
          id: 42,
          conversation_id: conversationId,
          sender_id: senderId,
          kind: 'text',
          deleted_at: null,
          ciphertext: 'SECRET_CIPHERTEXT',
        },
        old_record: null,
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    const json = (await res.json()) as { sent: number; removed: number };
    expect(json).toEqual({ sent: 1, removed: 1 });

    expect(mockSendNotification).toHaveBeenCalledTimes(2);
    const payloadStr = String(mockSendNotification.mock.calls[0]?.[1] ?? '');
    expect(payloadStr).not.toContain('SECRET_CIPHERTEXT');
    expect(payloadStr).toContain('New private message');
    expect(mockDeleteIn).toHaveBeenCalledWith('id', ['sub-dead']);
  });
});
