import { Check, CheckCheck, Star } from 'lucide-react';
import { Fragment } from 'react';
import { DecryptedAttachmentView } from '@/features/chat/components/DecryptedAttachmentView';
import { formatMessageTime } from '@/features/chat/lib/chatFormatters';
import { splitTextMentions } from '@/features/chat/lib/groupMessageHelpers';
import type { DecryptedMessage } from '@/features/chat/types/chatTypes';

export function BubbleCardContent({
  message,
  isOwn,
  isDeleted,
  isStarred,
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

  return (
    <div
      style={
        isOwn && !isDeleted
          ? { backgroundColor: themeColors.background, color: themeColors.ink }
          : undefined
      }
      className={`rounded-[16px] px-3.5 py-2.5 text-[15px] leading-[22px] break-words ${
        isDeleted
          ? 'border border-line bg-canvas text-muted italic'
          : isOwn
            ? 'rounded-br-[6px]'
            : 'rounded-bl-[6px] bg-surface-subtle text-ink'
      } ${message.decryptStatus !== 'ok' ? 'italic opacity-80' : ''}`}
    >
      {!isOwn && senderLabel && !isDeleted && (
        <div className="mb-1 text-[12px] leading-[16px] font-semibold text-accent">
          {senderLabel}
        </div>
      )}

      {!isDeleted && message.replyToId && (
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
            {replyTarget ? (replyTarget.senderId === myUserId ? 'You' : replySenderName) : 'Reply'}
          </span>
          <span className="line-clamp-1 opacity-85">
            {replyTarget ? replyTarget.text || 'Attachment' : 'Original message'}
          </span>
        </button>
      )}

      {!isDeleted &&
        message.attachments.map((att) => (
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

      {(message.text || isDeleted) && (
        <p className="whitespace-pre-wrap">
          {isDeleted
            ? 'Message deleted'
            : mentionParts.map((part, idx) =>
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

      <div
        className={`mt-1 flex items-center justify-end gap-1 font-mono text-[11px] leading-[14px] tabular-nums ${
          isOwn && !isDeleted ? 'opacity-80' : 'text-muted'
        }`}
      >
        {isStarred && !isDeleted && <Star className="h-3 w-3 fill-current" aria-label="Starred" />}
        {message.editedAt && !isDeleted && <span>Edited ·</span>}
        <span>{formatMessageTime(message.createdAt)}</span>
        {isOwn &&
          !isDeleted &&
          (isReadByPeer || Boolean(readByLabel) ? (
            <CheckCheck className="h-3.5 w-3.5" aria-label={readByLabel ?? 'Read'} />
          ) : (
            <Check className="h-3.5 w-3.5" aria-label="Sent" />
          ))}
      </div>
      {isOwn && !isDeleted && readByLabel && (
        <div className="mt-0.5 text-right text-[11px] leading-[14px] opacity-80">{readByLabel}</div>
      )}
    </div>
  );
}
