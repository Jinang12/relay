import { decryptMessageRows, hydrateReactionsForMessages } from '@/features/chat/api/messageMapper';
import type { DecryptedMessage } from '@/features/chat/types/chatTypes';
import type { UnlockedIdentity } from '@/lib/crypto/identity';
import { supabase } from '@/lib/supabase';

export async function fetchStarredMessageIdsApi(userId: string): Promise<number[]> {
  const { data, error } = await supabase
    .from('starred_messages')
    .select('message_id')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(200);
  if (error) throw error;
  return data.map((r) => r.message_id);
}

export async function toggleStarMessageApi(params: {
  userId: string;
  messageId: number;
  star: boolean;
}): Promise<void> {
  if (params.star) {
    const { error } = await supabase
      .from('starred_messages')
      .upsert(
        { user_id: params.userId, message_id: params.messageId },
        { onConflict: 'user_id,message_id' },
      );
    if (error) throw error;
    return;
  }

  const { error } = await supabase
    .from('starred_messages')
    .delete()
    .eq('user_id', params.userId)
    .eq('message_id', params.messageId);
  if (error) throw error;
}

export async function fetchStarredMessagesApi(params: {
  userId: string;
  identity: UnlockedIdentity | null;
}): Promise<DecryptedMessage[]> {
  const ids = await fetchStarredMessageIdsApi(params.userId);
  if (ids.length === 0) return [];

  const { data, error } = await supabase
    .from('messages')
    .select('*')
    .in('id', ids)
    .is('deleted_at', null)
    .order('id', { ascending: false });
  if (error) throw error;

  const reactions = await hydrateReactionsForMessages(data.map((m) => m.id));
  return decryptMessageRows({
    rows: data,
    reactionsByMessageId: reactions,
    myUserId: params.userId,
    myIdentity: params.identity,
    markAsLive: false,
  });
}

export async function fetchSharedMediaMessagesApi(params: {
  conversationId: string;
  userId: string;
  identity: UnlockedIdentity | null;
}): Promise<DecryptedMessage[]> {
  const { data, error } = await supabase
    .from('messages')
    .select('*')
    .eq('conversation_id', params.conversationId)
    .in('kind', ['image', 'file', 'voice'])
    .is('deleted_at', null)
    .order('id', { ascending: false })
    .limit(60);
  if (error) throw error;

  return decryptMessageRows({
    rows: data,
    reactionsByMessageId: new Map(),
    myUserId: params.userId,
    myIdentity: params.identity,
    markAsLive: false,
  });
}
