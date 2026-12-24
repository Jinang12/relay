import { MoreHorizontal } from 'lucide-react';
import { motion } from 'motion/react';
import { Avatar } from '@/components/ui/Avatar';
import { BubbleCardContent } from '@/features/chat/components/BubbleCardContent';
import { BubbleReactions } from '@/features/chat/components/BubbleReactions';
import { MessageContextMenu } from '@/features/chat/components/MessageContextMenu';
import { useMessageBubbleGestures } from '@/features/chat/hooks/useMessageBubbleGestures';
import type { DecryptedMessage } from '@/features/chat/types/chatTypes';
import { useAvatarUrl } from '@/features/profile/hooks/useProfile';

export interface MessageBubbleProps {
  message: DecryptedMessage;
  isOwn: boolean;
  isStarred?: boolean;
  groupedWithPrev: boolean;
  senderName: string;
  senderAvatarPath?: string | null;
  fallbackAvatarUrl?: string;
  showSenderLabel: boolean;
  replySenderName: string;
  themeColors: { background: string; ink: string };
  isReadByPeer: boolean;
  readByLabel?: string;
  replyTarget?: DecryptedMessage | null;
  myUserId: string;
  onReply: (message: DecryptedMessage) => void;
  onCopy: (message: DecryptedMessage) => void;
  onForward: (message: DecryptedMessage) => void;
  onToggleStar?: (message: DecryptedMessage) => void;
  onEdit: (message: DecryptedMessage) => void;
  onDelete: (message: DecryptedMessage) => void;
  onReport?: (message: DecryptedMessage) => void;
  onJumpToReply: (messageId: number) => void;
  onToggleReaction: (messageId: number, emoji: string, remove: boolean) => void;
}

export function MessageBubble({
  message,
  isOwn,
  isStarred,
  groupedWithPrev,
  senderName,
  senderAvatarPath,
  fallbackAvatarUrl,
  showSenderLabel,
  replySenderName,
  themeColors,
  isReadByPeer,
  readByLabel,
  replyTarget,
  myUserId,
  onReply,
  onCopy,
  onForward,
  onToggleStar,
  onEdit,
  onDelete,
  onReport,
  onJumpToReply,
  onToggleReaction,
}: MessageBubbleProps) {
  const isDeleted = Boolean(message.deletedAt);
  const canDelete = isOwn && !isDeleted;
  const senderAvatarQuery = useAvatarUrl(!isOwn && !groupedWithPrev ? senderAvatarPath : null);
  const resolvedAvatarUrl = senderAvatarQuery.data ?? fallbackAvatarUrl;
  const gestures = useMessageBubbleGestures({ message, isOwn, isDeleted, onReply });

  const initialAnim = message.isLive
    ? isOwn
      ? { opacity: 0, scale: 0.92, y: 16 }
      : { opacity: 0, x: -16 }
    : false;

  return (
    <motion.div
      initial={initialAnim}
      animate={{ opacity: 1, scale: 1, x: 0, y: 0 }}
      transition={{ type: 'spring', stiffness: 420, damping: 28 }}
      className={`group flex w-full items-end gap-2 ${isOwn ? 'justify-end' : 'justify-start'} ${
        groupedWithPrev ? 'mt-1' : 'mt-4'
      }`}
    >
      {!isOwn && (
        <div className="w-8 shrink-0">
          {!groupedWithPrev && <Avatar name={senderName} src={resolvedAvatarUrl} size="sm" />}
        </div>
      )}

      <motion.div
        drag={isDeleted ? false : 'x'}
        dragConstraints={isOwn ? { left: -56, right: 0 } : { left: 0, right: 56 }}
        dragElastic={0.15}
        dragSnapToOrigin
        onDragEnd={gestures.handleDragEnd}
        onContextMenu={(e) => {
          if (isDeleted) return;
          e.preventDefault();
          gestures.openMenu();
        }}
        onPointerDown={(e) => {
          gestures.startLongPress(e.pointerType);
        }}
        onPointerUp={gestures.clearLongPress}
        onPointerCancel={gestures.clearLongPress}
        onPointerMove={gestures.clearLongPress}
        className={`relative flex max-w-[78%] flex-col sm:max-w-[68%] ${
          isOwn ? 'items-end' : 'items-start'
        }`}
      >
        <BubbleCardContent
          message={message}
          isOwn={isOwn}
          isDeleted={isDeleted}
          isStarred={isStarred}
          senderLabel={showSenderLabel ? senderName : undefined}
          replySenderName={replySenderName}
          myUserId={myUserId}
          replyTarget={replyTarget}
          themeColors={themeColors}
          isReadByPeer={isReadByPeer}
          readByLabel={readByLabel}
          onJumpToReply={onJumpToReply}
        />

        {!isDeleted && (
          <>
            <div className="flex items-center gap-1">
              <BubbleReactions
                messageId={message.id}
                reactions={message.reactions}
                myUserId={myUserId}
                onReply={() => {
                  onReply(message);
                }}
                onToggleReaction={onToggleReaction}
              />
              <button
                type="button"
                aria-label="Message actions"
                onClick={(e) => {
                  e.stopPropagation();
                  if (gestures.menuOpen) {
                    gestures.setMenuOpen(false);
                  } else {
                    gestures.openMenu();
                  }
                }}
                className="mt-0.5 inline-flex h-8 w-8 items-center justify-center rounded-[6px] text-muted transition-opacity hover:bg-surface-subtle hover:text-ink sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
              >
                <MoreHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            <MessageContextMenu
              open={gestures.menuOpen}
              onClose={() => {
                gestures.setMenuOpen(false);
              }}
              hasText={Boolean(message.text)}
              canEdit={gestures.canEditMenu}
              canDelete={canDelete}
              isStarred={Boolean(isStarred)}
              canReport={!isOwn && Boolean(onReport)}
              onReply={() => {
                onReply(message);
              }}
              onCopy={() => {
                onCopy(message);
              }}
              onForward={() => {
                onForward(message);
              }}
              onToggleStar={() => {
                onToggleStar?.(message);
              }}
              onEdit={() => {
                onEdit(message);
              }}
              onDelete={() => {
                onDelete(message);
              }}
              onReport={() => {
                onReport?.(message);
              }}
              onReact={(emoji) => {
                const reacted = message.reactions.some(
                  (r) => r.user_id === myUserId && r.emoji === emoji,
                );
                onToggleReaction(message.id, emoji, reacted);
              }}
            />
          </>
        )}
      </motion.div>
    </motion.div>
  );
}
