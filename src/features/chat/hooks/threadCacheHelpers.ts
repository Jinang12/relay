import type { InfiniteData, QueryClient } from '@tanstack/react-query';
import type { DecryptedMessage } from '@/features/chat/types/chatTypes';

export interface MessagePageResult {
  items: DecryptedMessage[];
  hasMore: boolean;
}

export function mergeThreadMessages(
  data: InfiniteData<MessagePageResult, number | null> | undefined,
): DecryptedMessage[] {
  if (!data) return [];
  const seen = new Set<number>();
  const orderedPages = data.pages.slice().reverse();
  const merged: DecryptedMessage[] = [];
  for (const page of orderedPages) {
    for (const msg of page.items) {
      if (!seen.has(msg.id)) {
        seen.add(msg.id);
        merged.push(msg);
      }
    }
  }
  return merged;
}

export function appendDecryptedMessagesToCache(params: {
  queryClient: QueryClient;
  conversationId: string;
  isUnlocked: boolean;
  incoming: DecryptedMessage[];
}) {
  const { queryClient, conversationId, isUnlocked, incoming } = params;
  if (incoming.length === 0) return;

  queryClient.setQueryData<InfiniteData<MessagePageResult, number | null>>(
    ['messages', conversationId, isUnlocked],
    (prev) => {
      if (!prev || prev.pages.length === 0) return prev;
      const existingIds = new Set<number>();
      for (const page of prev.pages) {
        for (const item of page.items) {
          existingIds.add(item.id);
        }
      }
      const nextPages = prev.pages.slice();
      const latestPage = nextPages[0];
      if (!latestPage) return prev;

      const updatedLatest = latestPage.items.map((item) => {
        const replacement = incoming.find((n) => n.id === item.id);
        return replacement ?? item;
      });
      const brandNew = incoming.filter((n) => !existingIds.has(n.id));
      nextPages[0] = {
        ...latestPage,
        items: [...updatedLatest, ...brandNew],
      };
      return { ...prev, pages: nextPages };
    },
  );
}

export function applyReactionChangeToCache(params: {
  queryClient: QueryClient;
  conversationId: string;
  isUnlocked: boolean;
  messageId: number;
  userId: string;
  emoji: string;
  mode: 'add' | 'remove';
}) {
  const { queryClient, conversationId, isUnlocked, messageId, userId, emoji, mode } = params;
  queryClient.setQueryData<InfiniteData<MessagePageResult, number | null>>(
    ['messages', conversationId, isUnlocked],
    (prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        pages: prev.pages.map((page) => ({
          ...page,
          items: page.items.map((msg) => {
            if (msg.id !== messageId) return msg;
            const filtered = msg.reactions.filter(
              (r) => !(r.user_id === userId && r.emoji === emoji),
            );
            return {
              ...msg,
              reactions:
                mode === 'remove'
                  ? filtered
                  : [...filtered, { message_id: messageId, user_id: userId, emoji }],
            };
          }),
        })),
      };
    },
  );
}
