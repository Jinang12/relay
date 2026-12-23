import { z } from 'zod';

export type AuthMode = 'signin' | 'signup' | 'reset';

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email({ error: 'Enter a valid email address.' }));

const strongPasswordSchema = z
  .string()
  .min(10, { error: 'Use at least 10 characters.' })
  .regex(/[A-Za-z]/, { error: 'Include at least one letter.' })
  .regex(/[0-9]/, { error: 'Include at least one number.' });

export const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(8, { error: 'Password must be at least 8 characters.' }),
});

export const signUpSchema = z
  .object({
    email: emailSchema,
    password: strongPasswordSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    error: 'Passwords do not match.',
  });

export const resetRequestSchema = z.object({
  email: emailSchema,
});

export const updatePasswordSchema = z
  .object({
    password: strongPasswordSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    error: 'Passwords do not match.',
  });

export function mapAuthError(error: unknown): string {
  const raw = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
  if (raw.includes('invalid login credentials')) {
    return 'Incorrect email or password.';
  }
  if (raw.includes('email not confirmed')) {
    return 'Confirm your email address before signing in.';
  }
  if (raw.includes('user already registered')) {
    return 'An account with this email already exists.';
  }
  if (raw.includes('rate limit') || raw.includes('too many requests')) {
    return 'Too many attempts. Wait a moment and try again.';
  }
  if (raw.includes('network') || raw.includes('fetch')) {
    return 'Unable to reach Relay authentication. Check your connection.';
  }
  if (raw.includes('same password')) {
    return 'Choose a password different from your current one.';
  }
  return error instanceof Error && error.message
    ? error.message
    : 'Authentication request failed. Try again.';
}
