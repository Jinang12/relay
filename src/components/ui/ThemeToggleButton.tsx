import { Moon, Sun } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { BUTTON_TAP, SPRING_POP, SPRING_SNAPPY, THEME_ICON_MOTION } from '@/lib/motion';
import { useThemeStore } from '@/lib/theme';

export function ThemeToggleButton({ className }: { className?: string }) {
  const theme = useThemeStore((s) => s.theme);
  const toggleTheme = useThemeStore((s) => s.toggleTheme);
  const label = theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode';

  return (
    <motion.button
      type="button"
      aria-label={label}
      title={label}
      onClick={toggleTheme}
      whileTap={BUTTON_TAP}
      transition={SPRING_SNAPPY}
      className={
        className ??
        'inline-flex h-11 w-11 min-h-11 min-w-11 shrink-0 items-center justify-center rounded-[6px] text-muted hover:bg-surface-subtle hover:text-ink'
      }
    >
      <AnimatePresence mode="wait" initial={false}>
        {theme === 'light' ? (
          <motion.span
            key="moon"
            initial={THEME_ICON_MOTION.initial}
            animate={THEME_ICON_MOTION.animate}
            exit={THEME_ICON_MOTION.exit}
            transition={SPRING_POP}
            className="inline-flex"
            aria-hidden="true"
          >
            <Moon className="h-4 w-4" />
          </motion.span>
        ) : (
          <motion.span
            key="sun"
            initial={THEME_ICON_MOTION.initial}
            animate={THEME_ICON_MOTION.animate}
            exit={THEME_ICON_MOTION.exit}
            transition={SPRING_POP}
            className="inline-flex"
            aria-hidden="true"
          >
            <Sun className="h-4 w-4" />
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
}
