import { Send, Trash2 } from 'lucide-react';
import { motion } from 'motion/react';
import { IconButton } from '@/components/ui/IconButton';
import { BUTTON_TAP, RECORDING_PULSE_TRANSITION, SPRING_SNAPPY } from '@/lib/motion';

function formatElapsed(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins)}:${String(secs).padStart(2, '0')}`;
}

export function VoiceRecorderBar({
  elapsedMs,
  liveBars,
  themeColors,
  onCancel,
  onSend,
}: {
  elapsedMs: number;
  liveBars: number[];
  themeColors: { background: string; ink: string };
  onCancel: () => void;
  onSend: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={SPRING_SNAPPY}
      className="flex items-center gap-2 rounded-[18px] border border-line bg-canvas px-3 py-1.5"
    >
      <IconButton
        label="Cancel recording"
        onClick={onCancel}
        icon={<Trash2 className="h-4 w-4 text-danger" />}
      />
      <motion.span
        animate={{ scale: [1, 1.35, 1], opacity: [1, 0.45, 1] }}
        transition={RECORDING_PULSE_TRANSITION}
        className="h-2.5 w-2.5 shrink-0 rounded-full bg-danger"
        aria-hidden="true"
      />
      <span className="font-mono text-[13px] font-medium text-ink tabular-nums">
        {formatElapsed(elapsedMs)}
      </span>
      <div className="flex h-7 flex-1 items-center gap-0.5 overflow-hidden px-1">
        {liveBars.map((val, idx) => (
          <span
            key={idx}
            style={{ height: `${String(Math.max(18, Math.round(val * 100)))}%` }}
            className="w-1 flex-1 rounded-full bg-accent/75 transition-[height] duration-75"
          />
        ))}
      </div>
      <motion.button
        type="button"
        aria-label="Send voice note"
        whileTap={BUTTON_TAP}
        transition={SPRING_SNAPPY}
        style={{ backgroundColor: themeColors.background, color: themeColors.ink }}
        onClick={onSend}
        className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
      >
        <Send className="h-4 w-4" aria-hidden="true" />
      </motion.button>
    </motion.div>
  );
}
