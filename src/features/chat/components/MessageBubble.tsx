import { MoreHorizontal } from 'lucide-react';
import { motion, type PanInfo } from 'motion/react';
import { useRef, useState } from 'react';
import { Avatar } from '@/components/ui/Avatar';
import { BubbleCardContent } from '@/features/chat/components/BubbleCardContent';
import { BubbleReactions } from '@/features/chat/components/BubbleReactions';
import { MessageContextMenu } from '@/features/chat/components/MessageContextMenu';
import type { DecryptedMessage } from '@/features/chat/types/chatTypes';

const EDIT_WINDOW_MS = 15 * 60_000;

export interface MessageBubbleProps {
  message: DecryptedMessage;
  isOwn: boolean;
  groupedWithPrev: boolean;
  peerName: string;
  peerAvatarUrl?: string;
  themeColors: { background: string; ink: string };
  isReadByPeer: boolean;
  replyTarget?: DecryptedMessage | null;
  myUserId: string;
  onReply: (message: DecryptedMessage) => void;
  onCopy: (message: DecryptedMessage) => void;
  onForward: (message: DecryptedMessage) => void;
  onEdit: (message: DecryptedMessage) => void;
  onDelete: (message: DecryptedMessage) => void;
  onJumpToReply: (messageId: number) => void;
  onToggleReaction: (messageId: number, emoji: string, remove: boolean) => void;
}

export function MessageBubble({
  message,
  isOwn,
  groupedWithPrev,
  peerName,
  peerAvatarUrl,
  themeColors,
  isReadByPeer,
  replyTarget,
  myUserId,
  onReply,
  onCopy,
  onForward,
  onEdit,
  onDelete,
  onJumpToReply,
  onToggleReaction,
}: MessageBubbleProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [canEditMenu, setCanEditMenu] = useState(false);
  const longPressTimerRef = useRef<number | null>(null);

  const isDeleted = Boolean(message.deletedAt);
  const canDelete = isOwn && !isDeleted;

  function openMenu() {
    if (isDeleted) return;
    const withinWindow = Date.now() - new Date(message.createdAt).getTime() <= EDIT_WINDOW_MS;
    setCanEditMenu(isOwn && message.kind === 'text' && withinWindow);
    setMenuOpen(true);
  }

  const initialAnim = message.isLive
    ? isOwn
      ? { opacity: 0, scale: 0.92, y: 16 }
      : { opacity: 0, x: -16 }
    : false;

  function handleDragEnd(_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) {
    if (isDeleted) return;
    const threshold = isOwn ? info.offset.x <= -32 : info.offset.x >= 32;
    if (threshold) onReply(message);
  }

  function clearLongPress() {
    if (longPressTimerRef.current) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  }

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
          {!groupedWithPrev && <Avatar name={peerName} src={peerAvatarUrl} size="sm" />}
        </div>
      )}

      <motion.div
        drag={isDeleted ? false : 'x'}
        dragConstraints={isOwn ? { left: -56, right: 0 } : { left: 0, right: 56 }}
        dragElastic={0.15}
        dragSnapToOrigin
        onDragEnd={handleDragEnd}
        onContextMenu={(e) => {
          if (isDeleted) return;
          e.preventDefault();
          openMenu();
        }}
        onPointerDown={(e) => {
          if (isDeleted || e.pointerType !== 'touch') return;
          clearLongPress();
          longPressTimerRef.current = window.setTimeout(() => {
            openMenu();
          }, 500);
        }}
        onPointerUp={clearLongPress}
        onPointerCancel={clearLongPress}
        onPointerMove={clearLongPress}
        className={`relative flex max-w-[78%] flex-col sm:max-w-[68%] ${
          isOwn ? 'items-end' : 'items-start'
        }`}
      >
        <BubbleCardContent
          message={message}
          isOwn={isOwn}
          isDeleted={isDeleted}
          peerName={peerName}
          myUserId={myUserId}
          replyTarget={replyTarget}
          themeColors={themeColors}
          isReadByPeer={isReadByPeer}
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
                  if (menuOpen) {
                    setMenuOpen(false);
                  } else {
                    openMenu();
                  }
                }}
                className="mt-0.5 inline-flex h-8 w-8 items-center justify-center rounded-[6px] text-muted transition-opacity hover:bg-surface-subtle hover:text-ink sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
              >
                <MoreHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            <MessageContextMenu
              open={menuOpen}
              onClose={() => {
                setMenuOpen(false);
              }}
              hasText={Boolean(message.text)}
              canEdit={canEditMenu}
              canDelete={canDelete}
              onReply={() => {
                onReply(message);
              }}
              onCopy={() => {
                onCopy(message);
              }}
              onForward={() => {
                onForward(message);
              }}
              onEdit={() => {
                onEdit(message);
              }}
              onDelete={() => {
                onDelete(message);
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
