import { Lock, LogOut, MessageSquare, Moon, Palette, Settings, Sun, WifiOff } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { showToast } from '@/components/ui/toastStore';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { mapAuthError } from '@/features/auth/types/authTypes';
import { useAvatarUrl, useMyProfile } from '@/features/profile/hooks/useProfile';
import { useOnlineStatus } from '@/lib/online';
import { useThemeStore } from '@/lib/theme';

export function AppHome() {
  const navigate = useNavigate();
  const theme = useThemeStore((state) => state.theme);
  const toggleTheme = useThemeStore((state) => state.toggleTheme);
  const isOnline = useOnlineStatus();
  const auth = useAuth();
  const profileQuery = useMyProfile(auth.user?.id ?? null);
  const avatarUrlQuery = useAvatarUrl(profileQuery.data?.avatar_path);

  const profile = profileQuery.data;

  async function handleSignOut() {
    try {
      await auth.signOut();
      void navigate('/auth');
    } catch (err: unknown) {
      showToast({ title: mapAuthError(err), tone: 'danger' });
    }
  }

  return (
    <div className="flex h-dvh flex-col bg-canvas text-ink">
      <header className="flex items-center justify-between gap-3 border-b border-line bg-surface px-4 py-2.5 sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] border border-line bg-canvas text-ink">
            <Lock className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="text-[17px] leading-[24px] font-semibold text-ink">Relay</span>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {import.meta.env.DEV && (
            <Link
              to="/kit"
              className="hidden sm:inline-flex min-h-11 items-center gap-2 rounded-[6px] border border-line bg-surface px-3 text-[13px] leading-[18px] font-medium text-ink hover:bg-surface-subtle"
            >
              <Palette className="h-4 w-4" aria-hidden="true" />
              <span>UI Kit</span>
            </Link>
          )}
          <Link
            to="/settings/profile"
            className="inline-flex min-h-11 items-center gap-2 rounded-[6px] border border-line bg-surface px-2.5 text-[13px] leading-[18px] font-medium text-ink hover:bg-surface-subtle"
          >
            <Avatar
              name={profile?.display_name ?? 'Relay'}
              src={avatarUrlQuery.data ?? undefined}
              size="sm"
            />
            <span className="hidden sm:inline max-w-[140px] truncate">
              @{profile?.username ?? 'profile'}
            </span>
          </Link>
          <Link
            to="/settings/account"
            aria-label="Account settings"
            className="inline-flex h-11 w-11 items-center justify-center rounded-[6px] border border-line bg-surface text-ink hover:bg-surface-subtle"
          >
            <Settings className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Button
            variant="secondary"
            size="sm"
            aria-label={theme === 'light' ? 'Dark theme' : 'Light theme'}
            onClick={toggleTheme}
            icon={theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          >
            <span className="hidden sm:inline">{theme === 'light' ? 'Dark' : 'Light'}</span>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            aria-label="Sign out"
            icon={<LogOut className="h-4 w-4" />}
            onClick={() => {
              void handleSignOut();
            }}
          >
            <span className="hidden sm:inline">Sign out</span>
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
          icon={<MessageSquare className="h-5 w-5" />}
          title={`Signed in as ${profile?.display_name ?? 'Relay user'}`}
          description="Your encrypted identity and profile are active. Conversation threads will appear here."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Link
                to="/settings/profile"
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[6px] bg-accent px-4 text-[15px] leading-[22px] font-medium text-accent-ink hover:opacity-92"
              >
                Edit profile
              </Link>
              <Link
                to="/settings/account"
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[6px] border border-line bg-surface px-4 text-[15px] leading-[22px] font-medium text-ink hover:bg-surface-subtle"
              >
                Account settings
              </Link>
            </div>
          }
        />
      </main>
    </div>
  );
}
