import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import {
  getOrCreateDirectChatApi,
  listConversationsApi,
  searchUsersApi,
  updateChatThemeApi,
  updateLastSeenApi,
} from '@/features/chat/api/conversationApi';
import { decryptMessageWithVersionKey } from '@/features/chat/api/keyCacheApi';
import { decodeMessageEnvelope, formatEnvelopePreview } from '@/features/chat/lib/messagePayload';
import {
  type ChatThemeId,
  type ConversationSummary,
  normalizeChatTheme,
} from '@/features/chat/types/chatTypes';
import type { UnlockedIdentity } from '@/lib/crypto/identity';

export function useConversationsList(userId: string | null, identity: UnlockedIdentity | null) {
  const isUnlocked = Boolean(identity);

  return useQuery<ConversationSummary[]>({
    queryKey: ['conversations', userId, isUnlocked],
    enabled: userId !== null,
    queryFn: async () => {
      if (!userId) return [];
      const rows = await listConversationsApi();
      return Promise.all(
        rows.map(async (row) => {
          let previewText = 'No messages yet';
          let locked = false;

          if (
            row.last_message_id &&
            row.last_message_ciphertext &&
            row.last_message_iv &&
            row.last_message_key_version &&
            row.last_message_sender_id &&
            row.last_message_client_id
          ) {
            const decoded = await decryptMessageWithVersionKey({
              userId,
              conversationId: row.conversation_id,
              senderId: row.last_message_sender_id,
              clientId: row.last_message_client_id,
              keyVersion: row.last_message_key_version,
              ciphertext: row.last_message_ciphertext,
              iv: row.last_message_iv,
              identity,
            });
            if (decoded.status === 'ok') {
              const envelope = decodeMessageEnvelope(decoded.text);
              previewText = formatEnvelopePreview(envelope, row.last_message_kind ?? 'text');
            } else {
              previewText = decoded.text;
            }
            locked = decoded.status === 'locked';
          }

          return {
            conversationId: row.conversation_id,
            type: row.type,
            displayName: row.other_display_name ?? row.title ?? 'Relay chat',
            avatarPath: row.other_avatar_path ?? row.avatar_path,
            myRole: row.my_role,
            otherUserId: row.other_user_id,
            otherUsername: row.other_username,
            otherAvatarPath: row.other_avatar_path,
            otherLastReadMessageId: row.other_last_read_message_id,
            otherLastSeenAt: row.other_last_seen_at,
            chatTheme: normalizeChatTheme(row.chat_theme),
            pinnedAt: row.pinned_at,
            mutedUntil: row.muted_until,
            archivedAt: row.archived_at,
            unreadCount: row.unread_count,
            lastMessageAt: row.last_message_at,
            lastMessageId: row.last_message_id,
            lastMessageSenderId: row.last_message_sender_id,
            lastPreviewText: previewText,
            lastMessageLocked: locked,
            currentKeyVersion: row.current_key_version,
          };
        }),
      );
    },
    staleTime: 15_000,
  });
}

export function useUserSearch(query: string, myUserId: string | null) {
  const normalized = query.trim().replace(/^@/, '');

  return useQuery({
    queryKey: ['user-search', normalized],
    enabled: normalized.length >= 1,
    queryFn: async () => {
      const results = await searchUsersApi(normalized);
      return results.filter((u) => u.id !== myUserId);
    },
    staleTime: 10_000,
  });
}

export function useStartDirectChatMutation(userId: string, identity: UnlockedIdentity | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (otherUserId: string) => {
      if (!identity) {
        throw new Error('Unlock your chat password first.');
      }
      return getOrCreateDirectChatApi({ myUserId: userId, otherUserId, myIdentity: identity });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['conversations', userId] });
    },
  });
}

export function useUpdateChatThemeMutation(userId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: { conversationId: string; theme: ChatThemeId }) =>
      updateChatThemeApi({ conversationId: input.conversationId, userId, theme: input.theme }),
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: ['conversations', userId] });
      queryClient.setQueriesData<ConversationSummary[]>(
        { queryKey: ['conversations', userId] },
        (old) =>
          old?.map((c) =>
            c.conversationId === input.conversationId ? { ...c, chatTheme: input.theme } : c,
          ),
      );
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ['conversations', userId] });
    },
  });
}

export function useLastSeenHeartbeat(userId: string | null) {
  useEffect(() => {
    if (!userId) return;
    const ping = () => {
      if (document.visibilityState === 'visible') {
        void updateLastSeenApi(userId).catch(() => {});
      }
    };
    ping();
    const timer = window.setInterval(ping, 45_000);
    document.addEventListener('visibilitychange', ping);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', ping);
    };
  }, [userId]);
}
