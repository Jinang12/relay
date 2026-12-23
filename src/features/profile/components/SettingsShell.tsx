import { ArrowLeft, Lock, Moon, Shield, Sun, User, WifiOff } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router';
import { Button } from '@/components/ui/Button';
import { useOnlineStatus } from '@/lib/online';
import { useThemeStore } from '@/lib/theme';

export function SettingsShell({ title, children }: { title: string; children: ReactNode }) {
  const location = useLocation();
  const isOnline = useOnlineStatus();
  const theme = useThemeStore((state) => state.theme);
  const toggleTheme = useThemeStore((state) => state.toggleTheme);

  const isProfile = location.pathname === '/settings/profile';
  const isAccount = location.pathname === '/settings/account';
  const isPrivacy = location.pathname === '/settings/privacy';

  return (
    <div className="flex min-h-dvh flex-col bg-canvas text-ink">
      <header className="sticky top-0 z-20 border-b border-line bg-surface">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              to="/"
              className="inline-flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[6px] border border-line bg-canvas px-3 text-[13px] leading-[18px] font-medium text-ink hover:bg-surface-subtle"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Chats</span>
            </Link>
            <h1 className="truncate text-[17px] leading-[24px] font-semibold text-ink">{title}</h1>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={toggleTheme}
            icon={theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          >
            {theme === 'light' ? 'Dark' : 'Light'}
          </Button>
        </div>

        <nav
          aria-label="Settings sections"
          className="mx-auto flex max-w-3xl gap-1 px-4 pb-2 sm:px-6"
        >
          <Link
            to="/settings/profile"
            className={`inline-flex min-h-11 items-center gap-2 rounded-[6px] px-3 text-[13px] leading-[18px] font-medium ${
              isProfile
                ? 'bg-surface-subtle text-ink border border-line'
                : 'text-muted hover:text-ink border border-transparent'
            }`}
          >
            <User className="h-4 w-4" aria-hidden="true" />
            <span>Profile</span>
          </Link>
          <Link
            to="/settings/account"
            className={`inline-flex min-h-11 items-center gap-2 rounded-[6px] px-3 text-[13px] leading-[18px] font-medium ${
              isAccount
                ? 'bg-surface-subtle text-ink border border-line'
                : 'text-muted hover:text-ink border border-transparent'
            }`}
          >
            <Shield className="h-4 w-4" aria-hidden="true" />
            <span>Account</span>
          </Link>
          <Link
            to="/settings/privacy"
            className={`inline-flex min-h-11 items-center gap-2 rounded-[6px] px-3 text-[13px] leading-[18px] font-medium ${
              isPrivacy
                ? 'bg-surface-subtle text-ink border border-line'
                : 'text-muted hover:text-ink border border-transparent'
            }`}
          >
            <Lock className="h-4 w-4" aria-hidden="true" />
            <span>Privacy</span>
          </Link>
        </nav>
      </header>

      {!isOnline && (
        <div
          role="status"
          className="flex items-center justify-center gap-2 border-b border-line bg-warning-surface px-4 py-2 text-[13px] leading-[18px] font-medium text-warning"
        >
          <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Offline. Changes require a connection to save.</span>
        </div>
      )}

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-5 px-4 py-6 pb-[calc(24px+env(safe-area-inset-bottom))] sm:px-6">
        {children}
      </main>
    </div>
  );
}
