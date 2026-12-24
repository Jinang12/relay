import crypto from 'node:crypto';
import process from 'node:process';
import { createClient } from '@supabase/supabase-js';
import { sendNotification, setVapidDetails } from 'web-push';
import { z } from 'zod';

const webhookSchema = z.object({
  type: z.literal('INSERT'),
  schema: z.literal('public'),
  table: z.literal('messages'),
  record: z.object({
    id: z.number().int().positive(),
    conversation_id: z.uuid(),
    sender_id: z.uuid(),
    kind: z.enum(['text', 'image', 'file', 'voice', 'system']),
    deleted_at: z.string().nullable().optional(),
  }),
});

const memberRowSchema = z.object({
  user_id: z.string(),
  muted_until: z.string().nullable(),
});

const blockRowSchema = z.object({
  blocker_id: z.string(),
  blocked_id: z.string(),
});

const pushRowSchema = z.object({
  id: z.string(),
  endpoint: z.string(),
  p256dh: z.string(),
  auth: z.string(),
});

function isAuthorizedSecret(headerValue: string | null, expectedSecret: string): boolean {
  if (!headerValue) return false;
  const providedDigest = crypto.createHash('sha256').update(headerValue).digest();
  const expectedDigest = crypto.createHash('sha256').update(expectedSecret).digest();
  return crypto.timingSafeEqual(providedDigest, expectedDigest);
}

function getPushStatusCode(err: unknown): number | null {
  if (typeof err === 'object' && err !== null && 'statusCode' in err) {
    const code = (err as { statusCode?: unknown }).statusCode;
    if (typeof code === 'number') return code;
  }
  return null;
}

export async function POST(request: Request): Promise<Response> {
  const webhookSecret = process.env.SUPABASE_WEBHOOK_SECRET ?? '';
  const supabaseUrl = process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL ?? '';
  const supabaseSecretKey = process.env.SUPABASE_SECRET_KEY ?? '';
  const vapidPublicKey = process.env.VAPID_PUBLIC_KEY ?? process.env.VITE_VAPID_PUBLIC_KEY ?? '';
  const vapidPrivateKey = process.env.VAPID_PRIVATE_KEY ?? '';
  const vapidSubject = process.env.VAPID_SUBJECT ?? 'mailto:notifications@relay.app';

  if (
    !webhookSecret ||
    !supabaseUrl ||
    !supabaseSecretKey ||
    !vapidPublicKey ||
    !vapidPrivateKey
  ) {
    return Response.json({ error: 'Push server not configured' }, { status: 500 });
  }

  const providedSecret = request.headers.get('x-relay-webhook-secret');
  if (!isAuthorizedSecret(providedSecret, webhookSecret)) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }

  const parsed = webhookSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: 'Unsupported webhook payload' }, { status: 400 });
  }

  const { record } = parsed.data;
  if (record.deleted_at || record.kind === 'system') {
    return Response.json({ sent: 0, ignored: true });
  }

  const admin = createClient(supabaseUrl, supabaseSecretKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const membersRes = await admin
    .from('conversation_members')
    .select('user_id, muted_until')
    .eq('conversation_id', record.conversation_id)
    .is('left_at', null)
    .neq('user_id', record.sender_id);

  if (membersRes.error) {
    return Response.json({ error: 'Failed to inspect conversation members' }, { status: 500 });
  }

  const members = z.array(memberRowSchema).parse(membersRes.data);
  const nowMs = Date.now();
  const unmutedUserIds = members
    .filter((m) => !m.muted_until || new Date(m.muted_until).getTime() <= nowMs)
    .map((m) => m.user_id);

  if (unmutedUserIds.length === 0) {
    return Response.json({ sent: 0, removed: 0 });
  }

  const blocksRes = await admin
    .from('blocks')
    .select('blocker_id, blocked_id')
    .or(
      `and(blocked_id.eq.${record.sender_id},blocker_id.in.(${unmutedUserIds.join(',')})),and(blocker_id.eq.${record.sender_id},blocked_id.in.(${unmutedUserIds.join(',')}))`,
    );

  if (blocksRes.error) {
    return Response.json({ error: 'Failed to inspect user blocks' }, { status: 500 });
  }

  const blocks = z.array(blockRowSchema).parse(blocksRes.data);
  const blockedUserIds = new Set<string>();
  for (const b of blocks) {
    blockedUserIds.add(b.blocker_id === record.sender_id ? b.blocked_id : b.blocker_id);
  }

  const eligibleUserIds = unmutedUserIds.filter((uid) => !blockedUserIds.has(uid));
  if (eligibleUserIds.length === 0) {
    return Response.json({ sent: 0, removed: 0 });
  }

  const subsRes = await admin
    .from('push_subscriptions')
    .select('id, endpoint, p256dh, auth')
    .in('user_id', eligibleUserIds);

  if (subsRes.error) {
    return Response.json({ error: 'Failed to fetch subscriptions' }, { status: 500 });
  }

  const subscriptions = z.array(pushRowSchema).parse(subsRes.data);
  if (subscriptions.length === 0) {
    return Response.json({ sent: 0, removed: 0 });
  }

  setVapidDetails(vapidSubject, vapidPublicKey, vapidPrivateKey);
  const pushPayload = JSON.stringify({
    title: 'Relay',
    body: 'New private message',
    conversationId: record.conversation_id,
    url: '/',
  });

  const deadIds: string[] = [];
  let sentCount = 0;

  await Promise.all(
    subscriptions.map(async (sub) => {
      try {
        await sendNotification(
          {
            endpoint: sub.endpoint,
            keys: { p256dh: sub.p256dh, auth: sub.auth },
          },
          pushPayload,
          { TTL: 86_400 },
        );
        sentCount += 1;
      } catch (err: unknown) {
        const status = getPushStatusCode(err);
        if (status === 404 || status === 410) {
          deadIds.push(sub.id);
        }
      }
    }),
  );

  if (deadIds.length > 0) {
    await admin.from('push_subscriptions').delete().in('id', deadIds);
  }

  return Response.json({ sent: sentCount, removed: deadIds.length });
}
