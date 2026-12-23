import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({ icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-3 rounded-[6px] border border-line bg-surface px-6 py-10 text-center',
        className,
      )}
    >
      <div
        className="flex h-11 w-11 items-center justify-center rounded-[6px] border border-line bg-canvas text-muted"
        aria-hidden="true"
      >
        {icon}
      </div>
      <div className="flex max-w-sm flex-col gap-1">
        <h3 className="text-[17px] leading-[24px] font-semibold text-ink">{title}</h3>
        <p className="text-[13px] leading-[18px] text-muted">{description}</p>
      </div>
      {action && <div className="pt-1">{action}</div>}
    </div>
  );
}
