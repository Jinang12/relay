import fs from 'node:fs';
import path from 'node:path';
import {
  createClient,
  REALTIME_SUBSCRIBE_STATES,
  type SupabaseClient,
} from '@supabase/supabase-js';
import type { Database } from '@/types/database';

export interface TestEnv {
  url: string;
  publishableKey: string;
  secretKey: string;
}

export interface TestUser {
  id: string;
  email: string;
  username: string;
  client: SupabaseClient<Database>;
}

export function loadEnvLocal(): TestEnv {
  const envPath = path.resolve(process.cwd(), '.env.local');
  const raw = fs.readFileSync(envPath, 'utf8');
  const map = new Map<string, string>();
  for (const line of raw.split(/\r?\n/)) {
    const match = /^\s*([A-Za-z0-9_]+)\s*=(.*)$/.exec(line);
    if (match?.[1] && match[2] !== undefined) {
      map.set(match[1], match[2].trim());
    }
  }
  const url = map.get('SUPABASE_URL') ?? map.get('VITE_SUPABASE_URL') ?? '';
  const publishableKey = map.get('VITE_SUPABASE_PUBLISHABLE_KEY') ?? '';
  const secretKey = map.get('SUPABASE_SECRET_KEY') ?? '';
  if (!url || !publishableKey || !secretKey) {
    throw new Error('Missing Supabase env variables in .env.local');
  }
  return { url, publishableKey, secretKey };
}

export function createPublicClient(env: TestEnv): SupabaseClient<Database> {
  return createClient<Database>(env.url, env.publishableKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

export function createAdminClient(env: TestEnv): SupabaseClient<Database> {
  return createClient<Database>(env.url, env.secretKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

export async function provisionTestUsers(
  env: TestEnv,
  admin: SupabaseClient<Database>,
  prefix: string,
): Promise<[TestUser, TestUser, TestUser]> {
  const nonce = `${String(Date.now())}_${Math.random().toString(36).slice(2, 7)}`;
  const names = ['alice', 'bob', 'charlie'] as const;
  const created: TestUser[] = [];

  for (const name of names) {
    const username = `${prefix}_${name}_${nonce}`.slice(0, 32);
    const email = `${username}@relay-test.local`;
    const password = `RelayTest!${nonce}_99`;
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });
    if (error) {
      throw new Error(`Failed creating ${name}: ${error.message}`);
    }

    const client = createPublicClient(env);
    const signIn = await client.auth.signInWithPassword({ email, password });
    if (signIn.error) {
      throw new Error(`Failed sign-in for ${name}: ${signIn.error.message}`);
    }

    const profileRes = await client.from('profiles').insert({
      id: data.user.id,
      username,
      display_name: name.toUpperCase(),
    });
    if (profileRes.error) {
      throw new Error(`Failed profile for ${name}: ${profileRes.error.message}`);
    }

    const keyRes = await client.from('user_keys').insert({
      user_id: data.user.id,
      public_key: { kty: 'EC', crv: 'P-256', x: username, y: nonce },
      encrypted_private_key: `enc_${username}`,
      salt: `salt_${nonce}`,
      iv: `iv_${nonce}`,
      kdf_iterations: 600000,
    });
    if (keyRes.error) {
      throw new Error(`Failed user_keys for ${name}: ${keyRes.error.message}`);
    }

    created.push({ id: data.user.id, email, username, client });
  }

  const [u1, u2, u3] = created;
  if (!u1 || !u2 || !u3) {
    throw new Error('Expected 3 users');
  }
  return [u1, u2, u3];
}

export async function cleanupTestUsers(
  admin: SupabaseClient<Database>,
  users: TestUser[],
  storagePaths: string[],
): Promise<void> {
  if (storagePaths.length > 0) {
    await admin.storage.from('attachments').remove(storagePaths);
  }
  for (const user of users) {
    await user.client.realtime.removeAllChannels();
    const res = await admin.auth.admin.deleteUser(user.id);
    if (res.error) {
      throw new Error(`Failed deleting user ${user.id}: ${res.error.message}`);
    }
  }
}

export function subscribePrivateChannel(
  client: SupabaseClient<Database>,
  topic: string,
): Promise<'SUBSCRIBED' | 'CHANNEL_ERROR' | 'TIMED_OUT' | 'CLOSED'> {
  return new Promise((resolve) => {
    const channel = client.channel(topic, { config: { private: true } });
    const timer = setTimeout(() => {
      resolve('TIMED_OUT');
    }, 8000);
    channel.subscribe((status) => {
      switch (status) {
        case REALTIME_SUBSCRIBE_STATES.SUBSCRIBED:
        case REALTIME_SUBSCRIBE_STATES.CHANNEL_ERROR:
        case REALTIME_SUBSCRIBE_STATES.TIMED_OUT:
        case REALTIME_SUBSCRIBE_STATES.CLOSED:
          clearTimeout(timer);
          resolve(status);
          break;
      }
    });
  });
}
