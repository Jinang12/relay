import { Command, MessageSquare, Star } from 'lucide-react';
import { motion } from 'motion/react';
import { Link } from 'react-router';
import { Avatar } from '@/components/ui/Avatar';
import { IconButton } from '@/components/ui/IconButton';
import { ThemeToggleButton } from '@/components/ui/ThemeToggleButton';
import { useAvatarUrl, useMyProfile } from '@/features/profile/hooks/useProfile';
import { BUTTON_TAP, SPRING_SNAPPY } from '@/lib/motion';

export function DesktopNavRail({
  userId,
  onOpenCommandPalette,
  onOpenStarred,
}: {
  userId: string;
  onOpenCommandPalette: () => void;
  onOpenStarred: () => void;
}) {
  const profileQuery = useMyProfile(userId || null);
  const myAvatarUrl = useAvatarUrl(profileQuery.data?.avatar_path);

  return (
    <nav
      aria-label="Primary navigation"
      className="flex h-full w-16 shrink-0 flex-col items-center justify-between border-r border-line bg-canvas py-3"
    >
      <div className="flex flex-col items-center gap-2">
        <div
          aria-hidden="true"
          className="mb-1 flex h-10 w-10 items-center justify-center rounded-[10px] bg-accent text-[15px] font-semibold text-accent-ink select-none"
        >
          R
        </div>

        <motion.div whileTap={BUTTON_TAP} transition={SPRING_SNAPPY} className="relative">
          <span
            aria-hidden="true"
            className="absolute -left-2.5 top-2.5 bottom-2.5 w-1 rounded-full bg-accent"
          />
          <button
            type="button"
            aria-label="Chats"
            aria-current="page"
            className="inline-flex h-11 w-11 items-center justify-center rounded-[10px] bg-surface text-accent border border-line"
          >
            <MessageSquare className="h-5 w-5" aria-hidden="true" />
          </button>
        </motion.div>

        <IconButton
          label="Quick search (Ctrl+K)"
          onClick={onOpenCommandPalette}
          icon={<Command className="h-5 w-5" />}
        />

        <IconButton
          label="Starred messages"
          onClick={onOpenStarred}
          icon={<Star className="h-5 w-5" />}
        />
      </div>

      <div className="flex flex-col items-center gap-2 pb-[env(safe-area-inset-bottom)]">
        <ThemeToggleButton className="inline-flex h-11 w-11 items-center justify-center rounded-[10px] text-muted hover:bg-surface hover:text-ink" />
        <Link
          to="/settings/profile"
          aria-label="Profile settings"
          className="inline-flex h-11 w-11 items-center justify-center rounded-full hover:bg-surface"
        >
          <Avatar
            name={profileQuery.data?.display_name ?? 'Relay'}
            src={myAvatarUrl.data ?? undefined}
            size="sm"
          />
        </Link>
      </div>
    </nav>
  );
}
