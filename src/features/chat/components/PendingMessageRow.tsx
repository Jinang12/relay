import { RefreshCw, X } from 'lucide-react';
import { formatMessageTime } from '@/features/chat/lib/chatFormatters';
import type { PendingMessage } from '@/features/chat/types/chatTypes';

export function PendingMessageRow({
  pending,
  themeColors,
  onRetry,
  onCancel,
}: {
  pending: PendingMessage;
  themeColors: { background: string; ink: string };
  onRetry: (pending: PendingMessage) => void;
  onCancel: (pending: PendingMessage) => void;
}) {
  const showProgress =
    pending.status === 'sending' &&
    pending.stagedAttachment &&
    typeof pending.uploadProgress === 'number';

  return (
    <div className="mt-2 flex flex-col items-end">
      <div
        style={{ backgroundColor: themeColors.background, color: themeColors.ink }}
        className={`max-w-[78%] rounded-[16px] rounded-br-[6px] px-3.5 py-2.5 text-[15px] leading-[22px] ${
          pending.status === 'sending' ? 'opacity-80' : 'opacity-95'
        }`}
      >
        {pending.stagedAttachment && (
          <div className="mb-1 text-[13px] font-medium opacity-90">
            {pending.stagedAttachment.kind === 'voice'
              ? 'Voice note'
              : pending.stagedAttachment.name}
          </div>
        )}
        {pending.text && <p className="whitespace-pre-wrap">{pending.text}</p>}

        {showProgress && (
          <div className="mt-2 flex items-center gap-2">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-black/20">
              <div
                style={{ width: `${String(pending.uploadProgress ?? 0)}%` }}
                className="h-full bg-current transition-[width] duration-150"
              />
            </div>
            <button
              type="button"
              aria-label="Cancel upload"
              onClick={() => {
                onCancel(pending);
              }}
              className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-black/20 hover:bg-black/35"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        <div className="mt-1 flex justify-end font-mono text-[11px] leading-[14px] opacity-80">
          {pending.status === 'sending' ? 'Sending...' : formatMessageTime(pending.createdAt)}
        </div>
      </div>

      {pending.status === 'failed' && (
        <div className="mt-1 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              onRetry(pending);
            }}
            className="inline-flex min-h-8 items-center gap-1.5 rounded-[6px] bg-danger-surface px-2.5 py-1 text-[12px] leading-[16px] font-medium text-danger hover:opacity-90"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Not sent · Retry</span>
          </button>
          <button
            type="button"
            aria-label="Discard failed message"
            onClick={() => {
              onCancel(pending);
            }}
            className="inline-flex min-h-8 items-center rounded-[6px] px-2 text-[12px] text-muted hover:text-ink"
          >
            Dismiss
          </button>
        </div>
      )}
    </div>
  );
}
