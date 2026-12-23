import { Inbox, Lock, RefreshCw, RotateCcw, WifiOff } from 'lucide-react';
import { useState } from 'react';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { DecryptText } from '@/components/ui/DecryptText';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';

export function StatesAndMotionSection() {
  const [replayKey, setReplayKey] = useState(0);

  return (
    <section className="flex flex-col gap-6 rounded-[6px] border border-line bg-surface p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
        <div>
          <h2 className="text-[17px] leading-[24px] font-semibold text-ink">
            Grouped Rail, Signature Decryption & Required States
          </h2>
          <p className="text-[13px] leading-[18px] text-muted">
            Live arrival decrypts in 300ms; history renders directly; off under reduced motion.
          </p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          icon={<RotateCcw className="h-4 w-4" />}
          onClick={() => {
            setReplayKey((prev) => prev + 1);
          }}
        >
          Replay decrypt
        </Button>
      </div>

      <div className="flex flex-col gap-4 rounded-[6px] border border-line bg-canvas p-4">
        <div className="flex items-start gap-3">
          <Avatar name="Elena Vance" size="md" presence="online" />
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <div className="flex items-baseline gap-2">
              <span className="text-[13px] leading-[18px] font-semibold text-ink">Elena Vance</span>
              <span className="font-mono text-[12px] leading-[16px] text-muted tabular-nums">
                18:24
              </span>
              <Badge variant="neutral">History</Badge>
            </div>
            <div className="w-fit max-w-[520px] rounded-[14px] border border-line bg-surface px-3.5 py-2 text-[15px] leading-[22px] text-ink">
              <DecryptText text="Key rotation completed on my desktop client." isLive={false} />
            </div>
            <div className="w-fit max-w-[520px] rounded-[14px] border border-line bg-surface px-3.5 py-2 text-[15px] leading-[22px] text-ink">
              <DecryptText
                key={replayKey}
                text="Live payload verified: X25519 + AES-GCM frame ready."
                isLive
                replayKey={replayKey}
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end pl-12">
          <div className="flex max-w-[520px] flex-col items-end gap-1">
            <div className="rounded-[14px] bg-accent px-3.5 py-2 text-[15px] leading-[22px] text-accent-ink">
              Confirmed. Matching safety number on my side.
            </div>
            <span className="inline-flex items-center gap-1 font-mono text-[12px] leading-[16px] text-muted tabular-nums">
              <Lock className="h-3 w-3" aria-hidden="true" />
              18:25
            </span>
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="flex flex-col gap-3 rounded-[6px] border border-line bg-canvas p-4">
          <span className="text-[13px] leading-[18px] font-semibold text-ink">
            Loading Skeleton
          </span>
          <div className="flex items-center gap-3">
            <Skeleton className="h-9 w-9 rounded-full" />
            <div className="flex flex-1 flex-col gap-2">
              <Skeleton className="h-3.5 w-32" />
              <Skeleton className="h-3.5 w-48" />
            </div>
          </div>
          <Skeleton className="h-12 w-full" />
        </div>

        <EmptyState
          icon={<Inbox className="h-5 w-5" />}
          title="No active threads"
          description="Start an end-to-end encrypted conversation using a verified Relay handle."
          action={<Button variant="primary">New conversation</Button>}
        />
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-[6px] border border-line bg-warning-surface px-4 py-3 text-warning"
        >
          <div className="flex items-center gap-2.5">
            <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="text-[13px] leading-[18px] font-medium">
              Offline state: showing cached messages.
            </span>
          </div>
          <Badge variant="warning" mono>
            0 queued
          </Badge>
        </div>

        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-[6px] border border-line bg-danger-surface px-4 py-3 text-danger"
        >
          <span className="text-[13px] leading-[18px] font-medium">
            Error state: unable to reach realtime channel.
          </span>
          <Button variant="secondary" size="sm" icon={<RefreshCw className="h-3.5 w-3.5" />}>
            Retry
          </Button>
        </div>
      </div>
    </section>
  );
}
