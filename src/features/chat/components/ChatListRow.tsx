import { Archive, ArchiveRestore, Bell, BellOff, MoreHorizontal, Pin, PinOff } from 'lucide-react';
import { motion } from 'motion/react';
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

export function ChatListRow({
  chat,
  active,
  shareAvatarLayout,
  onSelect,
  onTogglePin,
  onToggleMute,
  onToggleArchive,
}: {
  chat: ConversationSummary;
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
      transition={{ type: 'spring', stiffness: 450, damping: 34 }}
      className={`group flex min-h-[68px] w-full items-center gap-1 rounded-[6px] pr-1 ${
        active ? 'bg-surface-subtle text-ink' : 'bg-transparent text-ink hover:bg-surface-subtle/70'
      }`}
    >
      <button
        type="button"
        onClick={onSelect}
        aria-current={active ? 'true' : undefined}
        className="flex min-w-0 flex-1 items-center gap-3 rounded-[6px] px-3 py-2.5 text-left"
      >
        <motion.div
          layoutId={shareAvatarLayout ? `chat-avatar-${chat.conversationId}` : undefined}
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
            <span className="flex min-w-0 items-center gap-1 truncate text-[15px] leading-[22px] font-semibold text-ink">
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
            {chat.unreadCount > 0 && (
              <Badge
                variant={muted ? 'neutral' : 'accent'}
                className="shrink-0 font-mono tabular-nums"
              >
                {chat.unreadCount}
              </Badge>
            )}
          </div>
        </div>
      </button>

      {items.length > 0 && (
        <div className="shrink-0 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
          <Dropdown
            items={items}
            trigger={
              <IconButton
                label="Chat options"
                icon={<MoreHorizontal className="h-4 w-4" />}
              />
            }
          />
        </div>
      )}
    </motion.div>
  );
}
