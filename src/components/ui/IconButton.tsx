import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/cn';

type IconButtonVariant = 'default' | 'ghost' | 'primary' | 'danger';

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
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
  className,
  type = 'button',
  ...props
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={cn(
        'inline-flex h-11 w-11 min-h-11 min-w-11 shrink-0 items-center justify-center rounded-[6px] transition-colors duration-150 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50',
        variantClasses[variant],
        className,
      )}
      {...props}
    >
      <span className="inline-flex items-center justify-center" aria-hidden="true">
        {icon}
      </span>
    </button>
  );
}
