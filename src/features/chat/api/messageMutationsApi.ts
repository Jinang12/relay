import {
  deleteStorageObjectsApi,
  downloadDecryptedAttachmentApi,
} from '@/features/chat/api/attachmentApi';
import { cacheConversationVersionKey } from '@/features/chat/api/keyCacheApi';
import { sendEncryptedMessageApi } from '@/features/chat/api/messageApi';
import { encodeMessageEnvelope } from '@/features/chat/lib/messagePayload';
import type { DecryptedMessage, RawMessageRow } from '@/features/chat/types/chatTypes';
import { ensureConversationKey } from '@/features/crypto/api/conversationKeyApi';
import type { UnlockedIdentity } from '@/lib/crypto/identity';
import { encryptMessage } from '@/lib/crypto/messageCrypto';
import { supabase } from '@/lib/supabase';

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

export async function editMessageApi(params: {
  messageId: number;
  conversationId: string;
  senderId: string;
  clientId: string;
  myIdentity: UnlockedIdentity;
  newText: string;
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

  const encrypted = await encryptMessage(key, encodeMessageEnvelope({ text: params.newText }), {
    conversationId: params.conversationId,
    senderId: params.senderId,
    clientId: params.clientId,
    keyVersion,
  });

  const { data, error } = await supabase
    .from('messages')
    .update({
      ciphertext: encrypted.ciphertext,
      iv: encrypted.iv,
      key_version: keyVersion,
      edited_at: new Date().toISOString(),
    })
    .eq('id', params.messageId)
    .select('*')
    .single();

  if (error) throw error;
  return data;
}

export async function deleteMessageForEveryoneApi(messageId: number): Promise<void> {
  const { data: paths, error } = await supabase.rpc('delete_message_for_everyone', {
    p_message_id: messageId,
  });
  if (error) throw error;
  if (paths.length > 0) {
    await deleteStorageObjectsApi(paths);
  }
}

export async function forwardMessageApi(params: {
  sourceMessage: DecryptedMessage;
  targetConversationId: string;
  senderId: string;
  myIdentity: UnlockedIdentity;
}): Promise<RawMessageRow> {
  const firstAtt = params.sourceMessage.attachments[0];
  if (!firstAtt) {
    return sendEncryptedMessageApi({
      conversationId: params.targetConversationId,
      senderId: params.senderId,
      myIdentity: params.myIdentity,
      plaintext: params.sourceMessage.text,
      clientId: crypto.randomUUID(),
      replyToId: null,
    });
  }

  const blob = await downloadDecryptedAttachmentApi({
    storagePath: firstAtt.storagePath,
    fileKeyBase64: firstAtt.fileKeyBase64,
    iv: firstAtt.iv,
    mimeType: firstAtt.mimeType,
    conversationId: params.sourceMessage.conversationId,
    senderId: params.sourceMessage.senderId,
    clientId: params.sourceMessage.clientId,
  });
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const attKind =
    params.sourceMessage.kind === 'voice' || params.sourceMessage.kind === 'image'
      ? params.sourceMessage.kind
      : 'file';

  return sendEncryptedMessageApi({
    conversationId: params.targetConversationId,
    senderId: params.senderId,
    myIdentity: params.myIdentity,
    plaintext: params.sourceMessage.text,
    clientId: crypto.randomUUID(),
    replyToId: null,
    stagedAttachment: {
      kind: attKind,
      name: firstAtt.name,
      mimeType: firstAtt.mimeType,
      bytes,
      width: firstAtt.width,
      height: firstAtt.height,
      durationMs: firstAtt.durationMs,
      waveform: firstAtt.waveform,
    },
  });
}
