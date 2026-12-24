import { Lock, WifiOff } from 'lucide-react';
import { motion } from 'motion/react';
import { useState } from 'react';
import { ThemeToggleButton } from '@/components/ui/ThemeToggleButton';
import { AuthForm } from '@/features/auth/components/AuthForm';
import type { AuthMode } from '@/features/auth/types/authTypes';
import { SPRING_SOFT, TRANSITION_FADE } from '@/lib/motion';
import { useOnlineStatus } from '@/lib/online';

export function AuthScreen() {
  const isOnline = useOnlineStatus();
  const [mode, setMode] = useState<AuthMode>('signin');

  return (
    <div className="flex min-h-dvh flex-col bg-canvas text-ink">
      <motion.header
        initial={{ opacity: 0, y: -6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={TRANSITION_FADE}
        className="flex items-center justify-between px-4 py-3 sm:px-6"
      >
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-[8px] bg-accent text-accent-ink">
            <Lock className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="text-[17px] leading-[24px] font-semibold">Relay</span>
        </div>
        <ThemeToggleButton />
      </motion.header>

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
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={SPRING_SOFT}
          className="flex flex-col gap-5 rounded-[12px] border border-line bg-surface p-5 sm:p-6"
        >
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...SPRING_SOFT, delay: 0.05 }}
            className="flex flex-col gap-1.5"
          >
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
                  <Lock className="h-3.5 w-3.5 shrink-0 text-success" aria-hidden="true" />
                  <span>Messages are private</span>
                </>
              )}
            </p>
          </motion.div>

          <AuthForm mode={mode} isOnline={isOnline} onModeChange={setMode} />
        </motion.section>
      </main>
    </div>
  );
}
