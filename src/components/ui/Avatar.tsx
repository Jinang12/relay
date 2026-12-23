import { useState } from 'react';
import { cn } from '@/lib/cn';

type AvatarSize = 'sm' | 'md' | 'lg';
type AvatarPresence = 'online' | 'offline';

export interface AvatarProps {
  name: string;
  src?: string;
  size?: AvatarSize;
  presence?: AvatarPresence;
  className?: string;
}

const sizeClasses: Record<AvatarSize, string> = {
  sm: 'h-7 w-7 text-[12px] leading-[16px]',
  md: 'h-9 w-9 text-[13px] leading-[18px]',
  lg: 'h-11 w-11 text-[15px] leading-[22px]',
};

const dotClasses: Record<AvatarSize, string> = {
  sm: 'h-2 w-2',
  md: 'h-2.5 w-2.5',
  lg: 'h-3 w-3',
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return '?';
  }
  const first = parts[0]?.[0] ?? '';
  const second = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? '') : '';
  return (first + second).toUpperCase();
}

export function Avatar({ name, src, size = 'md', presence, className }: AvatarProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = Boolean(src && failedSrc !== src);

  return (
    <span className={cn('relative inline-flex shrink-0 select-none', className)}>
      <span
        className={cn(
          'inline-flex items-center justify-center overflow-hidden rounded-full border border-line bg-surface-subtle font-medium text-ink',
          sizeClasses[size],
        )}
      >
        {showImage ? (
          <img
            src={src}
            alt={name}
            onError={() => {
              setFailedSrc(src ?? null);
            }}
            className="h-full w-full object-cover"
          />
        ) : (
          <span aria-hidden="true">{getInitials(name)}</span>
        )}
      </span>
      {presence && (
        <span
          aria-label={presence === 'online' ? 'Online' : 'Offline'}
          className={cn(
            'absolute -bottom-0.5 -right-0.5 rounded-full border-2 border-surface',
            dotClasses[size],
            presence === 'online' ? 'bg-success' : 'bg-muted',
          )}
        />
      )}
    </span>
  );
}
