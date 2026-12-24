import { RefreshCw, X } from 'lucide-react';
import { motion } from 'motion/react';
import { formatMessageTime } from '@/features/chat/lib/chatFormatters';
import type { PendingMessage } from '@/features/chat/types/chatTypes';
import { SPRING_POP } from '@/lib/motion';

const RING_RADIUS = 9;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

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
  const progress = Math.min(100, Math.max(0, pending.uploadProgress ?? 0));
  const strokeDashoffset = RING_CIRCUMFERENCE * (1 - progress / 100);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.92, y: 12 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={SPRING_POP}
      className="mt-2 flex flex-col items-end"
    >
      <div
        style={{ backgroundColor: themeColors.background, color: themeColors.ink }}
        className={`max-w-[78%] rounded-[18px] rounded-br-[6px] px-4 py-2.5 text-[15px] leading-[22px] ${
          pending.status === 'sending' ? 'opacity-85' : 'opacity-95'
        }`}
      >
        {pending.stagedAttachment && (
          <div className="mb-1 flex items-center gap-2 text-[13px] font-medium opacity-95">
            {showProgress && (
              <svg width="24" height="24" viewBox="0 0 24 24" className="-rotate-90 shrink-0">
                <circle
                  cx="12"
                  cy="12"
                  r={RING_RADIUS}
                  fill="none"
                  stroke="currentColor"
                  strokeOpacity="0.25"
                  strokeWidth="2.5"
                />
                <circle
                  cx="12"
                  cy="12"
                  r={RING_RADIUS}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeDasharray={RING_CIRCUMFERENCE}
                  strokeDashoffset={strokeDashoffset}
                  className="transition-[stroke-dashoffset] duration-150"
                />
              </svg>
            )}
            <span className="truncate">
              {pending.stagedAttachment.kind === 'voice'
                ? 'Voice note'
                : pending.stagedAttachment.name}
            </span>
          </div>
        )}
        {pending.text && <p className="whitespace-pre-wrap">{pending.text}</p>}

        {showProgress && (
          <div className="mt-2 flex items-center justify-end gap-2 text-[11px] font-mono tabular-nums opacity-85">
            <span>{progress}%</span>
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
    </motion.div>
  );
}
