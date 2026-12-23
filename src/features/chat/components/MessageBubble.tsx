import { Check, CheckCheck } from 'lucide-react';
import { motion, type PanInfo } from 'motion/react';
import { Avatar } from '@/components/ui/Avatar';
import { BubbleReactions } from '@/features/chat/components/BubbleReactions';
import { formatMessageTime } from '@/features/chat/lib/chatFormatters';
import type { DecryptedMessage } from '@/features/chat/types/chatTypes';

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
  onJumpToReply,
  onToggleReaction,
}: MessageBubbleProps) {
  const initialAnim = message.isLive
    ? isOwn
      ? { opacity: 0, scale: 0.92, y: 16 }
      : { opacity: 0, x: -16 }
    : false;

  function handleDragEnd(_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) {
    const threshold = isOwn ? info.offset.x <= -32 : info.offset.x >= 32;
    if (threshold) {
      onReply(message);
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
        drag="x"
        dragConstraints={isOwn ? { left: -56, right: 0 } : { left: 0, right: 56 }}
        dragElastic={0.15}
        dragSnapToOrigin
        onDragEnd={handleDragEnd}
        className={`relative flex max-w-[78%] flex-col sm:max-w-[68%] ${
          isOwn ? 'items-end' : 'items-start'
        }`}
      >
        <div
          style={
            isOwn ? { backgroundColor: themeColors.background, color: themeColors.ink } : undefined
          }
          className={`rounded-[16px] px-3.5 py-2.5 text-[15px] leading-[22px] break-words ${
            isOwn ? 'rounded-br-[6px]' : 'rounded-bl-[6px] bg-surface-subtle text-ink'
          } ${message.decryptStatus !== 'ok' ? 'italic opacity-80' : ''}`}
        >
          {message.replyToId && (
            <button
              type="button"
              onClick={() => {
                if (message.replyToId) onJumpToReply(message.replyToId);
              }}
              className={`mb-1.5 flex w-full flex-col rounded-[6px] border-l-2 px-2 py-1 text-left text-[12px] leading-[16px] ${
                isOwn ? 'border-current/60 bg-black/10' : 'border-accent bg-surface/80'
              }`}
            >
              <span className="font-semibold">
                {replyTarget ? (replyTarget.senderId === myUserId ? 'You' : peerName) : 'Reply'}
              </span>
              <span className="line-clamp-1 opacity-85">
                {replyTarget ? replyTarget.text : 'Original message'}
              </span>
            </button>
          )}

          <p className="whitespace-pre-wrap">{message.text}</p>

          <div
            className={`mt-1 flex items-center justify-end gap-1 font-mono text-[11px] leading-[14px] tabular-nums ${
              isOwn ? 'opacity-80' : 'text-muted'
            }`}
          >
            <span>{formatMessageTime(message.createdAt)}</span>
            {isOwn &&
              (isReadByPeer ? (
                <CheckCheck className="h-3.5 w-3.5" aria-label="Read" />
              ) : (
                <Check className="h-3.5 w-3.5" aria-label="Sent" />
              ))}
          </div>
        </div>

        <BubbleReactions
          messageId={message.id}
          reactions={message.reactions}
          myUserId={myUserId}
          onReply={() => {
            onReply(message);
          }}
          onToggleReaction={onToggleReaction}
        />
      </motion.div>
    </motion.div>
  );
}
