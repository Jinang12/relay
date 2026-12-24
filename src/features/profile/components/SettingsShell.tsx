import { ArrowLeft, Lock, Shield, User, WifiOff } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router';
import { ThemeToggleButton } from '@/components/ui/ThemeToggleButton';
import { ROUTE_PAGE_MOTION, SPRING_SNAPPY, TRANSITION_FAST_FADE } from '@/lib/motion';
import { useOnlineStatus } from '@/lib/online';

const SETTINGS_TABS = [
  { to: '/settings/profile', label: 'Profile', icon: User },
  { to: '/settings/account', label: 'Account', icon: Shield },
  { to: '/settings/privacy', label: 'Privacy', icon: Lock },
] as const;

export function SettingsShell({ title, children }: { title: string; children: ReactNode }) {
  const location = useLocation();
  const isOnline = useOnlineStatus();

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
          <ThemeToggleButton />
        </div>

        <nav
          aria-label="Settings sections"
          className="mx-auto flex max-w-3xl gap-1 px-4 pb-2 sm:px-6"
        >
          {SETTINGS_TABS.map((tab) => {
            const active = location.pathname === tab.to;
            const Icon = tab.icon;
            return (
              <Link
                key={tab.to}
                to={tab.to}
                className={`relative inline-flex min-h-11 items-center gap-2 rounded-[6px] px-3 text-[13px] leading-[18px] font-medium ${
                  active ? 'text-ink' : 'text-muted hover:text-ink'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="settings-tab-pill"
                    transition={SPRING_SNAPPY}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-[6px] border border-line bg-surface-subtle"
                  />
                )}
                <Icon className="relative z-10 h-4 w-4" aria-hidden="true" />
                <span className="relative z-10">{tab.label}</span>
              </Link>
            );
          })}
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

      <AnimatePresence mode="wait" initial={false}>
        <motion.main
          key={location.pathname}
          initial={ROUTE_PAGE_MOTION.initial}
          animate={ROUTE_PAGE_MOTION.animate}
          exit={ROUTE_PAGE_MOTION.exit}
          transition={TRANSITION_FAST_FADE}
          className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-5 px-4 py-6 pb-[calc(24px+env(safe-area-inset-bottom))] sm:px-6"
        >
          {children}
        </motion.main>
      </AnimatePresence>
    </div>
  );
}
