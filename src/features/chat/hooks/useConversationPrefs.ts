import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  setConversationArchiveApi,
  setConversationMuteApi,
  setConversationPinApi,
  submitReportApi,
} from '@/features/chat/api/conversationPrefsApi';
import {
  fetchSharedMediaMessagesApi,
  fetchStarredMessageIdsApi,
  fetchStarredMessagesApi,
  toggleStarMessageApi,
} from '@/features/chat/api/messageExtrasApi';
import type { ReportReason } from '@/features/chat/types/chatTypes';
import type { UnlockedIdentity } from '@/lib/crypto/identity';

export function useConversationPrefsMutations(userId: string) {
  const queryClient = useQueryClient();
  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['conversations', userId] });
  };

  const togglePin = useMutation({
    mutationFn: (input: { conversationId: string; pinned: boolean }) =>
      setConversationPinApi({ conversationId: input.conversationId, userId, pinned: input.pinned }),
    onSuccess: invalidate,
  });

  const setMute = useMutation({
    mutationFn: (input: { conversationId: string; mutedUntil: string | null }) =>
      setConversationMuteApi({
        conversationId: input.conversationId,
        userId,
        mutedUntil: input.mutedUntil,
      }),
    onSuccess: invalidate,
  });

  const toggleArchive = useMutation({
    mutationFn: (input: { conversationId: string; archived: boolean }) =>
      setConversationArchiveApi({
        conversationId: input.conversationId,
        userId,
        archived: input.archived,
      }),
    onSuccess: invalidate,
  });

  return { togglePin, setMute, toggleArchive };
}

export function useStarredMessageIds(userId: string | null) {
  return useQuery<number[]>({
    queryKey: ['starred-ids', userId],
    enabled: Boolean(userId),
    queryFn: () => (userId ? fetchStarredMessageIdsApi(userId) : Promise.resolve([])),
    staleTime: 15_000,
  });
}

export function useStarredMessages(
  userId: string | null,
  identity: UnlockedIdentity | null,
  open: boolean,
) {
  return useQuery({
    queryKey: ['starred-messages', userId, Boolean(identity)],
    enabled: Boolean(userId) && open,
    queryFn: () => (userId ? fetchStarredMessagesApi({ userId, identity }) : Promise.resolve([])),
  });
}

export function useToggleStarMutation(userId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { messageId: number; star: boolean }) =>
      toggleStarMessageApi({ userId, messageId: input.messageId, star: input.star }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['starred-ids', userId] });
      void queryClient.invalidateQueries({ queryKey: ['starred-messages', userId] });
    },
  });
}

export function useSharedMedia(
  conversationId: string,
  userId: string,
  identity: UnlockedIdentity | null,
) {
  return useQuery({
    queryKey: ['shared-media', conversationId, Boolean(identity)],
    enabled: Boolean(conversationId) && Boolean(userId),
    queryFn: () => fetchSharedMediaMessagesApi({ conversationId, userId, identity }),
    staleTime: 20_000,
  });
}

export function useSubmitReportMutation(userId: string) {
  return useMutation({
    mutationFn: (input: {
      reportedUserId?: string | null;
      conversationId?: string | null;
      messageId?: number | null;
      reason: ReportReason;
      details: string;
    }) => submitReportApi({ reporterId: userId, ...input }),
  });
}
