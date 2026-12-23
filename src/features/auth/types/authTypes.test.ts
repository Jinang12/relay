import { describe, expect, it } from 'vitest';
import {
  mapAuthError,
  resetRequestSchema,
  signInSchema,
  signUpSchema,
  updatePasswordSchema,
} from '@/features/auth/types/authTypes';

describe('auth schemas and error mapping', () => {
  it('validates and normalizes signIn input', () => {
    const parsed = signInSchema.safeParse({
      email: '  Elena@Example.COM ',
      password: 'password123',
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.email).toBe('elena@example.com');
    }
  });

  it('rejects weak passwords or mismatched confirmation in signUp and updatePassword', () => {
    const weak = signUpSchema.safeParse({
      email: 'a@b.com',
      password: 'short',
      confirmPassword: 'short',
    });
    expect(weak.success).toBe(false);

    const mismatch = updatePasswordSchema.safeParse({
      password: 'Password123',
      confirmPassword: 'Password124',
    });
    expect(mismatch.success).toBe(false);

    const reset = resetRequestSchema.safeParse({ email: 'bad-email' });
    expect(reset.success).toBe(false);
  });

  it('maps Supabase auth errors to user-friendly copy', () => {
    expect(mapAuthError(new Error('Invalid login credentials'))).toBe(
      'Incorrect email or password.',
    );
    expect(mapAuthError(new Error('Email not confirmed'))).toContain('Confirm your email');
  });
});
