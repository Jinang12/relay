import { z } from 'zod';

export type ChatThemeId = 'cobalt' | 'emerald' | 'violet' | 'amber' | 'rose' | 'slate';

export const CHAT_THEME_IDS: readonly ChatThemeId[] = [
  'cobalt',
  'emerald',
  'violet',
  'amber',
  'rose',
  'slate',
];

export const chatThemeSchema = z.enum(['cobalt', 'emerald', 'violet', 'amber', 'rose', 'slate']);

export interface ChatThemePalette {
  id: ChatThemeId;
  label: string;
  lightBg: string;
  lightInk: string;
  darkBg: string;
  darkInk: string;
}

export const CHAT_THEMES: Record<ChatThemeId, ChatThemePalette> = {
  cobalt: {
    id: 'cobalt',
    label: 'Cobalt',
    lightBg: '#2B4BF2',
    lightInk: '#FFFFFF',
    darkBg: '#7389FF',
    darkInk: '#0D0F11',
  },
  emerald: {
    id: 'emerald',
    label: 'Emerald',
    lightBg: '#067647',
    lightInk: '#FFFFFF',
    darkBg: '#3CCB7F',
    darkInk: '#0D0F11',
  },
  violet: {
    id: 'violet',
    label: 'Violet',
    lightBg: '#6938EF',
    lightInk: '#FFFFFF',
    darkBg: '#A48AFB',
    darkInk: '#0D0F11',
  },
  amber: {
    id: 'amber',
    label: 'Amber',
    lightBg: '#B54708',
    lightInk: '#FFFFFF',
    darkBg: '#F79009',
    darkInk: '#0D0F11',
  },
  rose: {
    id: 'rose',
    label: 'Rose',
    lightBg: '#C01048',
    lightInk: '#FFFFFF',
    darkBg: '#F67096',
    darkInk: '#0D0F11',
  },
  slate: {
    id: 'slate',
    label: 'Graphite',
    lightBg: '#344054',
    lightInk: '#FFFFFF',
    darkBg: '#98A2B3',
    darkInk: '#0D0F11',
  },
};

export function normalizeChatTheme(value: string | null | undefined): ChatThemeId {
  const parsed = chatThemeSchema.safeParse(value);
  return parsed.success ? parsed.data : 'cobalt';
}

export function getChatThemeColors(themeId: ChatThemeId, appTheme: 'light' | 'dark') {
  const palette = CHAT_THEMES[themeId];
  return appTheme === 'dark'
    ? { background: palette.darkBg, ink: palette.darkInk }
    : { background: palette.lightBg, ink: palette.lightInk };
}
