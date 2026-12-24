import { useMutation, useQueryClient } from '@tanstack/react-query';
import { decryptMessageRows } from '@/features/chat/api/messageMapper';
import {
  deleteMessageForEveryoneApi,
  editMessageApi,
  forwardMessageApi,
  toggleReactionApi,
} from '@/features/chat/api/messageMutationsApi';
import {
  appendDecryptedMessagesToCache,
  applyReactionChangeToCache,
} from '@/features/chat/hooks/threadCacheHelpers';
import type { DecryptedMessage } from '@/features/chat/types/chatTypes';
import type { UnlockedIdentity } from '@/lib/crypto/identity';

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

export function useEditMessageMutation(
  conversationId: string,
  userId: string,
  identity: UnlockedIdentity | null,
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: { messageId: number; clientId: string; newText: string }) => {
      if (!identity) throw new Error('Enter your chat password first.');
      return editMessageApi({
        messageId: input.messageId,
        conversationId,
        senderId: userId,
        clientId: input.clientId,
        myIdentity: identity,
        newText: input.newText,
      });
    },
    onSuccess: async (row) => {
      const decoded = await decryptMessageRows({
        rows: [row],
        reactionsByMessageId: new Map(),
        myUserId: userId,
        myIdentity: identity,
        markAsLive: false,
      });
      appendDecryptedMessagesToCache({
        queryClient,
        conversationId,
        isUnlocked: Boolean(identity),
        incoming: decoded,
      });
      void queryClient.invalidateQueries({ queryKey: ['conversations', userId] });
    },
  });
}

export function useDeleteMessageMutation(
  conversationId: string,
  userId: string,
  identity: UnlockedIdentity | null,
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (messageId: number) => deleteMessageForEveryoneApi(messageId),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ['messages', conversationId, Boolean(identity)],
      });
      void queryClient.invalidateQueries({ queryKey: ['conversations', userId] });
    },
  });
}

export function useForwardMessageMutation(userId: string, identity: UnlockedIdentity | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: {
      sourceMessage: DecryptedMessage;
      targetConversationId: string;
    }) => {
      if (!identity) throw new Error('Enter your chat password first.');
      return forwardMessageApi({
        sourceMessage: input.sourceMessage,
        targetConversationId: input.targetConversationId,
        senderId: userId,
        myIdentity: identity,
      });
    },
    onSuccess: (_, input) => {
      void queryClient.invalidateQueries({
        queryKey: ['messages', input.targetConversationId, Boolean(identity)],
      });
      void queryClient.invalidateQueries({ queryKey: ['conversations', userId] });
    },
  });
}
