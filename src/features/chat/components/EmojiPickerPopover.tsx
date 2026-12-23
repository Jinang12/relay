import { motion } from 'motion/react';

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
      initial={{ opacity: 0, y: 8, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 8, scale: 0.96 }}
      transition={{ type: 'spring', stiffness: 460, damping: 30 }}
      role="dialog"
      aria-label="Emoji picker"
      className="mb-2 grid grid-cols-8 gap-1 rounded-[6px] border border-line bg-surface p-2 shadow-[var(--shadow-overlay)] sm:w-fit"
    >
      {EMOJI_PALETTE.map((emoji) => (
        <button
          key={emoji}
          type="button"
          aria-label={`Insert ${emoji}`}
          onClick={() => {
            onSelect(emoji);
          }}
          className="inline-flex h-11 w-11 items-center justify-center rounded-[6px] text-[18px] hover:bg-surface-subtle"
        >
          {emoji}
        </button>
      ))}
    </motion.div>
  );
}
