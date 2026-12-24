import { z } from 'zod';
import type { AttachmentMeta } from '@/features/chat/lib/messagePayload';
import type { ChatThemeId } from '@/features/chat/types/chatThemeTypes';
import type { Database, Json } from '@/types/database';

export {
  CHAT_THEME_IDS,
  CHAT_THEMES,
  chatThemeSchema,
  getChatThemeColors,
  normalizeChatTheme,
  type ChatThemeId,
  type ChatThemePalette,
} from '@/features/chat/types/chatThemeTypes';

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

export type GroupRole = Database['public']['Enums']['conversation_role'];

export interface GroupMemberInfo {
  userId: string;
  username: string;
  displayName: string;
  avatarPath: string | null;
  role: GroupRole;
  joinedAt: string;
  lastReadMessageId: number | null;
  lastDeliveredMessageId: number | null;
  lastSeenAt: string | null;
  hasPublicKey: boolean;
}

export const groupTitleSchema = z
  .string()
  .transform((v) => v.trim())
  .refine((v) => v.length >= 1, { error: 'Enter a group name.' })
  .refine((v) => v.length <= 100, { error: 'Group name must be 100 characters or fewer.' });

export interface ConversationSummary {
  conversationId: string;
  type: 'direct' | 'group';
  displayName: string;
  avatarPath: string | null;
  myRole: GroupRole;
  otherUserId: string | null;
  otherUsername: string | null;
  otherAvatarPath: string | null;
  otherLastReadMessageId: number | null;
  otherLastSeenAt: string | null;
  chatTheme: ChatThemeId;
  pinnedAt: string | null;
  mutedUntil: string | null;
  archivedAt: string | null;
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

export function isConversationMuted(mutedUntil: string | null | undefined): boolean {
  if (!mutedUntil) return false;
  return new Date(mutedUntil).getTime() > Date.now();
}

export const reportSchema = z.object({
  reason: z.enum(['spam', 'harassment', 'csam', 'malware', 'other']),
  details: z
    .string()
    .transform((v) => v.trim())
    .refine((v) => v.length <= 1000, { error: 'Details must be 1,000 characters or fewer.' }),
});

export type ReportReason = z.infer<typeof reportSchema>['reason'];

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
