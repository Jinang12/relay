import { z } from 'zod';

const chatPasswordRule = z
  .string()
  .min(12, { error: 'Chat password must be at least 12 characters.' })
  .max(256, { error: 'Chat password must be 256 characters or fewer.' });

export const passphraseSetupSchema = z
  .object({
    passphrase: chatPasswordRule,
    confirmPassphrase: z.string(),
    acknowledgedLoss: z.literal(true, {
      error: 'Confirm that a lost chat password cannot be recovered.',
    }),
  })
  .refine((data) => data.passphrase === data.confirmPassphrase, {
    path: ['confirmPassphrase'],
    error: 'Chat passwords do not match.',
  });

export const unlockPassphraseSchema = z.object({
  passphrase: z.string().min(1, { error: 'Enter your chat password.' }),
});

export const resetKeysSchema = z
  .object({
    passphrase: chatPasswordRule,
    confirmPassphrase: z.string(),
    confirmationText: z.literal('RESET', {
      error: 'Type RESET to confirm.',
    }),
    acknowledgedLoss: z.literal(true, {
      error: 'Confirm that earlier messages can no longer be read.',
    }),
  })
  .refine((data) => data.passphrase === data.confirmPassphrase, {
    path: ['confirmPassphrase'],
    error: 'Chat passwords do not match.',
  });

export function mapCryptoError(error: unknown): string {
  if (error instanceof DOMException && error.name === 'OperationError') {
    return 'Incorrect chat password. Try again.';
  }
  const raw = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
  if (raw.includes('operationerror') || raw.includes('decrypt')) {
    return 'Incorrect chat password. Try again.';
  }
  if (raw.includes('network') || raw.includes('fetch')) {
    return 'Network error communicating with Relay. Check your connection.';
  }
  return error instanceof Error && error.message ? error.message : 'Unable to unlock right now.';
}
