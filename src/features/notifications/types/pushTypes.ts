import { z } from 'zod';

export const pushSubscriptionInputSchema = z.object({
  endpoint: z.url().max(2048).startsWith('https://'),
  p256dh: z.string().min(1).max(512),
  auth: z.string().min(1).max(256),
});

export interface PushStatusState {
  supported: boolean;
  permission: NotificationPermission | 'unsupported';
  subscribed: boolean;
  configured: boolean;
}
