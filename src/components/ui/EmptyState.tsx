import { motion } from 'motion/react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { FLOATING_ICON_ANIMATE, FLOATING_ICON_TRANSITION, SPRING_SOFT } from '@/lib/motion';

export interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({ icon, title, description, action, className }: EmptyStateProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={SPRING_SOFT}
      className={cn(
        'flex flex-col items-center justify-center gap-3 rounded-[12px] border border-line bg-surface px-6 py-10 text-center',
        className,
      )}
    >
      <motion.div
        animate={FLOATING_ICON_ANIMATE}
        transition={FLOATING_ICON_TRANSITION}
        className="flex h-12 w-12 items-center justify-center rounded-full border border-line bg-canvas text-accent"
        aria-hidden="true"
      >
        {icon}
      </motion.div>
      <div className="flex max-w-sm flex-col gap-1">
        <h3 className="text-[17px] leading-[24px] font-semibold text-ink">{title}</h3>
        <p className="text-[13px] leading-[18px] text-muted">{description}</p>
      </div>
      {action && <div className="pt-1">{action}</div>}
    </motion.div>
  );
}
