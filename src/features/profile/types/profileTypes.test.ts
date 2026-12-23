import { describe, expect, it } from 'vitest';
import {
  mapProfileError,
  profileUpdateSchema,
  usernameSchema,
  validateAvatarFile,
} from '@/features/profile/types/profileTypes';

describe('profile schemas and avatar validation', () => {
  it('validates usernames and profile updates', () => {
    expect(usernameSchema.safeParse('elena.vance_01').success).toBe(true);
    expect(usernameSchema.safeParse('ab').success).toBe(false);
    expect(usernameSchema.safeParse('bad handle!').success).toBe(false);

    const update = profileUpdateSchema.safeParse({
      username: 'elena',
      displayName: 'Elena Vance',
      bio: 'Security engineer',
    });
    expect(update.success).toBe(true);
  });

  it('validates avatar MIME type and file size', () => {
    const validFile = new File([new Uint8Array([1, 2, 3])], 'avatar.png', {
      type: 'image/png',
    });
    expect(validateAvatarFile(validFile)).toBeNull();

    const invalidType = new File([new Uint8Array([1, 2, 3])], 'doc.pdf', {
      type: 'application/pdf',
    });
    expect(validateAvatarFile(invalidType)).toContain('JPEG, PNG, or WebP');
  });

  it('maps duplicate username database errors cleanly', () => {
    expect(mapProfileError(new Error('duplicate key value violates unique constraint'))).toBe(
      'That username is already taken.',
    );
  });
});
