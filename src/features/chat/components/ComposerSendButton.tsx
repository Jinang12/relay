import { ArrowUp, Mic } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { BUTTON_TAP, SPRING_POP } from '@/lib/motion';

export function ComposerSendButton({
  isEditing,
  canSend,
  disabled,
  themeColors,
  onClick,
}: {
  isEditing: boolean;
  canSend: boolean;
  disabled: boolean;
  themeColors: { background: string; ink: string };
  onClick: () => void;
}) {
  return (
    <motion.button
      type="button"
      aria-label={isEditing ? 'Save edit' : canSend ? 'Send message' : 'Record voice note'}
      disabled={disabled}
      whileTap={disabled ? undefined : BUTTON_TAP}
      transition={SPRING_POP}
      style={
        canSend ? { backgroundColor: themeColors.background, color: themeColors.ink } : undefined
      }
      onClick={onClick}
      className={`relative inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full disabled:opacity-50 ${
        canSend ? '' : 'border border-line bg-surface-subtle text-ink hover:bg-canvas'
      }`}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        {canSend ? (
          <motion.span
            key="arrow"
            initial={{ opacity: 0, scale: 0.55, rotate: -25 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            exit={{ opacity: 0, scale: 0.55, rotate: 25 }}
            transition={SPRING_POP}
          >
            <ArrowUp className="h-5 w-5" aria-hidden="true" />
          </motion.span>
        ) : (
          <motion.span
            key="mic"
            initial={{ opacity: 0, scale: 0.55 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.55 }}
            transition={SPRING_POP}
          >
            <Mic className="h-5 w-5" aria-hidden="true" />
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
}
