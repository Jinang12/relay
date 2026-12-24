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
} from '@/features/chat/api/messageApi';
import { decryptMessageRows } from '@/features/chat/api/messageMapper';
import {
  appendDecryptedMessagesToCache,
  type MessagePageResult,
} from '@/features/chat/hooks/threadCacheHelpers';
import { useChatStore } from '@/features/chat/hooks/useChatStore';
import { clearUploadAbort, registerUploadAbort } from '@/features/chat/lib/uploadAbortRegistry';
import type { RawMessageRow, StagedAttachmentInput } from '@/features/chat/types/chatTypes';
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
  const {
    addPendingMessage,
    updatePendingProgress,
    markPendingFailed,
    markPendingSending,
    removePendingMessage,
  } = useChatStore();

  return useMutation({
    networkMode: 'always',
    mutationFn: async (input: {
      plaintext: string;
      replyToId: number | null;
      clientId: string;
      stagedAttachment?: StagedAttachmentInput;
    }) => {
      if (!navigator.onLine) {
        throw new Error('Offline. Tap Retry when connected.');
      }
      if (!identity) {
        throw new Error('Enter your chat password to send.');
      }
      const controller = new AbortController();
      registerUploadAbort(input.clientId, controller);
      try {
        return await sendEncryptedMessageApi({
          conversationId,
          senderId: userId,
          myIdentity: identity,
          plaintext: input.plaintext,
          clientId: input.clientId,
          replyToId: input.replyToId,
          stagedAttachment: input.stagedAttachment,
          onUploadProgress: (pct) => {
            updatePendingProgress(conversationId, input.clientId, pct);
          },
          signal: controller.signal,
        });
      } finally {
        clearUploadAbort(input.clientId);
      }
    },
    onMutate: (input) => {
      const existing = useChatStore
        .getState()
        .pendingByConv[conversationId]?.some((m) => m.clientId === input.clientId);
      if (existing) {
        markPendingSending(conversationId, input.clientId);
        return;
      }
      addPendingMessage({
        clientId: input.clientId,
        conversationId,
        senderId: userId,
        kind: input.stagedAttachment?.kind ?? 'text',
        replyToId: input.replyToId,
        text: input.plaintext,
        createdAt: new Date().toISOString(),
        status: 'sending',
        uploadProgress: input.stagedAttachment ? 0 : undefined,
        stagedAttachment: input.stagedAttachment,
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
      removePendingMessage(conversationId, input.clientId);
      appendDecryptedMessagesToCache({
        queryClient,
        conversationId,
        isUnlocked: Boolean(identity),
        incoming: decrypted,
      });
      void queryClient.invalidateQueries({ queryKey: ['conversations', userId] });
    },
    onError: (err: unknown, input) => {
      if (err instanceof DOMException && err.name === 'AbortError') {
        removePendingMessage(conversationId, input.clientId);
        return;
      }
      const message = err instanceof Error && err.message ? err.message : 'Message failed to send.';
      markPendingFailed(conversationId, input.clientId, message);
    },
  });
}
