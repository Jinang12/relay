import { Check, CheckCheck, Star } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { Fragment } from 'react';
import { DecryptedAttachmentView } from '@/features/chat/components/DecryptedAttachmentView';
import { formatMessageTime } from '@/features/chat/lib/chatFormatters';
import { splitTextMentions } from '@/features/chat/lib/groupMessageHelpers';
import type { DecryptedMessage } from '@/features/chat/types/chatTypes';
import { SPRING_POP, TRANSITION_FAST_FADE } from '@/lib/motion';

export function BubbleCardContent({
  message,
  isOwn,
  isDeleted,
  isStarred,
  isHighlighted,
  senderLabel,
  replySenderName,
  myUserId,
  replyTarget,
  themeColors,
  isReadByPeer,
  readByLabel,
  onJumpToReply,
}: {
  message: DecryptedMessage;
  isOwn: boolean;
  isDeleted: boolean;
  isStarred?: boolean;
  isHighlighted?: boolean;
  senderLabel?: string;
  replySenderName: string;
  myUserId: string;
  replyTarget?: DecryptedMessage | null;
  themeColors: { background: string; ink: string };
  isReadByPeer: boolean;
  readByLabel?: string;
  onJumpToReply: (messageId: number) => void;
}) {
  const mentionParts = message.text ? splitTextMentions(message.text) : [];
  const isRead = isReadByPeer || Boolean(readByLabel);

  return (
    <div
      style={
        isOwn && !isDeleted
          ? { backgroundColor: themeColors.background, color: themeColors.ink }
          : undefined
      }
      className={`relative rounded-[18px] px-4 py-2.5 text-[15px] leading-[22px] break-words ${
        isDeleted
          ? 'border border-line bg-canvas text-muted italic'
          : isOwn
            ? 'rounded-br-[6px]'
            : 'rounded-bl-[6px] bg-surface-subtle text-ink'
      } ${message.decryptStatus !== 'ok' ? 'italic opacity-80' : ''}`}
    >
      <AnimatePresence>
        {isHighlighted && (
          <motion.span
            key="reply-highlight"
            aria-hidden="true"
            initial={{ opacity: 0.45, scale: 1.03 }}
            animate={{ opacity: 0, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.9, ease: 'easeOut' }}
            className="pointer-events-none absolute -inset-1 rounded-[20px] ring-2 ring-accent bg-accent/15"
          />
        )}
      </AnimatePresence>

      <AnimatePresence mode="wait" initial={false}>
        {isDeleted ? (
          <motion.p
            key="deleted-body"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={TRANSITION_FAST_FADE}
            className="whitespace-pre-wrap"
          >
            Message deleted
          </motion.p>
        ) : (
          <motion.div
            key="live-body"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={TRANSITION_FAST_FADE}
          >
            {!isOwn && senderLabel && (
              <div className="mb-1 text-[12px] leading-[16px] font-semibold text-accent">
                {senderLabel}
              </div>
            )}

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
                  {replyTarget
                    ? replyTarget.senderId === myUserId
                      ? 'You'
                      : replySenderName
                    : 'Reply'}
                </span>
                <span className="line-clamp-1 opacity-85">
                  {replyTarget ? replyTarget.text || 'Attachment' : 'Original message'}
                </span>
              </button>
            )}

            {message.attachments.map((att) => (
              <DecryptedAttachmentView
                key={att.storagePath}
                attachment={att}
                kind={message.kind}
                conversationId={message.conversationId}
                senderId={message.senderId}
                clientId={message.clientId}
                isOwn={isOwn}
              />
            ))}

            {message.text && (
              <p className="whitespace-pre-wrap">
                {mentionParts.map((part, idx) =>
                  part.isMention ? (
                    <span key={idx} className="font-semibold underline decoration-current/40">
                      {part.text}
                    </span>
                  ) : (
                    <Fragment key={idx}>{part.text}</Fragment>
                  ),
                )}
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <div
        className={`mt-1 flex items-center justify-end gap-1 font-mono text-[11px] leading-[14px] tabular-nums ${
          isOwn && !isDeleted ? 'opacity-80' : 'text-muted'
        }`}
      >
        {isStarred && !isDeleted && <Star className="h-3 w-3 fill-current" aria-label="Starred" />}
        {message.editedAt && !isDeleted && <span>Edited ·</span>}
        <span>{formatMessageTime(message.createdAt)}</span>
        {isOwn && !isDeleted && (
          <AnimatePresence mode="popLayout" initial={false}>
            {isRead ? (
              <motion.span
                key="read"
                initial={{ opacity: 0, scale: 0.6 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.6 }}
                transition={SPRING_POP}
                className="inline-flex"
              >
                <CheckCheck className="h-3.5 w-3.5" aria-label={readByLabel ?? 'Read'} />
              </motion.span>
            ) : (
              <motion.span
                key="sent"
                initial={{ opacity: 0, scale: 0.6 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.6 }}
                transition={SPRING_POP}
                className="inline-flex"
              >
                <Check className="h-3.5 w-3.5" aria-label="Sent" />
              </motion.span>
            )}
          </AnimatePresence>
        )}
      </div>
      {isOwn && !isDeleted && readByLabel && (
        <div className="mt-0.5 text-right text-[11px] leading-[14px] opacity-80">{readByLabel}</div>
      )}
    </div>
  );
}
