import { useEffect, useState } from 'react';
import { checkUsernameAvailable } from '@/features/profile/api/profileApi';
import { usernameSchema } from '@/features/profile/types/profileTypes';

export type UsernameAvailabilityStatus =
  'idle' | 'invalid' | 'unchanged' | 'checking' | 'available' | 'taken' | 'error';

export function useUsernameAvailability(
  rawUsername: string,
  currentUsername?: string,
  userId?: string,
): { status: UsernameAvailabilityStatus; normalized: string } {
  const normalized = rawUsername.trim();
  const isSameAsCurrent =
    Boolean(currentUsername) && normalized.toLowerCase() === (currentUsername ?? '').toLowerCase();
  const isValidSyntax = usernameSchema.safeParse(normalized).success;

  const [asyncResult, setAsyncResult] = useState<{
    target: string;
    status: 'available' | 'taken' | 'error';
  } | null>(null);

  useEffect(() => {
    if (!normalized || !isValidSyntax || isSameAsCurrent) {
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(() => {
      void checkUsernameAvailable(normalized, userId)
        .then((available) => {
          if (!cancelled) {
            setAsyncResult({
              target: normalized.toLowerCase(),
              status: available ? 'available' : 'taken',
            });
          }
        })
        .catch(() => {
          if (!cancelled) {
            setAsyncResult({ target: normalized.toLowerCase(), status: 'error' });
          }
        });
    }, 250);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [isSameAsCurrent, isValidSyntax, normalized, userId]);

  if (!normalized) {
    return { status: 'idle', normalized };
  }
  if (!isValidSyntax) {
    return { status: 'invalid', normalized };
  }
  if (isSameAsCurrent) {
    return { status: 'unchanged', normalized };
  }
  if (asyncResult?.target === normalized.toLowerCase()) {
    return { status: asyncResult.status, normalized };
  }
  return { status: 'checking', normalized };
}
