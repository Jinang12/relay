import { REALTIME_SUBSCRIBE_STATES } from '@supabase/supabase-js';
import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchMessagesAfterIdApi } from '@/features/chat/api/messageApi';
import { attachGroupBroadcastListeners } from '@/features/chat/hooks/realtimeGroupListeners';
import { appendDecryptedMessagesToCache } from '@/features/chat/hooks/threadCacheHelpers';
import type { UnlockedIdentity } from '@/lib/crypto/identity';
import { supabase } from '@/lib/supabase';

export function useConversationRealtime(params: {
  conversationId: string | null;
  userId: string | null;
  identity: UnlockedIdentity | null;
  latestMessageId: number;
  onPeerRead?: (peerUserId: string, lastReadId: number) => void;
  onRemovedFromGroup?: () => void;
}) {
  const { conversationId, userId, identity, latestMessageId, onPeerRead, onRemovedFromGroup } =
    params;
  const queryClient = useQueryClient();
  const isUnlocked = Boolean(identity);
  const latestIdRef = useRef(latestMessageId);
  const onPeerReadRef = useRef(onPeerRead);
  const onRemovedRef = useRef(onRemovedFromGroup);
  const identityRef = useRef(identity);
  const isUnlockedRef = useRef(isUnlocked);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const typingTimeoutsRef = useRef<Map<string, number>>(new Map());

  const [onlineState, setOnlineState] = useState<{ convId: string | null; ids: string[] }>({
    convId: null,
    ids: [],
  });
  const [typingState, setTypingState] = useState<{ convId: string | null; ids: string[] }>({
    convId: null,
    ids: [],
  });

  useEffect(() => {
    latestIdRef.current = latestMessageId;
    onPeerReadRef.current = onPeerRead;
    onRemovedRef.current = onRemovedFromGroup;
    identityRef.current = identity;
    isUnlockedRef.current = isUnlocked;
  }, [identity, isUnlocked, latestMessageId, onPeerRead, onRemovedFromGroup]);

  const runCatchUp = useCallback(async () => {
    if (!conversationId || !userId) return;
    try {
      const missed = await fetchMessagesAfterIdApi({
        conversationId,
        afterId: latestIdRef.current,
        myUserId: userId,
        myIdentity: identityRef.current,
      });
      if (missed.length > 0) {
        appendDecryptedMessagesToCache({
          queryClient,
          conversationId,
          isUnlocked: isUnlockedRef.current,
          incoming: missed,
        });
      }
      void queryClient.invalidateQueries({ queryKey: ['conversations', userId] });
    } catch {
      void queryClient.invalidateQueries({
        queryKey: ['messages', conversationId, isUnlockedRef.current],
      });
    }
  }, [conversationId, queryClient, userId]);

  useEffect(() => {
    if (!conversationId || !userId) return;
    let wasSubscribedBefore = false;
    const timeoutsMap = typingTimeoutsRef.current;

    const clearTypingFor = (sender: string) => {
      setTypingState((prev) => ({
        convId: conversationId,
        ids: (prev.convId === conversationId ? prev.ids : []).filter((id) => id !== sender),
      }));
    };

    const channel = supabase
      .channel(`conversation:${conversationId}`, {
        config: { private: true, presence: { key: userId }, broadcast: { self: false } },
      })
      .on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState<{ user_id?: string }>();
        const ids = new Set<string>();
        for (const [key, entries] of Object.entries(state)) {
          if (entries.length > 0 && key !== userId) ids.add(key);
        }
        setOnlineState({ convId: conversationId, ids: Array.from(ids) });
      })
      .on('broadcast', { event: 'typing' }, (msg) => {
        const payload = msg.payload as { user_id?: string; is_typing?: boolean } | null;
        const sender = payload?.user_id;
        if (!sender || sender === userId) return;
        const prevTimer = timeoutsMap.get(sender);
        if (prevTimer) window.clearTimeout(prevTimer);

        if (payload.is_typing) {
          setTypingState((prev) => {
            const current = prev.convId === conversationId ? prev.ids : [];
            return {
              convId: conversationId,
              ids: current.includes(sender) ? current : [...current, sender],
            };
          });
          timeoutsMap.set(
            sender,
            window.setTimeout(() => {
              clearTypingFor(sender);
            }, 4000),
          );
        } else {
          clearTypingFor(sender);
        }
      })
      .on('broadcast', { event: 'read_receipt' }, (msg) => {
        const payload = msg.payload as { user_id?: string; last_read_message_id?: number } | null;
        if (payload?.user_id && payload.user_id !== userId && payload.last_read_message_id) {
          onPeerReadRef.current?.(payload.user_id, payload.last_read_message_id);
        }
      });

    attachGroupBroadcastListeners({
      channel,
      conversationId,
      userId,
      getIdentity: () => identityRef.current,
      queryClient,
      onPeerMessageReceived: clearTypingFor,
      onCatchUp: runCatchUp,
      onRemovedSelf: () => onRemovedRef.current?.(),
    }).subscribe((status) => {
      if (status === REALTIME_SUBSCRIBE_STATES.SUBSCRIBED) {
        void channel.track({ user_id: userId, online_at: new Date().toISOString() });
        if (wasSubscribedBefore) void runCatchUp();
        wasSubscribedBefore = true;
      }
    });

    channelRef.current = channel;
    const handleOnline = () => {
      void runCatchUp();
    };
    window.addEventListener('online', handleOnline);

    return () => {
      window.removeEventListener('online', handleOnline);
      for (const timer of timeoutsMap.values()) window.clearTimeout(timer);
      timeoutsMap.clear();
      channelRef.current = null;
      void supabase.removeChannel(channel);
    };
  }, [conversationId, queryClient, runCatchUp, userId]);

  const emitEvent = useCallback(
    (event: string, payload: Record<string, unknown>) => {
      if (!userId || !channelRef.current) return;
      void channelRef.current.send({
        type: 'broadcast',
        event,
        payload: { user_id: userId, ...payload },
      });
    },
    [userId],
  );

  const sendTyping = useCallback(
    (isTyping: boolean) => {
      emitEvent('typing', { is_typing: isTyping });
    },
    [emitEvent],
  );

  const sendReadReceipt = useCallback(
    (messageId: number) => {
      emitEvent('read_receipt', { last_read_message_id: messageId });
    },
    [emitEvent],
  );

  const requestMissingKey = useCallback(() => {
    emitEvent('key_needed', {});
  }, [emitEvent]);

  return {
    onlineUserIds: onlineState.convId === conversationId ? onlineState.ids : [],
    typingUserIds: typingState.convId === conversationId ? typingState.ids : [],
    sendTyping,
    sendReadReceipt,
    requestMissingKey,
    runCatchUp,
  };
}
