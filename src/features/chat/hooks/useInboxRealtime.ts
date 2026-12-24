import { REALTIME_SUBSCRIBE_STATES } from '@supabase/supabase-js';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useChatStore } from '@/features/chat/hooks/useChatStore';
import { supabase } from '@/lib/supabase';

export function useInboxRealtime(userId: string | null) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!userId) return;
    let active = true;

    const channel = supabase
      .channel(`user:${userId}`, { config: { private: true } })
      .on('broadcast', { event: 'inbox_message' }, () => {
        void queryClient.invalidateQueries({ queryKey: ['conversations', userId] });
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
