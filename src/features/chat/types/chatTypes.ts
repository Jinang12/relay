import { z } from 'zod';
import type { AttachmentMeta } from '@/features/chat/lib/messagePayload';
import type { Database, Json } from '@/types/database';

export type ChatThemeId = 'cobalt' | 'emerald' | 'violet' | 'amber' | 'rose' | 'slate';

export const CHAT_THEME_IDS: readonly ChatThemeId[] = [
  'cobalt',
  'emerald',
  'violet',
  'amber',
  'rose',
  'slate',
];

export const chatThemeSchema = z.enum(['cobalt', 'emerald', 'violet', 'amber', 'rose', 'slate']);

export interface ChatThemePalette {
  id: ChatThemeId;
  label: string;
  lightBg: string;
  lightInk: string;
  darkBg: string;
  darkInk: string;
}

export const CHAT_THEMES: Record<ChatThemeId, ChatThemePalette> = {
  cobalt: {
    id: 'cobalt',
    label: 'Cobalt',
    lightBg: '#2B4BF2',
    lightInk: '#FFFFFF',
    darkBg: '#7389FF',
    darkInk: '#0D0F11',
  },
  emerald: {
    id: 'emerald',
    label: 'Emerald',
    lightBg: '#067647',
    lightInk: '#FFFFFF',
    darkBg: '#3CCB7F',
    darkInk: '#0D0F11',
  },
  violet: {
    id: 'violet',
    label: 'Violet',
    lightBg: '#6938EF',
    lightInk: '#FFFFFF',
    darkBg: '#A48AFB',
    darkInk: '#0D0F11',
  },
  amber: {
    id: 'amber',
    label: 'Amber',
    lightBg: '#B54708',
    lightInk: '#FFFFFF',
    darkBg: '#F79009',
    darkInk: '#0D0F11',
  },
  rose: {
    id: 'rose',
    label: 'Rose',
    lightBg: '#C01048',
    lightInk: '#FFFFFF',
    darkBg: '#F67096',
    darkInk: '#0D0F11',
  },
  slate: {
    id: 'slate',
    label: 'Graphite',
    lightBg: '#344054',
    lightInk: '#FFFFFF',
    darkBg: '#98A2B3',
    darkInk: '#0D0F11',
  },
};

export function normalizeChatTheme(value: string | null | undefined): ChatThemeId {
  const parsed = chatThemeSchema.safeParse(value);
  return parsed.success ? parsed.data : 'cobalt';
}

export function getChatThemeColors(themeId: ChatThemeId, appTheme: 'light' | 'dark') {
  const palette = CHAT_THEMES[themeId];
  return appTheme === 'dark'
    ? { background: palette.darkBg, ink: palette.darkInk }
    : { background: palette.lightBg, ink: palette.lightInk };
}

export const messageInputSchema = z.object({
  body: z
    .string()
    .transform((v) => v.trim())
    .refine((v) => v.length >= 1, { error: 'Type a message first.' })
    .refine((v) => v.length <= 4000, { error: 'Message must be 4,000 characters or fewer.' }),
});

export type ListConversationRow =
  Database['public']['Functions']['list_conversations']['Returns'][number];

export type RawMessageRow = Database['public']['Tables']['messages']['Row'];

export interface MessageReactionRow {
  message_id: number;
  user_id: string;
  emoji: string;
}

export interface ConversationSummary {
  conversationId: string;
  type: 'direct' | 'group';
  displayName: string;
  otherUserId: string | null;
  otherUsername: string | null;
  otherAvatarPath: string | null;
  otherLastReadMessageId: number | null;
  otherLastSeenAt: string | null;
  chatTheme: ChatThemeId;
  unreadCount: number;
  lastMessageAt: string | null;
  lastMessageId: number | null;
  lastMessageSenderId: string | null;
  lastPreviewText: string;
  lastMessageLocked: boolean;
  currentKeyVersion: number;
}

export type MessageKind = Database['public']['Enums']['message_kind'];

export interface ReplyPreview {
  messageId: number;
  senderId: string;
  senderName: string;
  text: string;
}

export interface EditingTarget {
  messageId: number;
  clientId: string;
  originalText: string;
}

export interface StagedAttachmentInput {
  kind: 'image' | 'file' | 'voice';
  name: string;
  mimeType: string;
  bytes: Uint8Array;
  width?: number;
  height?: number;
  durationMs?: number;
  waveform?: number[];
}

export interface DecryptedMessage {
  id: number;
  clientId: string;
  conversationId: string;
  senderId: string;
  kind: MessageKind;
  keyVersion: number;
  replyToId: number | null;
  createdAt: string;
  editedAt: string | null;
  deletedAt: string | null;
  text: string;
  attachments: AttachmentMeta[];
  decryptStatus: 'ok' | 'locked' | 'unavailable';
  reactions: MessageReactionRow[];
  isLive: boolean;
}

export interface PendingMessage {
  clientId: string;
  conversationId: string;
  senderId: string;
  kind: MessageKind;
  replyToId: number | null;
  text: string;
  createdAt: string;
  status: 'sending' | 'failed';
  uploadProgress?: number;
  stagedAttachment?: StagedAttachmentInput;
  errorMessage?: string;
}

export interface BroadcastChangePayload {
  operation: 'INSERT' | 'UPDATE' | 'DELETE';
  record: Record<string, Json | undefined> | null;
  old_record: Record<string, Json | undefined> | null;
}

export function isUserRecentlyActive(lastSeenAt: string | null | undefined): boolean {
  if (!lastSeenAt) return false;
  const elapsed = Date.now() - new Date(lastSeenAt).getTime();
  return elapsed >= -10_000 && elapsed <= 90_000;
}
