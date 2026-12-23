import { z } from 'zod';
import type { Tables } from '@/types/database';

export type ProfileRow = Tables<'profiles'>;

export const ALLOWED_AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const MAX_AVATAR_INPUT_BYTES = 10 * 1024 * 1024;
export const MAX_AVATAR_OUTPUT_BYTES = 2 * 1024 * 1024;

export const usernameSchema = z
  .string()
  .trim()
  .min(3, 'Use at least 3 characters.')
  .max(32, 'Use 32 characters or fewer.')
  .regex(/^[a-zA-Z0-9_.-]+$/, 'Use letters, numbers, dots, underscores, or hyphens.');

export const displayNameSchema = z
  .string()
  .trim()
  .min(1, 'Display name is required.')
  .max(80, 'Use 80 characters or fewer.');

export const bioSchema = z.string().trim().max(280, 'Bio must be 280 characters or fewer.');

export const onboardingSchema = z.object({
  username: usernameSchema,
  displayName: displayNameSchema,
});

export const profileUpdateSchema = z.object({
  username: usernameSchema,
  displayName: displayNameSchema,
  bio: bioSchema,
});

export function validateAvatarFile(file: File): string | null {
  const isAllowed = (ALLOWED_AVATAR_TYPES as readonly string[]).includes(file.type);
  if (!isAllowed) {
    return 'Choose a JPEG, PNG, or WebP image.';
  }
  if (file.size > MAX_AVATAR_INPUT_BYTES) {
    return 'Choose an image under 10 MB.';
  }
  return null;
}

export function mapProfileError(error: unknown): string {
  const raw = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
  if (raw.includes('duplicate key') || raw.includes('23505') || raw.includes('username')) {
    return 'That username is already taken.';
  }
  if (raw.includes('network') || raw.includes('fetch')) {
    return 'Network error while saving profile. Check your connection.';
  }
  return error instanceof Error && error.message
    ? error.message
    : 'Unable to update profile. Try again.';
}
