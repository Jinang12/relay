import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

type BadgeVariant = 'neutral' | 'accent' | 'success' | 'warning' | 'danger';

export interface BadgeProps {
  variant?: BadgeVariant;
  mono?: boolean;
  children: ReactNode;
  className?: string;
}

const variantClasses: Record<BadgeVariant, string> = {
  neutral: 'bg-surface-subtle text-ink border border-line',
  accent: 'bg-accent text-accent-ink border border-transparent',
  success: 'bg-success-surface text-success border border-line',
  warning: 'bg-warning-surface text-warning border border-line',
  danger: 'bg-danger-surface text-danger border border-line',
};

export function Badge({ variant = 'neutral', mono = false, children, className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-[6px] px-2 py-0.5 text-[12px] leading-[16px] font-medium whitespace-nowrap',
        mono && 'font-mono tabular-nums',
        variantClasses[variant],
        className,
      )}
    >
      {children}
    </span>
  );
}
