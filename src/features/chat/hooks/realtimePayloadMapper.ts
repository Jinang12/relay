import type { QueryClient } from '@tanstack/react-query';
import { decryptMessageRows } from '@/features/chat/api/messageMapper';
import {
  appendDecryptedMessagesToCache,
  applyReactionChangeToCache,
} from '@/features/chat/hooks/threadCacheHelpers';
import type { BroadcastChangePayload, RawMessageRow } from '@/features/chat/types/chatTypes';
import type { UnlockedIdentity } from '@/lib/crypto/identity';

export function handleRealtimeInsertChange(params: {
  payload: BroadcastChangePayload;
  conversationId: string;
  userId: string;
  identity: UnlockedIdentity | null;
  queryClient: QueryClient;
  onPeerMessageReceived: (senderId: string) => void;
}) {
  const { payload, conversationId, userId, identity, queryClient, onPeerMessageReceived } = params;
  const rec = payload.record;
  if (!rec) return;
  const isUnlocked = Boolean(identity);

  if (typeof rec.ciphertext === 'string') {
    const raw = rec as unknown as RawMessageRow;
    if (raw.sender_id !== userId) {
      onPeerMessageReceived(raw.sender_id);
    }
    void decryptMessageRows({
      rows: [raw],
      reactionsByMessageId: new Map(),
      myUserId: userId,
      myIdentity: identity,
      markAsLive: true,
    }).then((decoded) => {
      appendDecryptedMessagesToCache({
        queryClient,
        conversationId,
        isUnlocked,
        incoming: decoded,
      });
      void queryClient.invalidateQueries({ queryKey: ['conversations', userId] });
    });
    return;
  }

  if (typeof rec.emoji === 'string' && typeof rec.message_id === 'number') {
    applyReactionChangeToCache({
      queryClient,
      conversationId,
      isUnlocked,
      messageId: rec.message_id,
      userId: typeof rec.user_id === 'string' ? rec.user_id : '',
      emoji: rec.emoji,
      mode: 'add',
    });
  }
}

export function handleRealtimeUpdateChange(params: {
  payload: BroadcastChangePayload;
  conversationId: string;
  userId: string;
  identity: UnlockedIdentity | null;
  queryClient: QueryClient;
}) {
  const { payload, conversationId, userId, identity, queryClient } = params;
  const rec = payload.record;
  if (!rec || typeof rec.ciphertext !== 'string') return;
  const raw = rec as unknown as RawMessageRow;
  const isUnlocked = Boolean(identity);

  void decryptMessageRows({
    rows: [raw],
    reactionsByMessageId: new Map(),
    myUserId: userId,
    myIdentity: identity,
    markAsLive: false,
  }).then((decoded) => {
    appendDecryptedMessagesToCache({ queryClient, conversationId, isUnlocked, incoming: decoded });
    void queryClient.invalidateQueries({ queryKey: ['conversations', userId] });
  });
}

export function handleRealtimeDeleteChange(params: {
  payload: BroadcastChangePayload;
  conversationId: string;
  isUnlocked: boolean;
  queryClient: QueryClient;
}) {
  const { payload, conversationId, isUnlocked, queryClient } = params;
  const oldRec = payload.old_record;
  if (!oldRec || typeof oldRec.emoji !== 'string' || typeof oldRec.message_id !== 'number') {
    return;
  }
  applyReactionChangeToCache({
    queryClient,
    conversationId,
    isUnlocked,
    messageId: oldRec.message_id,
    userId: typeof oldRec.user_id === 'string' ? oldRec.user_id : '',
    emoji: oldRec.emoji,
    mode: 'remove',
  });
}
