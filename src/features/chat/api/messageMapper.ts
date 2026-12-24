import { decryptMessageWithVersionKey } from '@/features/chat/api/keyCacheApi';
import { decodeMessageEnvelope, type DecodedEnvelope } from '@/features/chat/lib/messagePayload';
import type {
  DecryptedMessage,
  MessageReactionRow,
  RawMessageRow,
} from '@/features/chat/types/chatTypes';
import type { UnlockedIdentity } from '@/lib/crypto/identity';
import { supabase } from '@/lib/supabase';

export async function hydrateReactionsForMessages(
  messageIds: number[],
): Promise<Map<number, MessageReactionRow[]>> {
  const byMessage = new Map<number, MessageReactionRow[]>();
  if (messageIds.length === 0) {
    return byMessage;
  }

  const { data, error } = await supabase
    .from('message_reactions')
    .select('message_id, user_id, emoji')
    .in('message_id', messageIds);

  if (error) {
    throw error;
  }

  for (const row of data) {
    const list = byMessage.get(row.message_id) ?? [];
    list.push({ message_id: row.message_id, user_id: row.user_id, emoji: row.emoji });
    byMessage.set(row.message_id, list);
  }
  return byMessage;
}

export async function decryptMessageRows(params: {
  rows: RawMessageRow[];
  reactionsByMessageId: Map<number, MessageReactionRow[]>;
  myUserId: string;
  myIdentity: UnlockedIdentity | null;
  markAsLive: boolean;
}): Promise<DecryptedMessage[]> {
  return Promise.all(
    params.rows.map(async (row) => {
      if (row.deleted_at) {
        return {
          id: row.id,
          clientId: row.client_id,
          conversationId: row.conversation_id,
          senderId: row.sender_id,
          kind: row.kind,
          keyVersion: row.key_version,
          replyToId: row.reply_to_id,
          createdAt: row.created_at,
          editedAt: row.edited_at,
          deletedAt: row.deleted_at,
          text: 'Message deleted',
          attachments: [],
          decryptStatus: 'ok',
          reactions: params.reactionsByMessageId.get(row.id) ?? [],
          isLive: params.markAsLive,
        };
      }

      const decoded = await decryptMessageWithVersionKey({
        userId: params.myUserId,
        conversationId: row.conversation_id,
        senderId: row.sender_id,
        clientId: row.client_id,
        keyVersion: row.key_version,
        ciphertext: row.ciphertext,
        iv: row.iv,
        identity: params.myIdentity,
      });

      const envelope: DecodedEnvelope =
        decoded.status === 'ok'
          ? decodeMessageEnvelope(decoded.text)
          : { text: decoded.text, attachments: [] };

      return {
        id: row.id,
        clientId: row.client_id,
        conversationId: row.conversation_id,
        senderId: row.sender_id,
        kind: row.kind,
        keyVersion: row.key_version,
        replyToId: row.reply_to_id,
        createdAt: row.created_at,
        editedAt: row.edited_at,
        deletedAt: row.deleted_at,
        text: envelope.text,
        attachments: envelope.attachments,
        decryptStatus: decoded.status,
        reactions: params.reactionsByMessageId.get(row.id) ?? [],
        isLive: params.markAsLive,
      };
    }),
  );
}
