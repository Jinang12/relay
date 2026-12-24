import { Archive, ArchiveRestore, Bell, BellOff, MoreHorizontal, Pin, PinOff } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Dropdown, type DropdownItem } from '@/components/ui/Dropdown';
import { IconButton } from '@/components/ui/IconButton';
import { formatListTimestamp } from '@/features/chat/lib/chatFormatters';
import {
  type ConversationSummary,
  isConversationMuted,
  isUserRecentlyActive,
} from '@/features/chat/types/chatTypes';
import { useAvatarUrl } from '@/features/profile/hooks/useProfile';
import {
  listRowTransition,
  SPRING_POP,
  SPRING_SNAPPY,
  SPRING_SOFT,
  UNREAD_BADGE_MOTION,
} from '@/lib/motion';

export function ChatListRow({
  chat,
  index,
  animateMount,
  active,
  shareAvatarLayout,
  onSelect,
  onTogglePin,
  onToggleMute,
  onToggleArchive,
}: {
  chat: ConversationSummary;
  index: number;
  animateMount: boolean;
  active: boolean;
  shareAvatarLayout: boolean;
  onSelect: () => void;
  onTogglePin?: () => void;
  onToggleMute?: () => void;
  onToggleArchive?: () => void;
}) {
  const avatarUrl = useAvatarUrl(chat.avatarPath);
  const online = chat.type === 'direct' && isUserRecentlyActive(chat.otherLastSeenAt);
  const muted = isConversationMuted(chat.mutedUntil);
  const pinned = Boolean(chat.pinnedAt);
  const archived = Boolean(chat.archivedAt);

  const items: DropdownItem[] = [];
  if (onTogglePin) {
    items.push({
      id: 'pin',
      label: pinned ? 'Unpin chat' : 'Pin chat',
      icon: pinned ? <PinOff className="h-4 w-4" /> : <Pin className="h-4 w-4" />,
      onSelect: onTogglePin,
    });
  }
  if (onToggleMute) {
    items.push({
      id: 'mute',
      label: muted ? 'Unmute notifications' : 'Mute notifications',
      icon: muted ? <Bell className="h-4 w-4" /> : <BellOff className="h-4 w-4" />,
      onSelect: onToggleMute,
    });
  }
  if (onToggleArchive) {
    items.push({
      id: 'archive',
      label: archived ? 'Unarchive chat' : 'Archive chat',
      icon: archived ? <ArchiveRestore className="h-4 w-4" /> : <Archive className="h-4 w-4" />,
      onSelect: onToggleArchive,
    });
  }

  return (
    <motion.div
      layout="position"
      initial={animateMount ? { opacity: 0, y: 8 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={animateMount ? listRowTransition(index) : SPRING_SOFT}
      className="group relative flex min-h-[72px] w-full items-center gap-1 rounded-[10px] pr-1"
    >
      {active && (
        <motion.div
          layoutId="active-chat-highlight"
          transition={SPRING_SNAPPY}
          aria-hidden="true"
          className="absolute inset-0 rounded-[10px] bg-surface-subtle"
        />
      )}

      <button
        type="button"
        onClick={onSelect}
        aria-current={active ? 'true' : undefined}
        className="relative z-10 flex min-w-0 flex-1 items-center gap-3 rounded-[10px] px-3 py-3 text-left transition-colors hover:bg-surface-subtle/60"
      >
        <motion.div
          layoutId={shareAvatarLayout ? `chat-avatar-${chat.conversationId}` : undefined}
          transition={SPRING_SOFT}
          className="shrink-0"
        >
          <Avatar
            name={chat.displayName}
            src={avatarUrl.data ?? undefined}
            size="lg"
            presence={online ? 'online' : undefined}
          />
        </motion.div>

        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2">
            <span className="flex min-w-0 items-center gap-1.5 text-[15px] leading-[22px] font-semibold text-ink">
              <span className="truncate">{chat.displayName}</span>
              {pinned && <Pin className="h-3 w-3 shrink-0 text-muted" aria-label="Pinned" />}
              {muted && <BellOff className="h-3 w-3 shrink-0 text-muted" aria-label="Muted" />}
            </span>
            {chat.lastMessageAt && (
              <span className="shrink-0 font-mono text-[12px] leading-[16px] text-muted tabular-nums">
                {formatListTimestamp(chat.lastMessageAt)}
              </span>
            )}
          </div>
          <div className="mt-0.5 flex items-center justify-between gap-2">
            <span className="truncate text-[13px] leading-[18px] text-muted">
              {chat.lastPreviewText}
            </span>
            <AnimatePresence initial={false}>
              {chat.unreadCount > 0 && (
                <motion.div
                  key={chat.unreadCount}
                  initial={UNREAD_BADGE_MOTION.initial}
                  animate={UNREAD_BADGE_MOTION.animate}
                  exit={UNREAD_BADGE_MOTION.initial}
                  transition={SPRING_POP}
                  className="shrink-0"
                >
                  <Badge
                    variant={muted ? 'neutral' : 'accent'}
                    mono
                    className="rounded-full px-2 py-0.5"
                  >
                    {chat.unreadCount}
                  </Badge>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </button>

      {items.length > 0 && (
        <div className="relative z-10 shrink-0 sm:w-0 sm:overflow-hidden sm:opacity-0 sm:transition-opacity sm:group-hover:w-11 sm:group-hover:overflow-visible sm:group-hover:opacity-100 sm:group-focus-within:w-11 sm:group-focus-within:overflow-visible sm:group-focus-within:opacity-100">
          <Dropdown
            items={items}
            trigger={
              <IconButton label="Chat options" icon={<MoreHorizontal className="h-4 w-4" />} />
            }
          />
        </div>
      )}
    </motion.div>
  );
}
