import { fetchConversationMembersApi, uploadGroupPhotoApi } from '@/features/chat/api/groupApi';
import {
  encryptSystemMessagePayload,
  insertEncryptedSystemMessageApi,
  wrapFreshKeyForMemberIds,
} from '@/features/chat/api/groupCryptoHelpers';
import { type GroupRole, groupTitleSchema } from '@/features/chat/types/chatTypes';
import { ensureConversationKey } from '@/features/crypto/api/conversationKeyApi';
import type { UnlockedIdentity } from '@/lib/crypto/identity';
import { supabase } from '@/lib/supabase';

export async function removeOrLeaveGroupMemberApi(params: {
  conversationId: string;
  targetUserId: string;
  targetName: string;
  actorName: string;
  myUserId: string;
  myIdentity: UnlockedIdentity | null;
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

  const isLeaving = params.targetUserId === params.myUserId;
  const remainingIds = members.filter((m) => m.userId !== params.targetUserId).map((m) => m.userId);
  const nextVersion = conv.current_key_version + 1;

  let wrappedEntries: Array<{ user_id: string; wrapped_key: string; iv: string }> = [];
  let sysClientId: string | undefined;
  let sysCipher: { ciphertext: string; iv: string } | undefined;

  if (params.myIdentity && remainingIds.length > 0) {
    const wrapped = await wrapFreshKeyForMemberIds({
      conversationId: params.conversationId,
      keyVersion: nextVersion,
      memberIds: remainingIds,
      myIdentity: params.myIdentity,
    });
    wrappedEntries = wrapped.wrappedEntries;
    sysClientId = crypto.randomUUID();
    sysCipher = await encryptSystemMessagePayload({
      conversationId: params.conversationId,
      senderId: params.myUserId,
      clientId: sysClientId,
      keyVersion: nextVersion,
      key: wrapped.rawKey,
      text: isLeaving
        ? `${params.actorName} left the group`
        : `${params.actorName} removed ${params.targetName}`,
    });
  }

  const { data: actualVersion, error } = await supabase.rpc('remove_member', {
    p_conversation_id: params.conversationId,
    p_user_id: params.targetUserId,
    p_wrapped_keys: wrappedEntries,
    p_system_client_id: sysClientId,
    p_system_ciphertext: sysCipher?.ciphertext,
    p_system_iv: sysCipher?.iv,
  });
  if (error) throw error;

  if (!isLeaving && params.myIdentity && actualVersion !== nextVersion) {
    await ensureConversationKey({
      conversationId: params.conversationId,
      myUserId: params.myUserId,
      myIdentity: params.myIdentity,
      forceRotate: true,
    });
  }
}

export async function updateGroupMemberRoleApi(params: {
  conversationId: string;
  userId: string;
  role: GroupRole;
  actorName: string;
  targetName: string;
  myUserId: string;
  myIdentity: UnlockedIdentity | null;
}): Promise<void> {
  const { error } = await supabase.rpc('update_group_member_role', {
    p_conversation_id: params.conversationId,
    p_user_id: params.userId,
    p_role: params.role,
  });
  if (error) throw error;

  if (params.myIdentity) {
    await insertEncryptedSystemMessageApi({
      conversationId: params.conversationId,
      senderId: params.myUserId,
      myIdentity: params.myIdentity,
      text:
        params.role === 'admin'
          ? `${params.actorName} made ${params.targetName} an admin`
          : `${params.actorName} removed admin from ${params.targetName}`,
    });
  }
}

export async function transferGroupOwnershipApi(params: {
  conversationId: string;
  newOwnerId: string;
  actorName: string;
  targetName: string;
  myUserId: string;
  myIdentity: UnlockedIdentity | null;
}): Promise<void> {
  const { error } = await supabase.rpc('transfer_group_ownership', {
    p_conversation_id: params.conversationId,
    p_new_owner_id: params.newOwnerId,
  });
  if (error) throw error;

  if (params.myIdentity) {
    await insertEncryptedSystemMessageApi({
      conversationId: params.conversationId,
      senderId: params.myUserId,
      myIdentity: params.myIdentity,
      text: `${params.actorName} transferred ownership to ${params.targetName}`,
    });
  }
}

export async function updateGroupProfileApi(params: {
  conversationId: string;
  title: string;
  avatarBlob?: Blob | null;
  myUserId: string;
  actorName: string;
  myIdentity: UnlockedIdentity | null;
}): Promise<void> {
  const cleanTitle = groupTitleSchema.parse(params.title);
  const avatarPath = params.avatarBlob
    ? await uploadGroupPhotoApi(params.myUserId, params.avatarBlob)
    : undefined;
  const payload = avatarPath
    ? { title: cleanTitle, avatar_path: avatarPath }
    : { title: cleanTitle };
  const { error } = await supabase
    .from('conversations')
    .update(payload)
    .eq('id', params.conversationId);
  if (error) throw error;

  if (params.myIdentity) {
    await insertEncryptedSystemMessageApi({
      conversationId: params.conversationId,
      senderId: params.myUserId,
      myIdentity: params.myIdentity,
      text: `${params.actorName} updated the group details`,
    });
  }
}
