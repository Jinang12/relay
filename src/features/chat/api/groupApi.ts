import {
  insertEncryptedSystemMessageApi,
  wrapFreshKeyForMemberIds,
} from '@/features/chat/api/groupCryptoHelpers';
import { cacheConversationVersionKey } from '@/features/chat/api/keyCacheApi';
import { type GroupMemberInfo, groupTitleSchema } from '@/features/chat/types/chatTypes';
import { ensureConversationKey } from '@/features/crypto/api/conversationKeyApi';
import type { UnlockedIdentity } from '@/lib/crypto/identity';
import { supabase } from '@/lib/supabase';

export async function uploadGroupPhotoApi(myUserId: string, blob: Blob): Promise<string> {
  const storagePath = `${myUserId}/group-${crypto.randomUUID()}.webp`;
  const { error } = await supabase.storage.from('avatars').upload(storagePath, blob, {
    contentType: 'image/webp',
    upsert: false,
  });
  if (error) throw error;
  return storagePath;
}

export async function fetchConversationMembersApi(
  conversationId: string,
): Promise<GroupMemberInfo[]> {
  const { data, error } = await supabase.rpc('get_conversation_members', {
    p_conversation_id: conversationId,
  });
  if (error) throw error;
  return data.map((row) => ({
    userId: row.user_id,
    username: row.username,
    displayName: row.display_name,
    avatarPath: row.avatar_path,
    role: row.role,
    joinedAt: row.joined_at,
    lastReadMessageId: row.last_read_message_id,
    lastDeliveredMessageId: row.last_delivered_message_id,
    lastSeenAt: row.last_seen_at,
    hasPublicKey: row.has_public_key,
  }));
}

export async function createGroupChatApi(params: {
  title: string;
  memberIds: string[];
  myUserId: string;
  actorName: string;
  myIdentity: UnlockedIdentity;
  avatarBlob?: Blob | null;
}): Promise<string> {
  const title = groupTitleSchema.parse(params.title);
  const avatarPath = params.avatarBlob
    ? await uploadGroupPhotoApi(params.myUserId, params.avatarBlob)
    : undefined;

  const { data: conversationId, error } = await supabase.rpc('create_group', {
    p_title: title,
    p_member_ids: params.memberIds,
    p_wrapped_keys: [],
    p_avatar_path: avatarPath,
  });
  if (error) throw error;

  const allMemberIds = [params.myUserId, ...params.memberIds];
  const { rawKey, wrappedEntries } = await wrapFreshKeyForMemberIds({
    conversationId,
    keyVersion: 2,
    memberIds: allMemberIds,
    myIdentity: params.myIdentity,
  });

  const rotRes = await supabase.rpc('rotate_conversation_key', {
    p_conversation_id: conversationId,
    p_wrapped_keys: wrappedEntries,
    p_expected_key_version: 1,
  });
  if (rotRes.error) throw rotRes.error;

  cacheConversationVersionKey({
    userId: params.myUserId,
    conversationId,
    keyVersion: rotRes.data,
    key: rawKey,
  });

  await insertEncryptedSystemMessageApi({
    conversationId,
    senderId: params.myUserId,
    myIdentity: params.myIdentity,
    text: `${params.actorName} created "${title}"`,
  });

  return conversationId;
}

export async function addGroupMemberApi(params: {
  conversationId: string;
  userIdToAdd: string;
  targetName: string;
  actorName: string;
  myUserId: string;
  myIdentity: UnlockedIdentity;
}): Promise<void> {
  const [{ data: conv, error: convErr }, members] = await Promise.all([
    supabase
      .from('conversations')
      .select('current_key_version')
      .eq('id', params.conversationId)
      .single(),
    fetchConversationMembersApi(params.conversationId),
  ]);
  if (convErr) throw convErr;

  const nextVersion = conv.current_key_version + 1;
  const memberIds = [...members.map((m) => m.userId), params.userIdToAdd];
  const { rawKey, wrappedEntries } = await wrapFreshKeyForMemberIds({
    conversationId: params.conversationId,
    keyVersion: nextVersion,
    memberIds,
    myIdentity: params.myIdentity,
  });

  const { data: actualVersion, error } = await supabase.rpc('add_member', {
    p_conversation_id: params.conversationId,
    p_user_id: params.userIdToAdd,
    p_wrapped_keys: wrappedEntries,
  });
  if (error) throw error;

  if (actualVersion === nextVersion) {
    cacheConversationVersionKey({
      userId: params.myUserId,
      conversationId: params.conversationId,
      keyVersion: actualVersion,
      key: rawKey,
    });
  } else {
    await ensureConversationKey({
      conversationId: params.conversationId,
      myUserId: params.myUserId,
      myIdentity: params.myIdentity,
      forceRotate: true,
    });
  }

  await insertEncryptedSystemMessageApi({
    conversationId: params.conversationId,
    senderId: params.myUserId,
    myIdentity: params.myIdentity,
    text: `${params.actorName} added ${params.targetName}`,
  });
}
