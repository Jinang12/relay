import {
  type InfiniteData,
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query';
import {
  fetchMessagesPageApi,
  MESSAGE_PAGE_SIZE,
  sendEncryptedMessageApi,
  toggleReactionApi,
} from '@/features/chat/api/messageApi';
import { decryptMessageRows } from '@/features/chat/api/messageMapper';
import {
  appendDecryptedMessagesToCache,
  applyReactionChangeToCache,
  type MessagePageResult,
} from '@/features/chat/hooks/threadCacheHelpers';
import { useChatStore } from '@/features/chat/hooks/useChatStore';
import type { RawMessageRow } from '@/features/chat/types/chatTypes';
import type { UnlockedIdentity } from '@/lib/crypto/identity';

export function useThreadMessages(
  conversationId: string | null,
  userId: string | null,
  identity: UnlockedIdentity | null,
) {
  const isUnlocked = Boolean(identity);

  return useInfiniteQuery<
    MessagePageResult,
    Error,
    InfiniteData<MessagePageResult, number | null>,
    readonly unknown[],
    number | null
  >({
    queryKey: ['messages', conversationId, isUnlocked],
    enabled: Boolean(conversationId && userId),
    initialPageParam: null,
    getNextPageParam: (lastPage) => {
      if (!lastPage.hasMore || lastPage.items.length === 0) return undefined;
      return lastPage.items[0]?.id ?? undefined;
    },
    queryFn: async ({ pageParam }) => {
      if (!conversationId || !userId) {
        return { items: [], hasMore: false };
      }
      return fetchMessagesPageApi({
        conversationId,
        beforeId: pageParam,
        limit: MESSAGE_PAGE_SIZE,
        myUserId: userId,
        myIdentity: identity,
      });
    },
    staleTime: 10_000,
  });
}

export function useSendMessageMutation(
  conversationId: string,
  userId: string,
  identity: UnlockedIdentity | null,
) {
  const queryClient = useQueryClient();
  const addPending = useChatStore((s) => s.addPendingMessage);
  const markPendingFailed = useChatStore((s) => s.markPendingFailed);
  const markPendingSending = useChatStore((s) => s.markPendingSending);
  const removePending = useChatStore((s) => s.removePendingMessage);

  return useMutation({
    networkMode: 'always',
    mutationFn: async (input: {
      plaintext: string;
      replyToId: number | null;
      clientId: string;
    }) => {
      if (!navigator.onLine) {
        throw new Error('Offline. Tap Retry when connected.');
      }
      if (!identity) {
        throw new Error('Enter your chat password to send.');
      }
      return sendEncryptedMessageApi({
        conversationId,
        senderId: userId,
        myIdentity: identity,
        plaintext: input.plaintext,
        clientId: input.clientId,
        replyToId: input.replyToId,
      });
    },
    onMutate: (input) => {
      const existing = useChatStore
        .getState()
        .pendingByConv[conversationId]?.some((m) => m.clientId === input.clientId);
      if (existing) {
        markPendingSending(conversationId, input.clientId);
        return;
      }
      addPending({
        clientId: input.clientId,
        conversationId,
        senderId: userId,
        replyToId: input.replyToId,
        text: input.plaintext,
        createdAt: new Date().toISOString(),
        status: 'sending',
      });
    },
    onSuccess: async (row: RawMessageRow, input) => {
      const decrypted = await decryptMessageRows({
        rows: [row],
        reactionsByMessageId: new Map(),
        myUserId: userId,
        myIdentity: identity,
        markAsLive: true,
      });
      removePending(conversationId, input.clientId);
      appendDecryptedMessagesToCache({
        queryClient,
        conversationId,
        isUnlocked: Boolean(identity),
        incoming: decrypted,
      });
      void queryClient.invalidateQueries({ queryKey: ['conversations', userId] });
    },
    onError: (err: unknown, input) => {
      const message = err instanceof Error && err.message ? err.message : 'Message failed to send.';
      markPendingFailed(conversationId, input.clientId, message);
    },
  });
}

export function useToggleReactionMutation(
  conversationId: string,
  userId: string,
  isUnlocked: boolean,
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: { messageId: number; emoji: string; remove: boolean }) =>
      toggleReactionApi({
        messageId: input.messageId,
        userId,
        emoji: input.emoji,
        remove: input.remove,
      }),
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: ['messages', conversationId, isUnlocked] });
      applyReactionChangeToCache({
        queryClient,
        conversationId,
        isUnlocked,
        messageId: input.messageId,
        userId,
        emoji: input.emoji,
        mode: input.remove ? 'remove' : 'add',
      });
    },
    onError: () => {
      void queryClient.invalidateQueries({ queryKey: ['messages', conversationId, isUnlocked] });
    },
  });
}
