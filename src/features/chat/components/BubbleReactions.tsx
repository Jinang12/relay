import { Reply, SmilePlus } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import type { MessageReactionRow } from '@/features/chat/types/chatTypes';
import { BUTTON_TAP, COMPOSER_MENU_MOTION, REACTION_CHIP_MOTION, SPRING_POP } from '@/lib/motion';

const QUICK_REACTIONS = ['❤️', '👍', '😂', '😮', '😢', '🙏'];

function groupReactions(reactions: MessageReactionRow[], myUserId: string) {
  const counts = new Map<string, { emoji: string; count: number; reactedByMe: boolean }>();
  for (const r of reactions) {
    const existing = counts.get(r.emoji) ?? { emoji: r.emoji, count: 0, reactedByMe: false };
    existing.count += 1;
    if (r.user_id === myUserId) existing.reactedByMe = true;
    counts.set(r.emoji, existing);
  }
  return Array.from(counts.values());
}

export function BubbleReactions({
  messageId,
  reactions,
  myUserId,
  onReply,
  onToggleReaction,
}: {
  messageId: number;
  reactions: MessageReactionRow[];
  myUserId: string;
  onReply: () => void;
  onToggleReaction: (messageId: number, emoji: string, remove: boolean) => void;
}) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const grouped = groupReactions(reactions, myUserId);

  return (
    <>
      <AnimatePresence>
        {grouped.length > 0 && (
          <div className="mt-1 flex flex-wrap gap-1">
            {grouped.map((r) => (
              <motion.button
                key={`${r.emoji}-${String(r.count)}`}
                type="button"
                initial={REACTION_CHIP_MOTION.initial}
                animate={REACTION_CHIP_MOTION.animate}
                exit={REACTION_CHIP_MOTION.exit}
                whileTap={BUTTON_TAP}
                transition={SPRING_POP}
                onClick={() => {
                  onToggleReaction(messageId, r.emoji, r.reactedByMe);
                }}
                aria-label={`Reaction ${r.emoji} count ${String(r.count)}`}
                className={`inline-flex min-h-7 items-center gap-1 rounded-full border px-2.5 py-0.5 text-[12px] leading-[16px] ${
                  r.reactedByMe
                    ? 'border-accent bg-surface font-medium text-ink'
                    : 'border-line bg-surface text-muted hover:text-ink'
                }`}
              >
                <span>{r.emoji}</span>
                <span className="font-mono text-[11px] tabular-nums">{r.count}</span>
              </motion.button>
            ))}
          </div>
        )}
      </AnimatePresence>

      <div
        className={`mt-0.5 flex items-center gap-0.5 transition-opacity opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 ${
          pickerOpen ? 'opacity-100' : ''
        }`}
      >
        <button
          type="button"
          aria-label="Reply to message"
          onClick={onReply}
          className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] text-muted hover:bg-surface-subtle hover:text-ink"
        >
          <Reply className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label="React to message"
          onClick={() => {
            setPickerOpen((o) => !o);
          }}
          className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] text-muted hover:bg-surface-subtle hover:text-ink"
        >
          <SmilePlus className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      <AnimatePresence>
        {pickerOpen && (
          <motion.div
            initial={COMPOSER_MENU_MOTION.initial}
            animate={COMPOSER_MENU_MOTION.animate}
            exit={COMPOSER_MENU_MOTION.exit}
            transition={SPRING_POP}
            className="mt-1 flex items-center gap-1 rounded-full border border-line bg-surface p-1 shadow-overlay"
          >
            {QUICK_REACTIONS.map((emoji) => {
              const reacted = reactions.some((r) => r.user_id === myUserId && r.emoji === emoji);
              return (
                <motion.button
                  key={emoji}
                  type="button"
                  whileTap={BUTTON_TAP}
                  whileHover={{ scale: 1.15 }}
                  transition={SPRING_POP}
                  aria-label={`React ${emoji}`}
                  onClick={() => {
                    onToggleReaction(messageId, emoji, reacted);
                    setPickerOpen(false);
                  }}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[16px] hover:bg-surface-subtle"
                >
                  {emoji}
                </motion.button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
