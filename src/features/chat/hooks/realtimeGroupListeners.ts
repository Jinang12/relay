import type { RealtimeChannel } from '@supabase/supabase-js';
import type { QueryClient } from '@tanstack/react-query';
import {
  handleRealtimeDeleteChange,
  handleRealtimeInsertChange,
  handleRealtimeUpdateChange,
} from '@/features/chat/hooks/realtimePayloadMapper';
import { useChatStore } from '@/features/chat/hooks/useChatStore';
import type { BroadcastChangePayload } from '@/features/chat/types/chatTypes';
import { ensureConversationKey } from '@/features/crypto/api/conversationKeyApi';
import type { UnlockedIdentity } from '@/lib/crypto/identity';

export function attachGroupBroadcastListeners(params: {
  channel: RealtimeChannel;
  conversationId: string;
  userId: string;
  getIdentity: () => UnlockedIdentity | null;
  queryClient: QueryClient;
  onPeerMessageReceived: (senderId: string) => void;
  onCatchUp: () => Promise<void>;
  onRemovedSelf?: () => void;
}): RealtimeChannel {
  const {
    channel,
    conversationId,
    userId,
    getIdentity,
    queryClient,
    onPeerMessageReceived,
    onCatchUp,
    onRemovedSelf,
  } = params;

  const refreshMembershipAndMessages = () => {
    void queryClient.invalidateQueries({ queryKey: ['conversation-members', conversationId] });
    void queryClient.invalidateQueries({ queryKey: ['conversations', userId] });
    void onCatchUp();
  };

  return channel
    .on('broadcast', { event: 'INSERT' }, (msg) => {
      handleRealtimeInsertChange({
        payload: msg.payload as BroadcastChangePayload,
        conversationId,
        userId,
        identity: getIdentity(),
        queryClient,
        onPeerMessageReceived,
      });
    })
    .on('broadcast', { event: 'UPDATE' }, (msg) => {
      handleRealtimeUpdateChange({
        payload: msg.payload as BroadcastChangePayload,
        conversationId,
        userId,
        identity: getIdentity(),
        queryClient,
      });
    })
    .on('broadcast', { event: 'DELETE' }, (msg) => {
      handleRealtimeDeleteChange({
        payload: msg.payload as BroadcastChangePayload,
        conversationId,
        isUnlocked: Boolean(getIdentity()),
        queryClient,
      });
    })
    .on('broadcast', { event: 'member_added' }, refreshMembershipAndMessages)
    .on('broadcast', { event: 'member_removed' }, (msg) => {
      const payload = msg.payload as { user_id?: string } | null;
      if (payload?.user_id === userId) {
        useChatStore.getState().markConversationRemoved(conversationId);
        void queryClient.invalidateQueries({ queryKey: ['conversations', userId] });
        onRemovedSelf?.();
        return;
      }
      refreshMembershipAndMessages();
    })
    .on('broadcast', { event: 'member_role_changed' }, () => {
      void queryClient.invalidateQueries({ queryKey: ['conversation-members', conversationId] });
      void queryClient.invalidateQueries({ queryKey: ['conversations', userId] });
      void onCatchUp();
    })
    .on('broadcast', { event: 'group_updated' }, () => {
      void queryClient.invalidateQueries({ queryKey: ['conversations', userId] });
    })
    .on('broadcast', { event: 'key_needed' }, (msg) => {
      const payload = msg.payload as { user_id?: string } | null;
      const identity = getIdentity();
      if (!identity || !payload?.user_id || payload.user_id === userId) return;
      const onlineIds = Object.keys(channel.presenceState())
        .filter((id) => id !== payload.user_id)
        .sort();
      const leaderId = onlineIds[0];
      const delayMs = !leaderId || leaderId === userId ? 60 : 1800;
      window.setTimeout(() => {
        const currentIdentity = getIdentity();
        if (!currentIdentity) return;
        void ensureConversationKey({
          conversationId,
          myUserId: userId,
          myIdentity: currentIdentity,
        })
          .then(() => {
            void channel.send({
              type: 'broadcast',
              event: 'key_rotated',
              payload: { user_id: userId },
            });
            refreshMembershipAndMessages();
          })
          .catch(() => {});
      }, delayMs);
    })
    .on('broadcast', { event: 'key_rotated' }, () => {
      void queryClient.invalidateQueries({ queryKey: ['my-conv-key-check', conversationId] });
      void queryClient.invalidateQueries({ queryKey: ['messages', conversationId] });
      void queryClient.invalidateQueries({ queryKey: ['conversations', userId] });
      void onCatchUp();
    });
}
