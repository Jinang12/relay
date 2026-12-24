import { LogOut, Moon, Sun } from 'lucide-react';
import { motion } from 'motion/react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { showToast } from '@/components/ui/toastStore';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { mapAuthError } from '@/features/auth/types/authTypes';
import { PushNotificationsCard } from '@/features/notifications/components/PushNotificationsCard';
import { AccountPasswordCard } from '@/features/profile/components/AccountPasswordCard';
import { SettingsShell } from '@/features/profile/components/SettingsShell';
import { SPRING_SNAPPY } from '@/lib/motion';
import { useOnlineStatus } from '@/lib/online';
import { useThemeStore } from '@/lib/theme';

export function AccountSettingsPage() {
  const navigate = useNavigate();
  const isOnline = useOnlineStatus();
  const auth = useAuth();
  const theme = useThemeStore((state) => state.theme);
  const setTheme = useThemeStore((state) => state.setTheme);
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await auth.signOut();
      void navigate('/auth');
    } catch (err: unknown) {
      showToast({ title: mapAuthError(err), tone: 'danger' });
      setSigningOut(false);
    }
  }

  return (
    <SettingsShell title="Account Settings">
      <section className="flex flex-col gap-4 rounded-[6px] border border-line bg-surface p-5 sm:p-6">
        <div className="border-b border-line pb-3">
          <h2 className="text-[17px] leading-[24px] font-semibold text-ink">Identity</h2>
          <p className="text-[13px] leading-[18px] text-muted">
            Authenticated session credentials and local theme preferences.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-[6px] border border-line bg-canvas p-3">
            <div className="text-[12px] leading-[16px] font-medium text-muted">Email</div>
            <div className="mt-1 truncate text-[15px] leading-[22px] text-ink">
              {auth.user?.email ?? 'Unavailable'}
            </div>
          </div>
          <div className="rounded-[6px] border border-line bg-canvas p-3">
            <div className="text-[12px] leading-[16px] font-medium text-muted">Account ID</div>
            <div className="mt-1 truncate font-mono text-[12px] leading-[18px] text-ink tabular-nums">
              {auth.user?.id ?? 'Unavailable'}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
          <div>
            <div className="text-[15px] leading-[22px] font-medium text-ink">Appearance</div>
            <div className="text-[13px] leading-[18px] text-muted">
              Choose light or dark theme for this device.
            </div>
          </div>
          <div
            role="radiogroup"
            aria-label="Theme"
            className="grid grid-cols-2 gap-1 rounded-[8px] border border-line bg-canvas p-1"
          >
            {(
              [
                { id: 'light', label: 'Light', icon: Sun },
                { id: 'dark', label: 'Dark', icon: Moon },
              ] as const
            ).map((option) => {
              const active = theme === option.id;
              const Icon = option.icon;
              return (
                <button
                  key={option.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => {
                    setTheme(option.id);
                  }}
                  className={`relative inline-flex min-h-11 items-center justify-center gap-2 rounded-[6px] px-3 text-[13px] font-medium cursor-pointer ${
                    active ? 'text-accent-ink' : 'text-muted hover:text-ink'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="appearance-pill"
                      transition={SPRING_SNAPPY}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-[6px] bg-accent"
                    />
                  )}
                  <Icon className="relative z-10 h-4 w-4" aria-hidden="true" />
                  <span className="relative z-10">{option.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <PushNotificationsCard userId={auth.user?.id ?? ''} isOnline={isOnline} />

      <AccountPasswordCard isOnline={isOnline} />

      <section className="flex flex-wrap items-center justify-between gap-3 rounded-[6px] border border-line bg-surface p-5 sm:p-6">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <h2 className="text-[17px] leading-[24px] font-semibold text-ink">Session</h2>
            <Badge variant="success">Active</Badge>
          </div>
          <p className="text-[13px] leading-[18px] text-muted">
            Sign out of Relay on this browser.
          </p>
        </div>
        <Button
          variant="danger"
          icon={<LogOut className="h-4 w-4" />}
          loading={signingOut}
          onClick={() => {
            void handleSignOut();
          }}
        >
          Sign out
        </Button>
      </section>
    </SettingsShell>
  );
}
