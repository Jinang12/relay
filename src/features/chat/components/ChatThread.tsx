import { useEffect, useMemo, useState } from 'react';
import { markReadApi } from '@/features/chat/api/conversationApi';
import { ChatThreadBody } from '@/features/chat/components/ChatThreadBody';
import { ChatThreadHeader } from '@/features/chat/components/ChatThreadHeader';
import { MessageComposer } from '@/features/chat/components/MessageComposer';
import { mergeThreadMessages } from '@/features/chat/hooks/threadCacheHelpers';
import { useChatStore } from '@/features/chat/hooks/useChatStore';
import { useConversationRealtime } from '@/features/chat/hooks/useConversationRealtime';
import {
  useSendMessageMutation,
  useThreadMessages,
  useToggleReactionMutation,
} from '@/features/chat/hooks/useThreadMessages';
import {
  type ConversationSummary,
  getChatThemeColors,
  isUserRecentlyActive,
  type PendingMessage,
} from '@/features/chat/types/chatTypes';
import { useAvatarUrl } from '@/features/profile/hooks/useProfile';
import type { UnlockedIdentity } from '@/lib/crypto/identity';
import { useOnlineStatus } from '@/lib/online';
import { useThemeStore } from '@/lib/theme';

export interface ChatThreadProps {
  chat: ConversationSummary;
  myUserId: string;
  myIdentity: UnlockedIdentity | null;
  showBackButton: boolean;
  onBack: () => void;
  onOpenDetails: () => void;
  onRequirePassword: (onUnlocked?: () => void) => void;
  onPeerOnlineChange: (online: boolean) => void;
}

export function ChatThread({
  chat,
  myUserId,
  myIdentity,
  showBackButton,
  onBack,
  onOpenDetails,
  onRequirePassword,
  onPeerOnlineChange,
}: ChatThreadProps) {
  const isOnline = useOnlineStatus();
  const appTheme = useThemeStore((s) => s.theme);
  const avatarUrl = useAvatarUrl(chat.otherAvatarPath);
  const themeColors = getChatThemeColors(chat.chatTheme, appTheme);

  const store = useChatStore();
  const draft = store.drafts[chat.conversationId] ?? '';
  const replyTo = store.replyTo[chat.conversationId] ?? null;
  const pendingMessages = store.pendingByConv[chat.conversationId] ?? [];
  const { setDraft, clearDraft, setReplyTo } = store;

  const threadQuery = useThreadMessages(chat.conversationId, myUserId, myIdentity);
  const messages = useMemo(() => mergeThreadMessages(threadQuery.data), [threadQuery.data]);
  const latestMessageId = messages[messages.length - 1]?.id ?? 0;

  const [livePeerReadId, setLivePeerReadId] = useState<number | null>(null);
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

  const isPeerTyping = chat.otherUserId ? realtime.typingUserIds.includes(chat.otherUserId) : false;

  const sendMutation = useSendMessageMutation(chat.conversationId, myUserId, myIdentity);
  const reactionMutation = useToggleReactionMutation(
    chat.conversationId,
    myUserId,
    Boolean(myIdentity),
  );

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

  function handleSend(text: string) {
    if (!myIdentity) {
      onRequirePassword(() => {
        handleSend(text);
      });
      return;
    }
    const clientId = crypto.randomUUID();
    const replyId = replyTo?.messageId ?? null;
    clearDraft(chat.conversationId);
    setReplyTo(chat.conversationId, null);
    sendMutation.mutate({ plaintext: text, replyToId: replyId, clientId });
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
    });
  }

  return (
    <div className="flex h-full min-w-0 flex-1 flex-col bg-surface">
      <ChatThreadHeader
        conversationId={chat.conversationId}
        displayName={chat.displayName}
        avatarUrl={avatarUrl.data ?? undefined}
        isPeerOnline={isPeerOnline}
        otherLastSeenAt={chat.otherLastSeenAt}
        showBackButton={showBackButton}
        isLocked={!myIdentity}
        onBack={onBack}
        onOpenDetails={onOpenDetails}
        onRequirePassword={() => {
          onRequirePassword();
        }}
      />

      <ChatThreadBody
        conversationId={chat.conversationId}
        isLoading={threadQuery.isLoading}
        isError={threadQuery.isError}
        messages={messages}
        pendingMessages={pendingMessages}
        hasMore={threadQuery.hasNextPage}
        loadingMore={threadQuery.isFetchingNextPage}
        isTyping={isPeerTyping}
        myUserId={myUserId}
        peerName={chat.displayName}
        peerAvatarUrl={avatarUrl.data ?? undefined}
        peerLastReadMessageId={effectivePeerReadId}
        themeColors={themeColors}
        onRefetch={() => {
          void threadQuery.refetch();
        }}
        onLoadMore={() => {
          void threadQuery.fetchNextPage();
        }}
        onReply={(msg) => {
          setReplyTo(chat.conversationId, {
            messageId: msg.id,
            senderId: msg.senderId,
            senderName: msg.senderId === myUserId ? 'You' : chat.displayName,
            text: msg.text,
          });
        }}
        onRetryPending={handleRetryPending}
        onToggleReaction={(messageId, emoji, remove) => {
          reactionMutation.mutate({ messageId, emoji, remove });
        }}
      />

      <MessageComposer
        conversationId={chat.conversationId}
        draft={draft}
        replyTo={replyTo}
        themeColors={themeColors}
        onDraftChange={(text) => {
          setDraft(chat.conversationId, text);
        }}
        onClearReply={() => {
          setReplyTo(chat.conversationId, null);
        }}
        onTypingChange={realtime.sendTyping}
        onSend={handleSend}
      />
    </div>
  );
}
