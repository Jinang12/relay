import type { ChatThemeId, ListConversationRow } from '@/features/chat/types/chatTypes';
import { fetchPublicKeysForUsers } from '@/features/crypto/api/cryptoApi';
import { generateConversationKey, wrapConversationKey } from '@/lib/crypto/conversationKey';
import type { UnlockedIdentity } from '@/lib/crypto/identity';
import { supabase } from '@/lib/supabase';

export interface SearchUserMatch {
  id: string;
  username: string;
  displayName: string;
  avatarPath: string | null;
}

export async function listConversationsApi(): Promise<ListConversationRow[]> {
  const { data, error } = await supabase.rpc('list_conversations');
  if (error) {
    throw error;
  }
  return data;
}

export async function searchUsersApi(query: string): Promise<SearchUserMatch[]> {
  const cleaned = query.trim().replace(/^@/, '');
  if (!cleaned) {
    return [];
  }
  const { data, error } = await supabase.rpc('search_profiles', {
    p_query: cleaned,
    p_limit: 20,
  });
  if (error) {
    throw error;
  }
  return data.map((row) => ({
    id: row.id,
    username: row.username,
    displayName: row.display_name,
    avatarPath: row.avatar_path,
  }));
}

export async function getOrCreateDirectChatApi(params: {
  myUserId: string;
  otherUserId: string;
  myIdentity: UnlockedIdentity;
}): Promise<string> {
  const { myUserId, otherUserId, myIdentity } = params;
  const existing = await listConversationsApi();
  const matched = existing.find(
    (item) => item.type === 'direct' && item.other_user_id === otherUserId,
  );
  if (matched) {
    return matched.conversation_id;
  }

  const pubKeys = await fetchPublicKeysForUsers([otherUserId]);
  const peerJwk = pubKeys.get(otherUserId);
  const rawConvKey = await generateConversationKey();
  const draftConvId = crypto.randomUUID();

  const myWrap = await wrapConversationKey(
    rawConvKey,
    myIdentity.privateKey,
    myIdentity.publicJwk,
    draftConvId,
    1,
  );

  const peerWrap = peerJwk
    ? await wrapConversationKey(rawConvKey, myIdentity.privateKey, peerJwk, draftConvId, 1)
    : null;

  const { data: realConvId, error } = await supabase.rpc('get_or_create_direct', {
    p_other_user_id: otherUserId,
    p_my_wrapped_key: myWrap.wrappedKey,
    p_my_iv: myWrap.iv,
    p_other_wrapped_key: peerWrap?.wrappedKey,
    p_other_iv: peerWrap?.iv,
  });
  if (error) {
    throw error;
  }

  const finalKey = await generateConversationKey();
  const finalMyWrap = await wrapConversationKey(
    finalKey,
    myIdentity.privateKey,
    myIdentity.publicJwk,
    realConvId,
    2,
  );
  const wrappedEntries: Array<{ user_id: string; wrapped_key: string; iv: string }> = [
    { user_id: myUserId, wrapped_key: finalMyWrap.wrappedKey, iv: finalMyWrap.iv },
  ];
  if (peerJwk) {
    const finalPeerWrap = await wrapConversationKey(
      finalKey,
      myIdentity.privateKey,
      peerJwk,
      realConvId,
      2,
    );
    wrappedEntries.push({
      user_id: otherUserId,
      wrapped_key: finalPeerWrap.wrappedKey,
      iv: finalPeerWrap.iv,
    });
  }

  const rotRes = await supabase.rpc('rotate_conversation_key', {
    p_conversation_id: realConvId,
    p_wrapped_keys: wrappedEntries,
    p_expected_key_version: 1,
  });
  if (rotRes.error && rotRes.error.code !== '40001') {
    throw rotRes.error;
  }

  return realConvId;
}

export async function updateChatThemeApi(params: {
  conversationId: string;
  userId: string;
  theme: ChatThemeId;
}): Promise<void> {
  const { error } = await supabase
    .from('conversation_members')
    .update({ chat_theme: params.theme })
    .eq('conversation_id', params.conversationId)
    .eq('user_id', params.userId);
  if (error) {
    throw error;
  }
}

export async function markReadApi(params: {
  conversationId: string;
  messageId: number;
}): Promise<void> {
  const { error } = await supabase.rpc('mark_read', {
    p_conversation_id: params.conversationId,
    p_message_id: params.messageId,
  });
  if (error) {
    throw error;
  }
}

export async function updateLastSeenApi(userId: string): Promise<void> {
  const { error } = await supabase
    .from('profiles')
    .update({ last_seen_at: new Date().toISOString() })
    .eq('id', userId);
  if (error) {
    throw error;
  }
}
