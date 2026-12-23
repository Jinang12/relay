import { Lock, Moon, Palette, Sun, WifiOff } from 'lucide-react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { useOnlineStatus } from '@/lib/online';
import { useThemeStore } from '@/lib/theme';

export function AppHome() {
  const theme = useThemeStore((state) => state.theme);
  const toggleTheme = useThemeStore((state) => state.toggleTheme);
  const isOnline = useOnlineStatus();

  return (
    <div className="flex h-dvh flex-col bg-canvas text-ink">
      <header className="flex items-center justify-between border-b border-line bg-surface px-4 py-2.5 sm:px-6">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-[6px] border border-line bg-canvas text-ink">
            <Lock className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="text-[17px] leading-[24px] font-semibold text-ink">Relay</span>
        </div>

        <div className="flex items-center gap-2">
          {import.meta.env.DEV && (
            <Link
              to="/kit"
              className="inline-flex min-h-11 items-center gap-2 rounded-[6px] border border-line bg-surface px-3 text-[13px] leading-[18px] font-medium text-ink hover:bg-surface-subtle"
            >
              <Palette className="h-4 w-4" aria-hidden="true" />
              <span>UI Kit</span>
            </Link>
          )}
          <Button
            variant="secondary"
            size="sm"
            onClick={toggleTheme}
            icon={theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          >
            {theme === 'light' ? 'Dark' : 'Light'}
          </Button>
        </div>
      </header>

      {!isOnline && (
        <div
          role="status"
          className="flex items-center justify-center gap-2 border-b border-line bg-warning-surface px-4 py-2 text-[13px] leading-[18px] font-medium text-warning"
        >
          <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>You are offline. Live sync will resume when reconnected.</span>
        </div>
      )}

      <main className="flex flex-1 items-center justify-center p-4 pb-[calc(16px+env(safe-area-inset-bottom))]">
        <EmptyState
          className="w-full max-w-md"
          icon={<Lock className="h-5 w-5" />}
          title="Relay workspace scaffolded"
          description="Authentication, encrypted channels, and messaging flows are not wired yet."
          action={
            import.meta.env.DEV ? (
              <Link
                to="/kit"
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[6px] bg-accent px-4 text-[15px] leading-[22px] font-medium text-accent-ink hover:opacity-92"
              >
                Inspect /kit primitives
              </Link>
            ) : undefined
          }
        />
      </main>
    </div>
  );
}
