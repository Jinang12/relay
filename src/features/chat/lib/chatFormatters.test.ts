import { describe, expect, it } from 'vitest';
import { formatDateSeparator, shouldGroupMessages } from '@/features/chat/lib/chatFormatters';
import {
  getChatThemeColors,
  messageInputSchema,
  normalizeChatTheme,
} from '@/features/chat/types/chatTypes';

describe('chat formatters and theme helpers', () => {
  it('normalizes valid and invalid per-chat themes with AA colors', () => {
    expect(normalizeChatTheme('emerald')).toBe('emerald');
    expect(normalizeChatTheme('unknown-theme')).toBe('cobalt');
    expect(getChatThemeColors('emerald', 'light')).toEqual({
      background: '#067647',
      ink: '#FFFFFF',
    });
    expect(getChatThemeColors('cobalt', 'dark')).toEqual({
      background: '#7389FF',
      ink: '#0D0F11',
    });
  });

  it('validates message drafts with Zod', () => {
    expect(messageInputSchema.safeParse({ body: '   ' }).success).toBe(false);
    const ok = messageInputSchema.safeParse({ body: '  hello world  ' });
    expect(ok.success).toBe(true);
    if (ok.success) {
      expect(ok.data.body).toBe('hello world');
    }
  });

  it('groups consecutive messages from same sender within 5 minutes', () => {
    const t0 = '2026-12-24T10:00:00.000Z';
    const t2 = '2026-12-24T10:02:00.000Z';
    const t8 = '2026-12-24T10:08:00.000Z';
    expect(
      shouldGroupMessages({ senderId: 'a', createdAt: t0 }, { senderId: 'a', createdAt: t2 }),
    ).toBe(true);
    expect(
      shouldGroupMessages({ senderId: 'a', createdAt: t0 }, { senderId: 'a', createdAt: t8 }),
    ).toBe(false);
    expect(
      shouldGroupMessages({ senderId: 'a', createdAt: t0 }, { senderId: 'b', createdAt: t2 }),
    ).toBe(false);
    expect(formatDateSeparator(new Date().toISOString())).toBe('Today');
  });
});
