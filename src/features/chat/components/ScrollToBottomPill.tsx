import { ArrowDown } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { BUTTON_TAP, SPRING_POP } from '@/lib/motion';

export function ScrollToBottomPill({
  visible,
  unreadCount,
  onClick,
}: {
  visible: boolean;
  unreadCount: number;
  onClick: () => void;
}) {
  return (
    <AnimatePresence>
      {visible && (
        <motion.button
          type="button"
          aria-label="Scroll to latest messages"
          initial={{ opacity: 0, scale: 0.75, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.75, y: 12 }}
          whileTap={BUTTON_TAP}
          transition={SPRING_POP}
          onClick={onClick}
          className="fixed bottom-24 right-5 z-20 inline-flex h-11 min-w-11 items-center justify-center gap-1.5 rounded-full border border-line bg-surface px-3 text-ink shadow-overlay hover:bg-surface-subtle sm:absolute sm:bottom-4 sm:right-6"
        >
          {unreadCount > 0 && (
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1.5 font-mono text-[11px] font-semibold text-accent-ink tabular-nums">
              {unreadCount}
            </span>
          )}
          <ArrowDown className="h-4 w-4" aria-hidden="true" />
        </motion.button>
      )}
    </AnimatePresence>
  );
}
