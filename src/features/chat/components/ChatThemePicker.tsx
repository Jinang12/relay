import { Check } from 'lucide-react';
import { CHAT_THEME_IDS, CHAT_THEMES, type ChatThemeId } from '@/features/chat/types/chatTypes';
import { useThemeStore } from '@/lib/theme';

export function ChatThemePicker({
  selectedTheme,
  onSelect,
}: {
  selectedTheme: ChatThemeId;
  onSelect: (theme: ChatThemeId) => void;
}) {
  const appTheme = useThemeStore((s) => s.theme);

  return (
    <div className="flex flex-col gap-2">
      <span className="text-[13px] leading-[18px] font-medium text-ink">Chat colour</span>
      <div className="grid grid-cols-6 gap-2">
        {CHAT_THEME_IDS.map((themeId) => {
          const palette = CHAT_THEMES[themeId];
          const swatch = appTheme === 'dark' ? palette.darkBg : palette.lightBg;
          const selected = selectedTheme === themeId;
          return (
            <button
              key={themeId}
              type="button"
              aria-label={`${palette.label} theme`}
              aria-pressed={selected}
              onClick={() => {
                onSelect(themeId);
              }}
              style={{ backgroundColor: swatch }}
              className="flex h-11 items-center justify-center rounded-full border border-black/10"
            >
              {selected && (
                <Check
                  className="h-4 w-4"
                  style={{ color: appTheme === 'dark' ? palette.darkInk : palette.lightInk }}
                  aria-hidden="true"
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
