import { MoreHorizontal } from 'lucide-react';
import { motion } from 'motion/react';
import { Avatar } from '@/components/ui/Avatar';
import { BubbleCardContent } from '@/features/chat/components/BubbleCardContent';
import { BubbleReactions } from '@/features/chat/components/BubbleReactions';
import { MessageContextMenu } from '@/features/chat/components/MessageContextMenu';
import { useMessageBubbleGestures } from '@/features/chat/hooks/useMessageBubbleGestures';
import type { DecryptedMessage } from '@/features/chat/types/chatTypes';
import { useAvatarUrl } from '@/features/profile/hooks/useProfile';
import { SPRING_POP } from '@/lib/motion';

export interface MessageBubbleProps {
  message: DecryptedMessage;
  isOwn: boolean;
  isStarred?: boolean;
  isHighlighted?: boolean;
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

export function MessageBubble(props: MessageBubbleProps) {
  const { message, isOwn, isStarred, groupedWithPrev } = props;
  const isDeleted = Boolean(message.deletedAt);
  const senderAvatarQuery = useAvatarUrl(
    !isOwn && !groupedWithPrev ? props.senderAvatarPath : null,
  );
  const resolvedAvatarUrl = senderAvatarQuery.data ?? props.fallbackAvatarUrl;
  const gestures = useMessageBubbleGestures({
    message,
    isOwn,
    isDeleted,
    onReply: props.onReply,
  });

  const initialAnim = message.isLive
    ? isOwn
      ? { opacity: 0, scale: 0.9, y: 18 }
      : { opacity: 0, x: -16 }
    : false;

  return (
    <motion.div
      initial={initialAnim}
      animate={{ opacity: 1, scale: 1, x: 0, y: 0 }}
      transition={SPRING_POP}
      className={`group flex w-full items-end gap-2 ${isOwn ? 'justify-end' : 'justify-start'} ${
        groupedWithPrev ? 'mt-1' : 'mt-4'
      }`}
    >
      {!isOwn && (
        <div className="w-8 shrink-0">
          {!groupedWithPrev && <Avatar name={props.senderName} src={resolvedAvatarUrl} size="sm" />}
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
          gestures.openMenuAtPoint(e.currentTarget.getBoundingClientRect(), e.clientX, e.clientY);
        }}
        onPointerDown={(e) => {
          gestures.startLongPress(
            e.pointerType,
            e.currentTarget.getBoundingClientRect(),
            e.clientX,
            e.clientY,
          );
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
          isHighlighted={props.isHighlighted}
          senderLabel={props.showSenderLabel ? props.senderName : undefined}
          replySenderName={props.replySenderName}
          myUserId={props.myUserId}
          replyTarget={props.replyTarget}
          themeColors={props.themeColors}
          isReadByPeer={props.isReadByPeer}
          readByLabel={props.readByLabel}
          onJumpToReply={props.onJumpToReply}
        />

        {!isDeleted && (
          <>
            <div className="flex items-center gap-1">
              <BubbleReactions
                messageId={message.id}
                reactions={message.reactions}
                myUserId={props.myUserId}
                onReply={() => {
                  props.onReply(message);
                }}
                onToggleReaction={props.onToggleReaction}
              />
              <button
                type="button"
                aria-label="Message actions"
                onClick={(e) => {
                  e.stopPropagation();
                  if (gestures.menuOpen) {
                    gestures.setMenuOpen(false);
                  } else {
                    gestures.openMenu(isOwn ? 'top right' : 'top left');
                  }
                }}
                className="mt-0.5 inline-flex h-8 w-8 items-center justify-center rounded-[6px] text-muted transition-opacity opacity-0 hover:bg-surface-subtle hover:text-ink group-hover:opacity-100 group-focus-within:opacity-100"
              >
                <MoreHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            <MessageContextMenu
              open={gestures.menuOpen}
              origin={gestures.menuOrigin}
              onClose={() => {
                gestures.setMenuOpen(false);
              }}
              hasText={Boolean(message.text)}
              canEdit={gestures.canEditMenu}
              canDelete={isOwn && !isDeleted}
              isStarred={Boolean(isStarred)}
              canReport={!isOwn && Boolean(props.onReport)}
              onReply={() => {
                props.onReply(message);
              }}
              onCopy={() => {
                props.onCopy(message);
              }}
              onForward={() => {
                props.onForward(message);
              }}
              onToggleStar={() => {
                props.onToggleStar?.(message);
              }}
              onEdit={() => {
                props.onEdit(message);
              }}
              onDelete={() => {
                props.onDelete(message);
              }}
              onReport={() => {
                props.onReport?.(message);
              }}
              onReact={(emoji) => {
                const reacted = message.reactions.some(
                  (r) => r.user_id === props.myUserId && r.emoji === emoji,
                );
                props.onToggleReaction(message.id, emoji, reacted);
              }}
            />
          </>
        )}
      </motion.div>
    </motion.div>
  );
}
