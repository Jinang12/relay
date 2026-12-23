import { Lock, Moon, Sun, WifiOff } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { AuthForm } from '@/features/auth/components/AuthForm';
import type { AuthMode } from '@/features/auth/types/authTypes';
import { useOnlineStatus } from '@/lib/online';
import { useThemeStore } from '@/lib/theme';

export function AuthScreen() {
  const isOnline = useOnlineStatus();
  const theme = useThemeStore((state) => state.theme);
  const toggleTheme = useThemeStore((state) => state.toggleTheme);
  const [mode, setMode] = useState<AuthMode>('signin');

  return (
    <div className="flex min-h-dvh flex-col bg-canvas text-ink">
      <header className="flex items-center justify-between px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-[6px] border border-line bg-surface text-accent">
            <Lock className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="text-[17px] leading-[24px] font-semibold">Relay</span>
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={toggleTheme}
          icon={theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
        >
          {theme === 'light' ? 'Dark' : 'Light'}
        </Button>
      </header>

      {!isOnline && (
        <div
          role="status"
          className="flex items-center justify-center gap-2 border-y border-line bg-warning-surface px-4 py-2 text-[13px] leading-[18px] font-medium text-warning"
        >
          <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Offline. Reconnect to sign in or create an account.</span>
        </div>
      )}

      <main className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center gap-4 px-4 py-8 pb-[calc(32px+env(safe-area-inset-bottom))]">
        <section className="flex flex-col gap-5 rounded-[6px] border border-line bg-surface p-5 sm:p-6">
          <div className="flex flex-col gap-1.5">
            <h1 className="text-[22px] leading-[28px] font-semibold text-ink">
              {mode === 'signin'
                ? 'Sign in to Relay'
                : mode === 'signup'
                  ? 'Create your account'
                  : 'Reset password'}
            </h1>
            <p className="inline-flex items-center gap-1.5 text-[13px] leading-[18px] text-muted">
              {mode === 'reset' ? (
                'We will send a recovery link to your email.'
              ) : (
                <>
                  <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Messages are private</span>
                </>
              )}
            </p>
          </div>

          <AuthForm mode={mode} isOnline={isOnline} onModeChange={setMode} />
        </section>
      </main>
    </div>
  );
}
