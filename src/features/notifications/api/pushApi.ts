import {
  pushSubscriptionInputSchema,
  type PushStatusState,
} from '@/features/notifications/types/pushTypes';
import { supabase } from '@/lib/supabase';

function getVapidPublicKey(): string {
  return import.meta.env.VITE_VAPID_PUBLIC_KEY?.trim() ?? '';
}

export function isPushSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'Notification' in window &&
    'serviceWorker' in navigator &&
    'PushManager' in window
  );
}

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replaceAll('-', '+').replaceAll('_', '/');
  const raw = window.atob(base64);
  const bytes = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i += 1) {
    bytes[i] = raw.charCodeAt(i);
  }
  return bytes;
}

export async function fetchPushStatusApi(userId: string): Promise<PushStatusState> {
  const vapidPublicKey = getVapidPublicKey();
  if (!isPushSupported()) {
    return {
      supported: false,
      permission: 'unsupported',
      subscribed: false,
      configured: Boolean(vapidPublicKey),
    };
  }

  const permission = Notification.permission;
  const registration = await navigator.serviceWorker.getRegistration('/');
  const sub = registration ? await registration.pushManager.getSubscription() : null;
  if (!sub || permission !== 'granted') {
    return {
      supported: true,
      permission,
      subscribed: false,
      configured: Boolean(vapidPublicKey),
    };
  }

  const { data } = await supabase
    .from('push_subscriptions')
    .select('id')
    .eq('user_id', userId)
    .eq('endpoint', sub.endpoint)
    .maybeSingle();

  return {
    supported: true,
    permission,
    subscribed: Boolean(data),
    configured: Boolean(vapidPublicKey),
  };
}

export async function enablePushNotificationsApi(userId: string): Promise<void> {
  if (!isPushSupported()) {
    throw new Error('Push notifications are not supported on this browser.');
  }
  const vapidPublicKey = getVapidPublicKey();
  if (!vapidPublicKey) {
    throw new Error('Push notifications are not configured yet.');
  }

  const permission = await Notification.requestPermission();
  if (permission !== 'granted') {
    throw new Error('Notification permission was denied.');
  }

  if (!(await navigator.serviceWorker.getRegistration('/'))) {
    await navigator.serviceWorker.register('/sw.js');
  }
  const targetReg = await navigator.serviceWorker.ready;

  const existing = await targetReg.pushManager.getSubscription();
  const sub =
    existing ??
    (await targetReg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
    }));

  const rawJson = sub.toJSON();
  const parsed = pushSubscriptionInputSchema.safeParse({
    endpoint: sub.endpoint,
    p256dh: rawJson.keys?.p256dh ?? '',
    auth: rawJson.keys?.auth ?? '',
  });
  if (!parsed.success) {
    throw new Error('Could not read push subscription keys.');
  }

  const { error } = await supabase.from('push_subscriptions').upsert(
    {
      user_id: userId,
      endpoint: parsed.data.endpoint,
      p256dh: parsed.data.p256dh,
      auth: parsed.data.auth,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'endpoint' },
  );
  if (error) throw error;
}

export async function disablePushNotificationsApi(userId: string): Promise<void> {
  if (!isPushSupported()) return;
  const registration = await navigator.serviceWorker.getRegistration('/');
  const sub = registration ? await registration.pushManager.getSubscription() : null;
  if (sub) {
    const endpoint = sub.endpoint;
    await sub.unsubscribe().catch(() => false);
    const { error } = await supabase
      .from('push_subscriptions')
      .delete()
      .eq('user_id', userId)
      .eq('endpoint', endpoint);
    if (error) throw error;
  }
}
