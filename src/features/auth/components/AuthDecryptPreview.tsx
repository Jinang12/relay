import { RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import { DecryptText } from '@/components/ui/DecryptText';
import { IconButton } from '@/components/ui/IconButton';

export function AuthDecryptPreview() {
  const [replayKey, setReplayKey] = useState(0);

  return (
    <div className="rounded-[6px] border border-line bg-surface p-3.5">
      <div className="flex items-center justify-between gap-2">
        <Badge variant="neutral" mono>
          AES-GCM · 256
        </Badge>
        <IconButton
          label="Replay decryption preview"
          icon={<RotateCcw className="h-4 w-4" />}
          onClick={() => {
            setReplayKey((prev) => prev + 1);
          }}
        />
      </div>
      <p className="mt-2 rounded-[14px] border border-line bg-canvas px-3.5 py-2 text-[13px] leading-[18px] text-ink">
        <DecryptText
          key={replayKey}
          text="Messages encrypt in your browser before touching the wire."
          isLive
          replayKey={replayKey}
        />
      </p>
    </div>
  );
}
