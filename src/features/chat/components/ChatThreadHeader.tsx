import { ArrowLeft, Info, Lock } from 'lucide-react';
import { motion } from 'motion/react';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { formatLastSeenLabel } from '@/features/chat/lib/chatFormatters';
import { SPRING_SOFT } from '@/lib/motion';

export interface ChatThreadHeaderProps {
  conversationId: string;
  conversationType: 'direct' | 'group';
  displayName: string;
  avatarUrl?: string;
  isPeerOnline: boolean;
  memberCount: number;
  onlineMemberCount: number;
  otherLastSeenAt: string | null;
  showBackButton: boolean;
  isLocked: boolean;
  onBack: () => void;
  onOpenDetails: () => void;
  onRequirePassword: () => void;
}

export function ChatThreadHeader({
  conversationId,
  conversationType,
  displayName,
  avatarUrl,
  isPeerOnline,
  memberCount,
  onlineMemberCount,
  otherLastSeenAt,
  showBackButton,
  isLocked,
  onBack,
  onOpenDetails,
  onRequirePassword,
}: ChatThreadHeaderProps) {
  const statusSubtitle =
    conversationType === 'group'
      ? `${String(memberCount)} ${memberCount === 1 ? 'member' : 'members'}${
          onlineMemberCount > 0 ? ` · ${String(onlineMemberCount)} online` : ''
        }`
      : formatLastSeenLabel(otherLastSeenAt, isPeerOnline);

  return (
    <>
      <header className="flex items-center justify-between gap-3 border-b border-line bg-surface px-4 py-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          {showBackButton && (
            <IconButton
              label="Back to chats"
              onClick={onBack}
              icon={<ArrowLeft className="h-5 w-5" />}
            />
          )}
          <motion.div
            layoutId={showBackButton ? undefined : `chat-avatar-${conversationId}`}
            transition={SPRING_SOFT}
            className="shrink-0"
          >
            <Avatar
              name={displayName}
              src={avatarUrl}
              size="md"
              presence={conversationType === 'direct' && isPeerOnline ? 'online' : undefined}
            />
          </motion.div>
          <div className="min-w-0">
            <h2 className="truncate text-[17px] leading-[24px] font-semibold text-ink">
              {displayName}
            </h2>
            <div className="flex items-center gap-1.5 text-[12px] leading-[16px] text-muted">
              <span className="truncate">{statusSubtitle}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex shrink-0 items-center gap-1">
                <Lock className="h-3 w-3 text-success" aria-hidden="true" />
                <span>Private</span>
              </span>
            </div>
          </div>
        </div>

        <IconButton
          label={conversationType === 'group' ? 'Group details' : 'Contact details'}
          onClick={onOpenDetails}
          icon={<Info className="h-5 w-5" />}
        />
      </header>

      {isLocked && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-canvas px-4 py-2.5 sm:px-6">
          <div className="flex items-center gap-2 text-[13px] leading-[18px] text-ink">
            <Lock className="h-4 w-4 text-accent" aria-hidden="true" />
            <span>Enter your chat password to read and send private messages.</span>
          </div>
          <Button size="sm" variant="primary" onClick={onRequirePassword}>
            Enter chat password
          </Button>
        </div>
      )}
    </>
  );
}
