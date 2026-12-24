import { AnimatePresence } from 'motion/react';
import { useEffect, useMemo, useRef } from 'react';
import { Button } from '@/components/ui/Button';
import { MessageBubble } from '@/features/chat/components/MessageBubble';
import { PendingMessageRow } from '@/features/chat/components/PendingMessageRow';
import { TypingDotsBubble } from '@/features/chat/components/TypingDotsBubble';
import { useVirtualList } from '@/features/chat/hooks/useVirtualList';
import {
  formatDateSeparator,
  isSameDay,
  shouldGroupMessages,
} from '@/features/chat/lib/chatFormatters';
import type { DecryptedMessage, PendingMessage } from '@/features/chat/types/chatTypes';

type TimelineRow =
  | { kind: 'date'; key: string; label: string }
  | { kind: 'message'; key: string; message: DecryptedMessage; groupedWithPrev: boolean }
  | { kind: 'pending'; key: string; pending: PendingMessage };

export interface MessageListProps {
  conversationId: string;
  messages: DecryptedMessage[];
  pendingMessages: PendingMessage[];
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
  onEdit: (message: DecryptedMessage) => void;
  onDelete: (message: DecryptedMessage) => void;
  onRetryPending: (pending: PendingMessage) => void;
  onCancelPending: (pending: PendingMessage) => void;
  onToggleReaction: (messageId: number, emoji: string, remove: boolean) => void;
}

export function MessageList({
  conversationId,
  messages,
  pendingMessages,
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
  onEdit,
  onDelete,
  onRetryPending,
  onCancelPending,
  onToggleReaction,
}: MessageListProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const messageById = useMemo(() => new Map(messages.map((m) => [m.id, m])), [messages]);

  const rows = useMemo<TimelineRow[]>(() => {
    const out: TimelineRow[] = [];
    let prevDate: Date | null = null;
    for (let i = 0; i < messages.length; i += 1) {
      const msg = messages[i];
      if (!msg) continue;
      const currDate = new Date(msg.createdAt);
      if (!prevDate || !isSameDay(prevDate, currDate)) {
        out.push({
          kind: 'date',
          key: `date-${msg.createdAt.slice(0, 10)}-${String(msg.id)}`,
          label: formatDateSeparator(msg.createdAt),
        });
      }
      prevDate = currDate;
      const prevMsg = i > 0 ? messages[i - 1] : undefined;
      out.push({
        kind: 'message',
        key: `msg-${String(msg.id)}`,
        message: msg,
        groupedWithPrev: shouldGroupMessages(prevMsg, msg),
      });
    }
    for (const p of pendingMessages) {
      out.push({ kind: 'pending', key: `pending-${p.clientId}`, pending: p });
    }
    return out;
  }, [messages, pendingMessages]);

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
              {item.kind === 'date' ? (
                <div className="my-4 flex justify-center">
                  <span className="rounded-full border border-line bg-surface px-3 py-1 text-[12px] leading-[16px] font-medium text-muted">
                    {item.label}
                  </span>
                </div>
              ) : item.kind === 'message' ? (
                <MessageBubble
                  message={item.message}
                  isOwn={item.message.senderId === myUserId}
                  groupedWithPrev={item.groupedWithPrev}
                  peerName={peerName}
                  peerAvatarUrl={peerAvatarUrl}
                  themeColors={themeColors}
                  isReadByPeer={
                    peerLastReadMessageId !== null && peerLastReadMessageId >= item.message.id
                  }
                  replyTarget={
                    item.message.replyToId
                      ? (messageById.get(item.message.replyToId) ?? null)
                      : null
                  }
                  myUserId={myUserId}
                  onReply={onReply}
                  onCopy={onCopy}
                  onForward={onForward}
                  onEdit={onEdit}
                  onDelete={onDelete}
                  onJumpToReply={handleJumpToReply}
                  onToggleReaction={onToggleReaction}
                />
              ) : (
                <PendingMessageRow
                  pending={item.pending}
                  themeColors={themeColors}
                  onRetry={onRetryPending}
                  onCancel={onCancelPending}
                />
              )}
            </div>
          );
        })}
      </div>

      <AnimatePresence>{isTyping && <TypingDotsBubble displayName={peerName} />}</AnimatePresence>
    </div>
  );
}
