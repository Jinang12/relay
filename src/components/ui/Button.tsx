import { Loader2 } from 'lucide-react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/cn';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
type ButtonSize = 'md' | 'sm';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  icon?: ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary: 'bg-accent text-accent-ink border border-transparent hover:opacity-92',
  secondary: 'bg-surface text-ink border border-line hover:bg-surface-subtle',
  ghost: 'bg-transparent text-ink border border-transparent hover:bg-surface-subtle',
  danger: 'bg-danger-surface text-danger border border-line hover:opacity-90',
};

const sizeClasses: Record<ButtonSize, string> = {
  md: 'min-h-11 px-4 text-[15px] leading-[22px]',
  sm: 'min-h-11 px-3 text-[13px] leading-[18px]',
};

export function Button({
  variant = 'secondary',
  size = 'md',
  loading = false,
  disabled,
  icon,
  children,
  className,
  type = 'button',
  ...props
}: ButtonProps) {
  const isDisabled = (disabled ?? false) || loading;

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={cn(
        'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[6px] font-medium transition-opacity duration-150 select-none cursor-pointer disabled:cursor-not-allowed disabled:opacity-50',
        variantClasses[variant],
        sizeClasses[size],
        className,
      )}
      {...props}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />
      ) : (
        icon && <span className="shrink-0 inline-flex">{icon}</span>
      )}
      <span>{children}</span>
    </button>
  );
}
