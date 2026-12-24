import { Check, CheckCheck } from 'lucide-react';
import { DecryptedAttachmentView } from '@/features/chat/components/DecryptedAttachmentView';
import { formatMessageTime } from '@/features/chat/lib/chatFormatters';
import type { DecryptedMessage } from '@/features/chat/types/chatTypes';

export function BubbleCardContent({
  message,
  isOwn,
  isDeleted,
  peerName,
  myUserId,
  replyTarget,
  themeColors,
  isReadByPeer,
  onJumpToReply,
}: {
  message: DecryptedMessage;
  isOwn: boolean;
  isDeleted: boolean;
  peerName: string;
  myUserId: string;
  replyTarget?: DecryptedMessage | null;
  themeColors: { background: string; ink: string };
  isReadByPeer: boolean;
  onJumpToReply: (messageId: number) => void;
}) {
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
            {replyTarget ? (replyTarget.senderId === myUserId ? 'You' : peerName) : 'Reply'}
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
        <p className="whitespace-pre-wrap">{isDeleted ? 'Message deleted' : message.text}</p>
      )}

      <div
        className={`mt-1 flex items-center justify-end gap-1 font-mono text-[11px] leading-[14px] tabular-nums ${
          isOwn && !isDeleted ? 'opacity-80' : 'text-muted'
        }`}
      >
        {message.editedAt && !isDeleted && <span>Edited ·</span>}
        <span>{formatMessageTime(message.createdAt)}</span>
        {isOwn &&
          !isDeleted &&
          (isReadByPeer ? (
            <CheckCheck className="h-3.5 w-3.5" aria-label="Read" />
          ) : (
            <Check className="h-3.5 w-3.5" aria-label="Sent" />
          ))}
      </div>
    </div>
  );
}
