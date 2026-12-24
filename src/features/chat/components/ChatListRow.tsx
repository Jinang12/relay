import { motion } from 'motion/react';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { formatListTimestamp } from '@/features/chat/lib/chatFormatters';
import { type ConversationSummary, isUserRecentlyActive } from '@/features/chat/types/chatTypes';
import { useAvatarUrl } from '@/features/profile/hooks/useProfile';

export function ChatListRow({
  chat,
  active,
  shareAvatarLayout,
  onSelect,
}: {
  chat: ConversationSummary;
  active: boolean;
  shareAvatarLayout: boolean;
  onSelect: () => void;
}) {
  const avatarUrl = useAvatarUrl(chat.avatarPath);
  const online = chat.type === 'direct' && isUserRecentlyActive(chat.otherLastSeenAt);

  return (
    <motion.button
      type="button"
      layout="position"
      transition={{ type: 'spring', stiffness: 450, damping: 34 }}
      onClick={onSelect}
      aria-current={active ? 'true' : undefined}
      className={`flex min-h-[68px] w-full items-center gap-3 rounded-[6px] px-3 py-2.5 text-left ${
        active ? 'bg-surface-subtle text-ink' : 'bg-transparent text-ink hover:bg-surface-subtle/70'
      }`}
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
          <span className="truncate text-[15px] leading-[22px] font-semibold text-ink">
            {chat.displayName}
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
            <Badge variant="accent" className="shrink-0 font-mono tabular-nums">
              {chat.unreadCount}
            </Badge>
          )}
        </div>
      </div>
    </motion.button>
  );
}
