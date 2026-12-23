import { cacheConversationVersionKey } from '@/features/chat/api/keyCacheApi';
import { decryptMessageRows, hydrateReactionsForMessages } from '@/features/chat/api/messageMapper';
import type { DecryptedMessage, RawMessageRow } from '@/features/chat/types/chatTypes';
import { ensureConversationKey } from '@/features/crypto/api/conversationKeyApi';
import type { UnlockedIdentity } from '@/lib/crypto/identity';
import { encryptMessage } from '@/lib/crypto/messageCrypto';
import { supabase } from '@/lib/supabase';

export const MESSAGE_PAGE_SIZE = 30;

export async function fetchMessagesPageApi(params: {
  conversationId: string;
  beforeId: number | null;
  limit?: number;
  myUserId: string;
  myIdentity: UnlockedIdentity | null;
}): Promise<{ items: DecryptedMessage[]; hasMore: boolean }> {
  const pageSize = params.limit ?? MESSAGE_PAGE_SIZE;
  let query = supabase
    .from('messages')
    .select('*')
    .eq('conversation_id', params.conversationId)
    .order('id', { ascending: false })
    .limit(pageSize + 1);

  if (params.beforeId !== null) {
    query = query.lt('id', params.beforeId);
  }

  const { data, error } = await query;
  if (error) {
    throw error;
  }

  const hasMore = data.length > pageSize;
  const pageRows = data.slice(0, pageSize).reverse();
  const reactions = await hydrateReactionsForMessages(pageRows.map((m) => m.id));
  const items = await decryptMessageRows({
    rows: pageRows,
    reactionsByMessageId: reactions,
    myUserId: params.myUserId,
    myIdentity: params.myIdentity,
    markAsLive: false,
  });

  return { items, hasMore };
}

export async function fetchMessagesAfterIdApi(params: {
  conversationId: string;
  afterId: number;
  myUserId: string;
  myIdentity: UnlockedIdentity | null;
}): Promise<DecryptedMessage[]> {
  const { data, error } = await supabase
    .from('messages')
    .select('*')
    .eq('conversation_id', params.conversationId)
    .gt('id', params.afterId)
    .order('id', { ascending: true })
    .limit(100);

  if (error) {
    throw error;
  }
  if (data.length === 0) {
    return [];
  }
  const reactions = await hydrateReactionsForMessages(data.map((m) => m.id));
  return decryptMessageRows({
    rows: data,
    reactionsByMessageId: reactions,
    myUserId: params.myUserId,
    myIdentity: params.myIdentity,
    markAsLive: true,
  });
}

export async function sendEncryptedMessageApi(params: {
  conversationId: string;
  senderId: string;
  myIdentity: UnlockedIdentity;
  plaintext: string;
  clientId: string;
  replyToId: number | null;
}): Promise<RawMessageRow> {
  const { keyVersion, key } = await ensureConversationKey({
    conversationId: params.conversationId,
    myUserId: params.senderId,
    myIdentity: params.myIdentity,
  });

  cacheConversationVersionKey({
    userId: params.senderId,
    conversationId: params.conversationId,
    keyVersion,
    key,
  });

  const encrypted = await encryptMessage(key, params.plaintext, {
    conversationId: params.conversationId,
    senderId: params.senderId,
    clientId: params.clientId,
    keyVersion,
  });

  const { data, error } = await supabase
    .from('messages')
    .insert({
      conversation_id: params.conversationId,
      sender_id: params.senderId,
      client_id: params.clientId,
      kind: 'text',
      ciphertext: encrypted.ciphertext,
      iv: encrypted.iv,
      key_version: keyVersion,
      reply_to_id: params.replyToId,
    })
    .select('*')
    .single();

  if (error) {
    throw error;
  }
  return data;
}

export async function toggleReactionApi(params: {
  messageId: number;
  userId: string;
  emoji: string;
  remove: boolean;
}): Promise<void> {
  if (params.remove) {
    const { error } = await supabase
      .from('message_reactions')
      .delete()
      .eq('message_id', params.messageId)
      .eq('user_id', params.userId)
      .eq('emoji', params.emoji);
    if (error) throw error;
    return;
  }

  const { error } = await supabase.from('message_reactions').insert({
    message_id: params.messageId,
    user_id: params.userId,
    emoji: params.emoji,
  });
  if (error) throw error;
}
