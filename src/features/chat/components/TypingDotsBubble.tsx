import { motion } from 'motion/react';
import { SPRING_SOFT, TYPING_CONTAINER_MOTION, typingDotTransition } from '@/lib/motion';

export function TypingDotsBubble({ displayName }: { displayName: string }) {
  return (
    <motion.div
      initial={TYPING_CONTAINER_MOTION.initial}
      animate={TYPING_CONTAINER_MOTION.animate}
      exit={TYPING_CONTAINER_MOTION.exit}
      transition={SPRING_SOFT}
      className="flex items-center gap-2 py-1"
      aria-label={`${displayName} is typing`}
    >
      <div className="inline-flex items-center gap-1 rounded-[18px] bg-surface-subtle px-4 py-3">
        {[0, 1, 2].map((index) => (
          <motion.span
            key={index}
            className="h-1.5 w-1.5 rounded-full bg-muted"
            animate={{ opacity: [0.35, 1, 0.35], y: [0, -3, 0] }}
            transition={typingDotTransition(index)}
          />
        ))}
      </div>
    </motion.div>
  );
}
