import { Command, MessageSquarePlus, Moon, Star, Sun } from 'lucide-react';
import { Link } from 'react-router';
import { Avatar } from '@/components/ui/Avatar';
import { IconButton } from '@/components/ui/IconButton';
import { useAvatarUrl, useMyProfile } from '@/features/profile/hooks/useProfile';
import { useThemeStore } from '@/lib/theme';

export function ChatSidebarHeader({
  userId,
  onOpenCommandPalette,
  onOpenStarred,
  onStartNewChat,
}: {
  userId: string;
  onOpenCommandPalette: () => void;
  onOpenStarred: () => void;
  onStartNewChat: () => void;
}) {
  const theme = useThemeStore((s) => s.theme);
  const toggleTheme = useThemeStore((s) => s.toggleTheme);
  const profileQuery = useMyProfile(userId || null);
  const myAvatarUrl = useAvatarUrl(profileQuery.data?.avatar_path);

  return (
    <div className="flex items-center justify-between gap-1 border-b border-line px-3 py-2.5">
      <div className="flex min-w-0 items-center gap-1.5">
        <Link
          to="/settings/profile"
          aria-label="Profile settings"
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-surface-subtle"
        >
          <Avatar
            name={profileQuery.data?.display_name ?? 'Relay'}
            src={myAvatarUrl.data ?? undefined}
            size="sm"
          />
        </Link>
        <h1 className="truncate text-[17px] leading-[24px] font-semibold text-ink">Chats</h1>
      </div>

      <div className="flex shrink-0 items-center">
        <IconButton
          label="Quick search (Ctrl+K)"
          onClick={onOpenCommandPalette}
          icon={<Command className="h-4 w-4" />}
        />
        <IconButton
          label="Starred messages"
          onClick={onOpenStarred}
          icon={<Star className="h-4 w-4" />}
        />
        <IconButton
          label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
          onClick={toggleTheme}
          icon={theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
        />
        <IconButton
          label="New chat"
          variant="primary"
          onClick={onStartNewChat}
          icon={<MessageSquarePlus className="h-4 w-4" />}
        />
      </div>
    </div>
  );
}
