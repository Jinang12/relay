import { motion } from 'motion/react';
import { BUTTON_TAP, COMPOSER_MENU_MOTION, SPRING_POP } from '@/lib/motion';

const EMOJI_PALETTE = [
  '😀',
  '😂',
  '😍',
  '🥰',
  '🥳',
  '🤔',
  '😅',
  '🙌',
  '👍',
  '❤️',
  '🔥',
  '✨',
  '🙏',
  '👏',
  '🎉',
  '👀',
];

export function EmojiPickerPopover({ onSelect }: { onSelect: (emoji: string) => void }) {
  return (
    <motion.div
      initial={COMPOSER_MENU_MOTION.initial}
      animate={COMPOSER_MENU_MOTION.animate}
      exit={COMPOSER_MENU_MOTION.exit}
      transition={SPRING_POP}
      role="dialog"
      aria-label="Emoji picker"
      className="mb-2 grid grid-cols-8 gap-1 rounded-[12px] border border-line bg-surface p-2 shadow-overlay sm:w-fit"
    >
      {EMOJI_PALETTE.map((emoji) => (
        <motion.button
          key={emoji}
          type="button"
          whileTap={BUTTON_TAP}
          aria-label={`Insert ${emoji}`}
          onClick={() => {
            onSelect(emoji);
          }}
          className="inline-flex h-11 w-11 items-center justify-center rounded-[6px] text-[18px] hover:bg-surface-subtle"
        >
          {emoji}
        </motion.button>
      ))}
    </motion.div>
  );
}
