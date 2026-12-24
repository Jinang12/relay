import { AnimatePresence } from 'motion/react';
import { useMemo, useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { MessageListRow } from '@/features/chat/components/MessageListRow';
import { ScrollToBottomPill } from '@/features/chat/components/ScrollToBottomPill';
import { TypingDotsBubble } from '@/features/chat/components/TypingDotsBubble';
import { useMessageListScrollState } from '@/features/chat/hooks/useMessageListScrollState';
import { useVirtualList } from '@/features/chat/hooks/useVirtualList';
import {
  buildGroupReadLabels,
  buildMessageTimelineRows,
} from '@/features/chat/lib/groupMessageHelpers';
import type {
  DecryptedMessage,
  GroupMemberInfo,
  PendingMessage,
} from '@/features/chat/types/chatTypes';

export interface MessageListProps {
  conversationId: string;
  conversationType: 'direct' | 'group';
  members: GroupMemberInfo[];
  messages: DecryptedMessage[];
  pendingMessages: PendingMessage[];
  starredMessageIds?: Set<number>;
  hasMore: boolean;
  loadingMore: boolean;
  isTyping: boolean;
  myUserId: string;
  peerName: string;
  peerAvatarUrl?: string;
  peerLastReadMessageId: number | null;
  themeColors: { background: string; ink: string };
  onLoadMore: () => void;
  onReply: (message: DecryptedMessage) => void;
  onCopy: (message: DecryptedMessage) => void;
  onForward: (message: DecryptedMessage) => void;
  onToggleStar?: (message: DecryptedMessage) => void;
  onEdit: (message: DecryptedMessage) => void;
  onDelete: (message: DecryptedMessage) => void;
  onReport?: (message: DecryptedMessage) => void;
  onRetryPending: (pending: PendingMessage) => void;
  onCancelPending: (pending: PendingMessage) => void;
  onToggleReaction: (messageId: number, emoji: string, remove: boolean) => void;
}

export function MessageList(props: MessageListProps) {
  const { conversationType, members, messages, pendingMessages, isTyping, myUserId } = props;
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [highlightedMessageId, setHighlightedMessageId] = useState<number | null>(null);

  const messageById = useMemo(() => new Map(messages.map((m) => [m.id, m])), [messages]);
  const memberById = useMemo(() => new Map(members.map((m) => [m.userId, m])), [members]);
  const groupReadLabels = useMemo(() => {
    if (conversationType !== 'group') return new Map<number, string>();
    const ownIds = messages.filter((m) => m.senderId === myUserId && !m.deletedAt).map((m) => m.id);
    return buildGroupReadLabels(members, myUserId, ownIds);
  }, [conversationType, members, messages, myUserId]);

  const rows = useMemo(
    () => buildMessageTimelineRows(messages, pendingMessages),
    [messages, pendingMessages],
  );

  const { virtualItems, totalSize, measureElement, scrollToIndex } = useVirtualList({
    count: rows.length,
    scrollRef,
  });

  const scrollState = useMessageListScrollState({
    scrollRef,
    messageCount: rows.length,
    isTyping,
    scrollToIndex,
  });

  function handleJumpToReply(messageId: number) {
    const index = rows.findIndex((r) => r.kind === 'message' && r.message.id === messageId);
    if (index >= 0) {
      scrollToIndex(index, 'center');
      setHighlightedMessageId(messageId);
      window.setTimeout(() => {
        setHighlightedMessageId((cur) => (cur === messageId ? null : cur));
      }, 1100);
    }
  }

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <div
        ref={scrollRef}
        onScroll={scrollState.handleScroll}
        className="flex-1 overflow-y-auto px-4 py-4 sm:px-6"
      >
        {props.hasMore && (
          <div className="mb-3 flex justify-center">
            <Button
              variant="secondary"
              size="sm"
              loading={props.loadingMore}
              onClick={props.onLoadMore}
            >
              Load earlier messages
            </Button>
          </div>
        )}

        <div style={{ height: `${String(totalSize)}px` }} className="relative w-full">
          {virtualItems.map((virtualRow) => {
            const item = rows[virtualRow.index];
            if (!item) return null;
            return (
              <div
                key={item.key}
                data-index={virtualRow.index}
                ref={measureElement}
                style={{ transform: `translateY(${String(virtualRow.start)}px)` }}
                className="absolute top-0 left-0 w-full"
              >
                <MessageListRow
                  item={item}
                  conversationType={conversationType}
                  myUserId={myUserId}
                  peerName={props.peerName}
                  peerAvatarUrl={props.peerAvatarUrl}
                  peerLastReadMessageId={props.peerLastReadMessageId}
                  themeColors={props.themeColors}
                  messageById={messageById}
                  memberById={memberById}
                  groupReadLabels={groupReadLabels}
                  starredMessageIds={props.starredMessageIds}
                  highlightedMessageId={highlightedMessageId}
                  isScrolling={scrollState.isScrolling}
                  onReply={props.onReply}
                  onCopy={props.onCopy}
                  onForward={props.onForward}
                  onToggleStar={props.onToggleStar}
                  onEdit={props.onEdit}
                  onDelete={props.onDelete}
                  onReport={props.onReport}
                  onJumpToReply={handleJumpToReply}
                  onRetryPending={props.onRetryPending}
                  onCancelPending={props.onCancelPending}
                  onToggleReaction={props.onToggleReaction}
                />
              </div>
            );
          })}
        </div>

        <AnimatePresence>
          {isTyping && <TypingDotsBubble displayName={props.peerName} />}
        </AnimatePresence>
      </div>

      <ScrollToBottomPill
        visible={scrollState.awayFromBottom}
        unreadCount={scrollState.unseenWhileAway}
        onClick={scrollState.jumpToBottom}
      />
    </div>
  );
}
