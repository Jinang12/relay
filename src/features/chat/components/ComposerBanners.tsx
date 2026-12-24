import { FileText, Image as ImageIcon, X } from 'lucide-react';
import { IconButton } from '@/components/ui/IconButton';
import { formatByteSize } from '@/features/chat/lib/attachmentPrep';
import type {
  EditingTarget,
  ReplyPreview,
  StagedAttachmentInput,
} from '@/features/chat/types/chatTypes';

export function ComposerBanners({
  editingTarget,
  replyTo,
  stagedAttachment,
  onCancelEdit,
  onClearReply,
  onClearAttachment,
}: {
  editingTarget: EditingTarget | null;
  replyTo: ReplyPreview | null;
  stagedAttachment: StagedAttachmentInput | null;
  onCancelEdit: () => void;
  onClearReply: () => void;
  onClearAttachment: () => void;
}) {
  return (
    <>
      {editingTarget && (
        <div className="mb-2 flex items-center justify-between gap-2 rounded-[6px] border border-line bg-canvas px-3 py-2">
          <div className="min-w-0 border-l-2 border-accent pl-2">
            <div className="text-[12px] leading-[16px] font-semibold text-ink">Editing message</div>
            <div className="truncate text-[13px] leading-[18px] text-muted">
              {editingTarget.originalText}
            </div>
          </div>
          <IconButton label="Cancel edit" onClick={onCancelEdit} icon={<X className="h-4 w-4" />} />
        </div>
      )}

      {!editingTarget && replyTo && (
        <div className="mb-2 flex items-center justify-between gap-2 rounded-[6px] border border-line bg-canvas px-3 py-2">
          <div className="min-w-0 border-l-2 border-accent pl-2">
            <div className="text-[12px] leading-[16px] font-semibold text-ink">
              Replying to {replyTo.senderName}
            </div>
            <div className="truncate text-[13px] leading-[18px] text-muted">
              {replyTo.text || 'Attachment'}
            </div>
          </div>
          <IconButton
            label="Cancel reply"
            onClick={onClearReply}
            icon={<X className="h-4 w-4" />}
          />
        </div>
      )}

      {stagedAttachment && (
        <div className="mb-2 flex items-center justify-between gap-2 rounded-[6px] border border-line bg-canvas px-3 py-2">
          <div className="flex min-w-0 items-center gap-2">
            {stagedAttachment.kind === 'image' ? (
              <ImageIcon className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
            ) : (
              <FileText className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
            )}
            <span className="truncate text-[13px] font-medium text-ink">
              {stagedAttachment.name}
            </span>
            <span className="font-mono text-[12px] text-muted">
              {formatByteSize(stagedAttachment.bytes.byteLength)}
            </span>
          </div>
          <IconButton
            label="Remove attachment"
            onClick={onClearAttachment}
            icon={<X className="h-4 w-4" />}
          />
        </div>
      )}
    </>
  );
}
