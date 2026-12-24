import { motion } from 'motion/react';
import { MessageBubble } from '@/features/chat/components/MessageBubble';
import { PendingMessageRow } from '@/features/chat/components/PendingMessageRow';
import type { TimelineRow } from '@/features/chat/lib/groupMessageHelpers';
import type {
  DecryptedMessage,
  GroupMemberInfo,
  PendingMessage,
} from '@/features/chat/types/chatTypes';
import { TRANSITION_FADE } from '@/lib/motion';

export function MessageListRow({
  item,
  conversationType,
  myUserId,
  peerName,
  peerAvatarUrl,
  peerLastReadMessageId,
  themeColors,
  messageById,
  memberById,
  groupReadLabels,
  starredMessageIds,
  highlightedMessageId,
  isScrolling,
  onReply,
  onCopy,
  onForward,
  onToggleStar,
  onEdit,
  onDelete,
  onReport,
  onJumpToReply,
  onRetryPending,
  onCancelPending,
  onToggleReaction,
}: {
  item: TimelineRow;
  conversationType: 'direct' | 'group';
  myUserId: string;
  peerName: string;
  peerAvatarUrl?: string;
  peerLastReadMessageId: number | null;
  themeColors: { background: string; ink: string };
  messageById: Map<number, DecryptedMessage>;
  memberById: Map<string, GroupMemberInfo>;
  groupReadLabels: Map<number, string>;
  starredMessageIds?: Set<number>;
  highlightedMessageId?: number | null;
  isScrolling?: boolean;
  onReply: (message: DecryptedMessage) => void;
  onCopy: (message: DecryptedMessage) => void;
  onForward: (message: DecryptedMessage) => void;
  onToggleStar?: (message: DecryptedMessage) => void;
  onEdit: (message: DecryptedMessage) => void;
  onDelete: (message: DecryptedMessage) => void;
  onReport?: (message: DecryptedMessage) => void;
  onJumpToReply: (messageId: number) => void;
  onRetryPending: (pending: PendingMessage) => void;
  onCancelPending: (pending: PendingMessage) => void;
  onToggleReaction: (messageId: number, emoji: string, remove: boolean) => void;
}) {
  if (item.kind === 'date') {
    return (
      <motion.div
        animate={{ opacity: isScrolling ? 0.55 : 1 }}
        transition={TRANSITION_FADE}
        className="my-4 flex justify-center"
      >
        <span className="rounded-full border border-line bg-surface px-3 py-1 text-[12px] leading-[16px] font-medium text-muted">
          {item.label}
        </span>
      </motion.div>
    );
  }

  if (item.kind === 'system') {
    return (
      <div className="my-2 flex justify-center px-4 text-center">
        <span className="rounded-full bg-surface-subtle px-3 py-1 text-[12px] leading-[16px] text-muted">
          {item.message.decryptStatus === 'ok' ? item.message.text : 'Group activity updated'}
        </span>
      </div>
    );
  }

  if (item.kind === 'pending') {
    return (
      <PendingMessageRow
        pending={item.pending}
        themeColors={themeColors}
        onRetry={onRetryPending}
        onCancel={onCancelPending}
      />
    );
  }

  const sender = memberById.get(item.message.senderId);
  const replyTarget = item.message.replyToId
    ? (messageById.get(item.message.replyToId) ?? null)
    : null;
  const replySender = replyTarget ? memberById.get(replyTarget.senderId) : undefined;

  return (
    <MessageBubble
      message={item.message}
      isOwn={item.message.senderId === myUserId}
      isStarred={starredMessageIds?.has(item.message.id)}
      isHighlighted={highlightedMessageId === item.message.id}
      groupedWithPrev={item.groupedWithPrev}
      senderName={sender?.displayName ?? peerName}
      senderAvatarPath={sender?.avatarPath}
      fallbackAvatarUrl={conversationType === 'direct' ? peerAvatarUrl : undefined}
      showSenderLabel={conversationType === 'group' && !item.groupedWithPrev}
      replySenderName={replySender?.displayName ?? peerName}
      themeColors={themeColors}
      isReadByPeer={
        conversationType === 'direct' &&
        peerLastReadMessageId !== null &&
        peerLastReadMessageId >= item.message.id
      }
      readByLabel={groupReadLabels.get(item.message.id)}
      replyTarget={replyTarget}
      myUserId={myUserId}
      onReply={onReply}
      onCopy={onCopy}
      onForward={onForward}
      onToggleStar={onToggleStar}
      onEdit={onEdit}
      onDelete={onDelete}
      onReport={onReport}
      onJumpToReply={onJumpToReply}
      onToggleReaction={onToggleReaction}
    />
  );
}
