import { AnimatePresence } from 'motion/react';
import { useEffect, useMemo, useRef } from 'react';
import { Button } from '@/components/ui/Button';
import { MessageListRow } from '@/features/chat/components/MessageListRow';
import { TypingDotsBubble } from '@/features/chat/components/TypingDotsBubble';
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

export function MessageList({
  conversationId,
  conversationType,
  members,
  messages,
  pendingMessages,
  starredMessageIds,
  hasMore,
  loadingMore,
  isTyping,
  myUserId,
  peerName,
  peerAvatarUrl,
  peerLastReadMessageId,
  themeColors,
  onLoadMore,
  onReply,
  onCopy,
  onForward,
  onToggleStar,
  onEdit,
  onDelete,
  onReport,
  onRetryPending,
  onCancelPending,
  onToggleReaction,
}: MessageListProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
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

  const lastCountRef = useRef(0);
  useEffect(() => {
    lastCountRef.current = 0;
  }, [conversationId]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el || rows.length === 0) return;
    const isInitial = lastCountRef.current === 0;
    const addedAtEnd = rows.length > lastCountRef.current;
    const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 220;
    if (isInitial || (addedAtEnd && nearBottom) || isTyping) {
      scrollToIndex(rows.length - 1, 'end');
    }
    lastCountRef.current = rows.length;
  }, [rows.length, isTyping, scrollToIndex]);

  function handleJumpToReply(messageId: number) {
    const index = rows.findIndex((r) => r.kind === 'message' && r.message.id === messageId);
    if (index >= 0) {
      scrollToIndex(index, 'center');
    }
  }

  return (
    <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-4 sm:px-6">
      {hasMore && (
        <div className="mb-3 flex justify-center">
          <Button variant="secondary" size="sm" loading={loadingMore} onClick={onLoadMore}>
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
                peerName={peerName}
                peerAvatarUrl={peerAvatarUrl}
                peerLastReadMessageId={peerLastReadMessageId}
                themeColors={themeColors}
                messageById={messageById}
                memberById={memberById}
                groupReadLabels={groupReadLabels}
                starredMessageIds={starredMessageIds}
                onReply={onReply}
                onCopy={onCopy}
                onForward={onForward}
                onToggleStar={onToggleStar}
                onEdit={onEdit}
                onDelete={onDelete}
                onReport={onReport}
                onJumpToReply={handleJumpToReply}
                onRetryPending={onRetryPending}
                onCancelPending={onCancelPending}
                onToggleReaction={onToggleReaction}
              />
            </div>
          );
        })}
      </div>

      <AnimatePresence>{isTyping && <TypingDotsBubble displayName={peerName} />}</AnimatePresence>
    </div>
  );
}
