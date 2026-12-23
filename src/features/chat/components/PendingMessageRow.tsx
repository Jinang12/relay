import { RefreshCw } from 'lucide-react';
import { formatMessageTime } from '@/features/chat/lib/chatFormatters';
import type { PendingMessage } from '@/features/chat/types/chatTypes';

export function PendingMessageRow({
  pending,
  themeColors,
  onRetry,
}: {
  pending: PendingMessage;
  themeColors: { background: string; ink: string };
  onRetry: (pending: PendingMessage) => void;
}) {
  return (
    <div className="mt-2 flex flex-col items-end">
      <div
        style={{ backgroundColor: themeColors.background, color: themeColors.ink }}
        className={`max-w-[78%] rounded-[16px] rounded-br-[6px] px-3.5 py-2.5 text-[15px] leading-[22px] ${
          pending.status === 'sending' ? 'opacity-75' : 'opacity-95'
        }`}
      >
        <p className="whitespace-pre-wrap">{pending.text}</p>
        <div className="mt-1 flex justify-end font-mono text-[11px] leading-[14px] opacity-80">
          {pending.status === 'sending' ? 'Sending...' : formatMessageTime(pending.createdAt)}
        </div>
      </div>
      {pending.status === 'failed' && (
        <button
          type="button"
          onClick={() => {
            onRetry(pending);
          }}
          className="mt-1 inline-flex min-h-8 items-center gap-1.5 rounded-[6px] bg-danger-surface px-2.5 py-1 text-[12px] leading-[16px] font-medium text-danger hover:opacity-90"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Not sent · Retry</span>
        </button>
      )}
    </div>
  );
}
