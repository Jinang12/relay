import { uploadEncryptedAttachmentApi } from '@/features/chat/api/attachmentApi';
import { cacheConversationVersionKey } from '@/features/chat/api/keyCacheApi';
import { decryptMessageRows, hydrateReactionsForMessages } from '@/features/chat/api/messageMapper';
import { type AttachmentMeta, encodeMessageEnvelope } from '@/features/chat/lib/messagePayload';
import type {
  DecryptedMessage,
  RawMessageRow,
  StagedAttachmentInput,
} from '@/features/chat/types/chatTypes';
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
  stagedAttachment?: StagedAttachmentInput;
  onUploadProgress?: (pct: number) => void;
  signal?: AbortSignal;
}): Promise<RawMessageRow> {
  let attachmentMeta: AttachmentMeta | undefined;
  let uploadedCipherInfo: { storagePath: string; cipherSizeBytes: number; iv: string } | undefined;

  if (params.stagedAttachment) {
    const uploaded = await uploadEncryptedAttachmentApi({
      conversationId: params.conversationId,
      senderId: params.senderId,
      clientId: params.clientId,
      plaintextBytes: params.stagedAttachment.bytes,
      onProgress: (pct) => {
        params.onUploadProgress?.(pct);
      },
      signal: params.signal,
    });
    uploadedCipherInfo = uploaded;
    attachmentMeta = {
      storagePath: uploaded.storagePath,
      name: params.stagedAttachment.name,
      mimeType: params.stagedAttachment.mimeType,
      sizeBytes: params.stagedAttachment.bytes.byteLength,
      fileKeyBase64: uploaded.fileKeyBase64,
      iv: uploaded.iv,
      width: params.stagedAttachment.width,
      height: params.stagedAttachment.height,
      durationMs: params.stagedAttachment.durationMs,
      waveform: params.stagedAttachment.waveform,
    };
  }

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

  const payloadString = encodeMessageEnvelope({
    text: params.plaintext,
    attachments: attachmentMeta ? [attachmentMeta] : undefined,
  });

  const encrypted = await encryptMessage(key, payloadString, {
    conversationId: params.conversationId,
    senderId: params.senderId,
    clientId: params.clientId,
    keyVersion,
  });

  const kind = params.stagedAttachment?.kind ?? 'text';
  const { data, error } = await supabase
    .from('messages')
    .insert({
      conversation_id: params.conversationId,
      sender_id: params.senderId,
      client_id: params.clientId,
      kind,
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

  if (uploadedCipherInfo) {
    const attInsert = await supabase.from('attachments').insert({
      message_id: data.id,
      storage_path: uploadedCipherInfo.storagePath,
      size_bytes: uploadedCipherInfo.cipherSizeBytes,
      iv: uploadedCipherInfo.iv,
      mime_type: 'application/octet-stream',
    });
    if (attInsert.error) {
      throw attInsert.error;
    }
  }

  return data;
}
