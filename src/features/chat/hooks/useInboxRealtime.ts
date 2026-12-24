import { REALTIME_SUBSCRIBE_STATES } from '@supabase/supabase-js';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { showToast } from '@/components/ui/toastStore';
import { useChatStore } from '@/features/chat/hooks/useChatStore';
import { playNotificationChime } from '@/features/chat/lib/notificationSound';
import { type ConversationSummary, isConversationMuted } from '@/features/chat/types/chatTypes';
import { supabase } from '@/lib/supabase';

export function useInboxRealtime(userId: string | null) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!userId) return;
    let active = true;

    const channel = supabase
      .channel(`user:${userId}`, { config: { private: true } })
      .on('broadcast', { event: 'inbox_message' }, (msg) => {
        const payload = msg.payload as {
          conversation_id?: string;
          sender_id?: string;
        } | null;
        void queryClient.invalidateQueries({ queryKey: ['conversations', userId] });
        if (payload?.conversation_id && payload.sender_id && payload.sender_id !== userId) {
          const store = useChatStore.getState();
          if (store.activeConversationId === payload.conversation_id) return;
          const lists = queryClient.getQueriesData<ConversationSummary[]>({
            queryKey: ['conversations', userId],
          });
          const chat = lists
            .flatMap(([, items]) => items ?? [])
            .find((item) => item.conversationId === payload.conversation_id);
          if (chat && (chat.archivedAt || isConversationMuted(chat.mutedUntil))) return;
          playNotificationChime();
          showToast({
            title: chat ? `New message in ${chat.displayName}` : 'New private message',
          });
        }
      })
      .on('broadcast', { event: 'conversation_added' }, () => {
        void queryClient.invalidateQueries({ queryKey: ['conversations', userId] });
      })
      .on('broadcast', { event: 'conversation_updated' }, () => {
        void queryClient.invalidateQueries({ queryKey: ['conversations', userId] });
      })
      .on('broadcast', { event: 'conversation_removed' }, (msg) => {
        const payload = msg.payload as { conversation_id?: string } | null;
        if (payload?.conversation_id) {
          useChatStore.getState().markConversationRemoved(payload.conversation_id);
        }
        void queryClient.invalidateQueries({ queryKey: ['conversations', userId] });
      });

    void supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      if (data.session?.access_token) {
        void supabase.realtime.setAuth(data.session.access_token);
      }
      channel.subscribe((status) => {
        if (status === REALTIME_SUBSCRIBE_STATES.SUBSCRIBED) {
          void queryClient.invalidateQueries({ queryKey: ['conversations', userId] });
        }
      });
    });

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [queryClient, userId]);
}
