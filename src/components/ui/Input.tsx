import { useId } from 'react';
import type { InputHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
  leadingIcon?: ReactNode;
  trailingSlot?: ReactNode;
}

export function Input({
  label,
  hint,
  error,
  leadingIcon,
  trailingSlot,
  id,
  className,
  ...props
}: InputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const hintId = `${inputId}-hint`;
  const errorId = `${inputId}-error`;
  const describedBy =
    [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(' ') || undefined;

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={inputId} className="text-[13px] leading-[18px] font-medium text-ink">
          {label}
        </label>
      )}
      <div
        className={cn(
          'flex min-h-11 items-center gap-2 rounded-[6px] border bg-surface px-3 transition-[border-color] duration-150 focus-within:border-accent',
          error ? 'border-danger' : 'border-line',
        )}
      >
        {leadingIcon && (
          <span className="text-muted shrink-0 inline-flex" aria-hidden="true">
            {leadingIcon}
          </span>
        )}
        <input
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(
            'min-w-0 flex-1 bg-transparent py-2 text-[15px] leading-[22px] text-ink placeholder:text-muted focus:outline-none disabled:cursor-not-allowed disabled:opacity-50',
            className,
          )}
          {...props}
        />
        {trailingSlot && <span className="shrink-0 inline-flex items-center">{trailingSlot}</span>}
      </div>
      {error && (
        <p id={errorId} role="alert" className="text-[13px] leading-[18px] text-danger">
          {error}
        </p>
      )}
      {!error && hint && (
        <p id={hintId} className="text-[13px] leading-[18px] text-muted">
          {hint}
        </p>
      )}
    </div>
  );
}
