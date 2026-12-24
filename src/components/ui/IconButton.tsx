import { motion } from 'motion/react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { BUTTON_TAP, SPRING_SNAPPY } from '@/lib/motion';

type IconButtonVariant = 'default' | 'ghost' | 'primary' | 'danger';

export interface IconButtonProps extends Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'onDrag' | 'onDragStart' | 'onDragEnd' | 'onAnimationStart'
> {
  label: string;
  icon: ReactNode;
  variant?: IconButtonVariant;
}

const variantClasses: Record<IconButtonVariant, string> = {
  default: 'bg-surface text-ink border border-line hover:bg-surface-subtle',
  ghost:
    'bg-transparent text-muted hover:text-ink hover:bg-surface-subtle border border-transparent',
  primary: 'bg-accent text-accent-ink border border-transparent hover:opacity-92',
  danger: 'bg-danger-surface text-danger border border-line hover:opacity-90',
};

export function IconButton({
  label,
  icon,
  variant = 'ghost',
  disabled,
  className,
  type = 'button',
  ...props
}: IconButtonProps) {
  return (
    <motion.button
      type={type}
      disabled={disabled}
      aria-label={label}
      title={label}
      whileTap={disabled ? undefined : BUTTON_TAP}
      transition={SPRING_SNAPPY}
      className={cn(
        'inline-flex h-11 w-11 min-h-11 min-w-11 shrink-0 items-center justify-center rounded-[6px] transition-opacity duration-150 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50',
        variantClasses[variant],
        className,
      )}
      {...props}
    >
      <span className="inline-flex items-center justify-center" aria-hidden="true">
        {icon}
      </span>
    </motion.button>
  );
}
