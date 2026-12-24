import { useEffect } from 'react';
import { type ConversationSummary, isConversationMuted } from '@/features/chat/types/chatTypes';

export function useUnreadEffects(conversations: ConversationSummary[]) {
  useEffect(() => {
    const unread = conversations.reduce((sum, c) => {
      if (c.archivedAt || isConversationMuted(c.mutedUntil)) return sum;
      return sum + c.unreadCount;
    }, 0);
    document.title = unread > 0 ? `(${String(unread)}) Relay` : 'Relay';
    return () => {
      document.title = 'Relay';
    };
  }, [conversations]);
}
