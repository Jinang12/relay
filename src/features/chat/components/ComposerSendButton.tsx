import { ArrowUp, Mic } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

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
    <button
      type="button"
      aria-label={isEditing ? 'Save edit' : canSend ? 'Send message' : 'Record voice note'}
      disabled={disabled}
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
            initial={{ opacity: 0, scale: 0.6, rotate: -25 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            exit={{ opacity: 0, scale: 0.6, rotate: 25 }}
            transition={{ type: 'spring', stiffness: 480, damping: 26 }}
          >
            <ArrowUp className="h-5 w-5" aria-hidden="true" />
          </motion.span>
        ) : (
          <motion.span
            key="mic"
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.6 }}
            transition={{ type: 'spring', stiffness: 480, damping: 26 }}
          >
            <Mic className="h-5 w-5" aria-hidden="true" />
          </motion.span>
        )}
      </AnimatePresence>
    </button>
  );
}
