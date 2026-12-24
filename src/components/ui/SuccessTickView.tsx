import { CheckCircle2 } from 'lucide-react';
import { motion } from 'motion/react';
import { SPRING_POP, STEP_SLIDE_MOTION, TRANSITION_FAST_FADE } from '@/lib/motion';

export function SuccessTickView({ label }: { label: string }) {
  return (
    <motion.div
      initial={STEP_SLIDE_MOTION.initial}
      animate={STEP_SLIDE_MOTION.animate}
      transition={TRANSITION_FAST_FADE}
      className="flex flex-col items-center gap-2.5 py-6 text-center"
    >
      <motion.div
        initial={{ scale: 0.5, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={SPRING_POP}
        className="flex h-12 w-12 items-center justify-center rounded-full bg-success-surface text-success"
      >
        <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
      </motion.div>
      <span className="text-[15px] font-semibold text-ink">{label}</span>
    </motion.div>
  );
}
