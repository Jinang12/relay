import { useEffect, useMemo, useRef, useState } from 'react';
import { showToast } from '@/components/ui/toastStore';
import { markReadApi } from '@/features/chat/api/conversationApi';
import { mergeThreadMessages } from '@/features/chat/hooks/threadCacheHelpers';
import { useChatStore } from '@/features/chat/hooks/useChatStore';
import { useChatThreadActions } from '@/features/chat/hooks/useChatThreadActions';
import { useConversationRealtime } from '@/features/chat/hooks/useConversationRealtime';
import { useGroupKeySync } from '@/features/chat/hooks/useGroupKeySync';
import { useGroupMembers } from '@/features/chat/hooks/useGroupMembers';
import { useGroupPresenceState } from '@/features/chat/hooks/useGroupPresenceState';
import { useThreadMessages } from '@/features/chat/hooks/useThreadMessages';
import type { ConversationSummary, StagedAttachmentInput } from '@/features/chat/types/chatTypes';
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
  const [liveReadByUser, setLiveReadByUser] = useState<Record<string, number>>({});
  const lastMarkedRef = useRef<{ convId: string; id: number } | null>(null);

  const isRemoved = store.removedConversationIds.includes(chat.conversationId);
  const threadQuery = useThreadMessages(chat.conversationId, myUserId, myIdentity);
  const membersQuery = useGroupMembers(chat.conversationId, chat.type === 'group' && !isRemoved);
  const messages = useMemo(() => mergeThreadMessages(threadQuery.data), [threadQuery.data]);
  const latestMessageId = messages[messages.length - 1]?.id ?? 0;

  const realtime = useConversationRealtime({
    conversationId: chat.conversationId,
    userId: myUserId,
    identity: myIdentity,
    latestMessageId,
    onPeerRead: (peerId, lastReadId) => {
      setLiveReadByUser((prev) => ({
        ...prev,
        [peerId]: Math.max(prev[peerId] ?? 0, lastReadId),
      }));
    },
    onRemovedFromGroup: () => {
      if (store.activeConversationId === chat.conversationId) {
        store.setActiveConversation(null);
        showToast({ title: 'You were removed from this group', tone: 'warning' });
      }
    },
  });

  const keySync = useGroupKeySync({
    conversationId: chat.conversationId,
    conversationType: chat.type,
    currentKeyVersion: chat.currentKeyVersion,
    myUserId,
    myIdentity,
    requestMissingKey: realtime.requestMissingKey,
  });

  const { members, onlineMemberCount, isPeerOnline, effectivePeerReadId, isPeerTyping } =
    useGroupPresenceState({
      chat,
      myUserId,
      rawMembers: membersQuery.data ?? [],
      liveReadByUser,
      onlineUserIds: realtime.onlineUserIds,
      typingUserIds: realtime.typingUserIds,
    });

  useEffect(() => {
    onPeerOnlineChange(isPeerOnline);
  }, [isPeerOnline, onPeerOnlineChange]);

  const { sendReadReceipt } = realtime;

  useEffect(() => {
    if (isRemoved || !isOnline || messages.length === 0) return;
    const latestIncoming = [...messages]
      .reverse()
      .find((m) => m.senderId !== myUserId && m.kind !== 'system');
    if (!latestIncoming) return;
    if (
      lastMarkedRef.current?.convId === chat.conversationId &&
      lastMarkedRef.current.id >= latestIncoming.id
    ) {
      return;
    }
    lastMarkedRef.current = { convId: chat.conversationId, id: latestIncoming.id };
    void markReadApi({ conversationId: chat.conversationId, messageId: latestIncoming.id })
      .then(() => {
        sendReadReceipt(latestIncoming.id);
      })
      .catch(() => {
        lastMarkedRef.current = null;
      });
  }, [chat.conversationId, isOnline, isRemoved, messages, myUserId, sendReadReceipt]);

  const actions = useChatThreadActions({
    conversationId: chat.conversationId,
    myUserId,
    myIdentity,
    replyTo,
    onRequirePassword,
  });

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
    members,
    onlineMemberCount,
    missingCurrentKey: keySync.missingCurrentKey,
    isPeerOnline,
    isPeerTyping,
    sendTyping: realtime.sendTyping,
    ...actions,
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
