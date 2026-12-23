import { ArrowLeft, Moon, Sun } from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import { useEffect } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ControlsSection } from '@/features/kit/components/ControlsSection';
import { OverlaysSection } from '@/features/kit/components/OverlaysSection';
import { StatesAndMotionSection } from '@/features/kit/components/StatesAndMotionSection';
import { TokensSection } from '@/features/kit/components/TokensSection';
import { useThemeStore } from '@/lib/theme';

export function KitPage() {
  const theme = useThemeStore((state) => state.theme);
  const setTheme = useThemeStore((state) => state.setTheme);
  const toggleTheme = useThemeStore((state) => state.toggleTheme);
  const shouldReduceMotion = useReducedMotion();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    const requestedTheme = searchParams.get('theme');
    if (requestedTheme === 'light' || requestedTheme === 'dark') {
      setTheme(requestedTheme);
    }
  }, [searchParams, setTheme]);

  return (
    <div className="min-h-dvh bg-canvas text-ink">
      <header className="sticky top-0 z-30 border-b border-line bg-surface">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              to="/"
              className="inline-flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[6px] border border-line bg-canvas px-3 text-[13px] leading-[18px] font-medium text-ink hover:bg-surface-subtle"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>App</span>
            </Link>
            <div className="min-w-0">
              <h1 className="truncate text-[17px] leading-[24px] font-semibold text-ink">
                Relay Design Kit
              </h1>
              <p className="truncate text-[12px] leading-[16px] text-muted">
                Dev-only tokens & primitives inspection
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <span className="hidden sm:inline-flex">
              <Badge variant={shouldReduceMotion ? 'warning' : 'neutral'}>
                {shouldReduceMotion ? 'Reduced motion' : 'Motion active'}
              </Badge>
            </span>
            <Button
              variant="secondary"
              size="sm"
              onClick={toggleTheme}
              icon={theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            >
              {theme === 'light' ? 'Dark' : 'Light'}
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6 pb-[calc(24px+env(safe-area-inset-bottom))] sm:px-6">
        <TokensSection />
        <ControlsSection />
        <OverlaysSection />
        <StatesAndMotionSection />
      </main>
    </div>
  );
}
