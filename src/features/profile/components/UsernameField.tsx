import { AtSign } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import type { UsernameAvailabilityStatus } from '@/features/profile/hooks/useUsernameAvailability';

export interface UsernameFieldProps {
  value: string;
  onChange: (value: string) => void;
  status: UsernameAvailabilityStatus;
  error?: string;
}

export function UsernameField({ value, onChange, status, error }: UsernameFieldProps) {
  const trailingSlot =
    status === 'checking' ? (
      <Badge variant="neutral">Checking</Badge>
    ) : status === 'available' ? (
      <Badge variant="success">Available</Badge>
    ) : status === 'taken' ? (
      <Badge variant="danger">Taken</Badge>
    ) : status === 'unchanged' ? (
      <Badge variant="neutral">Current</Badge>
    ) : null;

  const computedError =
    error ??
    (status === 'taken'
      ? 'That username is already taken.'
      : status === 'error'
        ? 'Could not verify username availability right now.'
        : undefined);

  return (
    <Input
      label="Username"
      placeholder="e.g. elena.vance"
      autoComplete="username"
      value={value}
      onChange={(e) => {
        onChange(e.target.value);
      }}
      leadingIcon={<AtSign className="h-4 w-4" />}
      trailingSlot={trailingSlot}
      hint="3–32 characters: letters, numbers, dots, underscores, or hyphens."
      error={computedError}
    />
  );
}
