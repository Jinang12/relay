import { useEffect, useMemo, useState } from 'react';
import { showToast } from '@/components/ui/toastStore';
import { markReadApi } from '@/features/chat/api/conversationApi';
import { mergeThreadMessages } from '@/features/chat/hooks/threadCacheHelpers';
import { useChatStore } from '@/features/chat/hooks/useChatStore';
import { useConversationRealtime } from '@/features/chat/hooks/useConversationRealtime';
import {
  useDeleteMessageMutation,
  useEditMessageMutation,
  useToggleReactionMutation,
} from '@/features/chat/hooks/useMessageActions';
import { useSendMessageMutation, useThreadMessages } from '@/features/chat/hooks/useThreadMessages';
import {
  type ConversationSummary,
  type EditingTarget,
  isUserRecentlyActive,
  type PendingMessage,
  type StagedAttachmentInput,
} from '@/features/chat/types/chatTypes';
import type { UnlockedIdentity } from '@/lib/crypto/identity';
import { useOnlineStatus } from '@/lib/online';

export function useChatThreadController(params: {
  chat: ConversationSummary;
  myUserId: string;
  myIdentity: UnlockedIdentity | null;
  onRequirePassword: (onUnlocked?: () => void) => void;
  onPeerOnlineChange: (online: boolean) => void;
}) {
  const { chat, myUserId, myIdentity, onRequirePassword, onPeerOnlineChange } = params;
  const isOnline = useOnlineStatus();
  const store = useChatStore();
  const draft = store.drafts[chat.conversationId] ?? '';
  const replyTo = store.replyTo[chat.conversationId] ?? null;
  const editingTarget = store.editingByConv[chat.conversationId] ?? null;
  const pendingMessages = store.pendingByConv[chat.conversationId] ?? [];

  const [stagedAttachment, setStagedAttachment] = useState<StagedAttachmentInput | null>(null);
  const [livePeerReadId, setLivePeerReadId] = useState<number | null>(null);

  const threadQuery = useThreadMessages(chat.conversationId, myUserId, myIdentity);
  const messages = useMemo(() => mergeThreadMessages(threadQuery.data), [threadQuery.data]);
  const latestMessageId = messages[messages.length - 1]?.id ?? 0;
  const effectivePeerReadId =
    Math.max(livePeerReadId ?? 0, chat.otherLastReadMessageId ?? 0) || null;

  const realtime = useConversationRealtime({
    conversationId: chat.conversationId,
    userId: myUserId,
    identity: myIdentity,
    latestMessageId,
    onPeerRead: (peerId, lastReadId) => {
      if (peerId === chat.otherUserId) {
        setLivePeerReadId((prev) => Math.max(prev ?? 0, lastReadId));
      }
    },
  });

  const isPeerOnline =
    (chat.otherUserId ? realtime.onlineUserIds.includes(chat.otherUserId) : false) ||
    isUserRecentlyActive(chat.otherLastSeenAt);

  useEffect(() => {
    onPeerOnlineChange(isPeerOnline);
  }, [isPeerOnline, onPeerOnlineChange]);

  const sendMutation = useSendMessageMutation(chat.conversationId, myUserId, myIdentity);
  const reactionMutation = useToggleReactionMutation(
    chat.conversationId,
    myUserId,
    Boolean(myIdentity),
  );
  const editMutation = useEditMessageMutation(chat.conversationId, myUserId, myIdentity);
  const deleteMutation = useDeleteMessageMutation(chat.conversationId, myUserId, myIdentity);

  useEffect(() => {
    if (!isOnline || messages.length === 0) return;
    const latestIncoming = [...messages].reverse().find((m) => m.senderId !== myUserId);
    if (!latestIncoming) return;
    void markReadApi({ conversationId: chat.conversationId, messageId: latestIncoming.id })
      .then(() => {
        realtime.sendReadReceipt(latestIncoming.id);
      })
      .catch(() => {});
  }, [chat.conversationId, isOnline, messages, myUserId, realtime]);

  function handleSend(text: string, attachment?: StagedAttachmentInput) {
    if (!myIdentity) {
      onRequirePassword(() => {
        handleSend(text, attachment);
      });
      return;
    }
    const clientId = crypto.randomUUID();
    const replyId = replyTo?.messageId ?? null;
    store.clearDraft(chat.conversationId);
    store.setReplyTo(chat.conversationId, null);
    sendMutation.mutate({
      plaintext: text,
      replyToId: replyId,
      clientId,
      stagedAttachment: attachment,
    });
  }

  function handleRetryPending(pending: PendingMessage) {
    if (!myIdentity) {
      onRequirePassword(() => {
        handleRetryPending(pending);
      });
      return;
    }
    sendMutation.mutate({
      plaintext: pending.text,
      replyToId: pending.replyToId,
      clientId: pending.clientId,
      stagedAttachment: pending.stagedAttachment,
    });
  }

  function handleSaveEdit(target: EditingTarget, newText: string) {
    store.clearDraft(chat.conversationId);
    store.setEditingTarget(chat.conversationId, null);
    void editMutation
      .mutateAsync({ messageId: target.messageId, clientId: target.clientId, newText })
      .catch((err: unknown) => {
        showToast({
          title: err instanceof Error ? err.message : 'Unable to edit message.',
          tone: 'danger',
        });
      });
  }

  function handleDelete(messageId: number) {
    void deleteMutation.mutateAsync(messageId).catch((err: unknown) => {
      showToast({
        title: err instanceof Error ? err.message : 'Unable to delete.',
        tone: 'danger',
      });
    });
  }

  return {
    draft,
    replyTo,
    editingTarget,
    pendingMessages,
    stagedAttachment,
    setStagedAttachment,
    threadQuery,
    messages,
    effectivePeerReadId,
    isPeerOnline,
    isPeerTyping: chat.otherUserId ? realtime.typingUserIds.includes(chat.otherUserId) : false,
    sendTyping: realtime.sendTyping,
    handleSend,
    handleRetryPending,
    handleSaveEdit,
    handleDelete,
    toggleReaction: (messageId: number, emoji: string, remove: boolean) => {
      reactionMutation.mutate({ messageId, emoji, remove });
    },
    setDraft: (text: string) => {
      store.setDraft(chat.conversationId, text);
    },
    clearDraft: () => {
      store.clearDraft(chat.conversationId);
    },
    setReplyTo: (reply: typeof replyTo) => {
      store.setReplyTo(chat.conversationId, reply);
    },
    setEditingTarget: (target: typeof editingTarget) => {
      store.setEditingTarget(chat.conversationId, target);
    },
    removePending: (clientId: string) => {
      store.removePendingMessage(chat.conversationId, clientId);
    },
  };
}
