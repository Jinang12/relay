import { Lock, RefreshCw } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { MessageList } from '@/features/chat/components/MessageList';
import { ReportDialog } from '@/features/chat/components/ReportDialog';
import {
  useStarredMessageIds,
  useToggleStarMutation,
} from '@/features/chat/hooks/useConversationPrefs';
import type {
  DecryptedMessage,
  GroupMemberInfo,
  PendingMessage,
} from '@/features/chat/types/chatTypes';
import { TRANSITION_FADE } from '@/lib/motion';

export interface ChatThreadBodyProps {
  conversationId: string;
  conversationType: 'direct' | 'group';
  members: GroupMemberInfo[];
  isLoading: boolean;
  isError: boolean;
  messages: DecryptedMessage[];
  pendingMessages: PendingMessage[];
  hasMore: boolean;
  loadingMore: boolean;
  isTyping: boolean;
  myUserId: string;
  peerName: string;
  peerAvatarUrl?: string;
  peerLastReadMessageId: number | null;
  themeColors: { background: string; ink: string };
  onRefetch: () => void;
  onLoadMore: () => void;
  onReply: (message: DecryptedMessage) => void;
  onCopy: (message: DecryptedMessage) => void;
  onForward: (message: DecryptedMessage) => void;
  onEdit: (message: DecryptedMessage) => void;
  onDelete: (message: DecryptedMessage) => void;
  onRetryPending: (pending: PendingMessage) => void;
  onCancelPending: (pending: PendingMessage) => void;
  onToggleReaction: (messageId: number, emoji: string, remove: boolean) => void;
}

export function ChatThreadBody(props: ChatThreadBodyProps) {
  const {
    conversationId,
    conversationType,
    isLoading,
    isError,
    messages,
    pendingMessages,
    myUserId,
    peerName,
    onRefetch,
  } = props;
  const starredQuery = useStarredMessageIds(myUserId || null);
  const toggleStar = useToggleStarMutation(myUserId);
  const [reportTarget, setReportTarget] = useState<DecryptedMessage | null>(null);
  const starredMessageIds = useMemo(() => new Set(starredQuery.data ?? []), [starredQuery.data]);

  const stateKey = isLoading
    ? 'loading'
    : isError
      ? 'error'
      : messages.length === 0 && pendingMessages.length === 0
        ? 'empty'
        : 'ready';

  return (
    <>
      <AnimatePresence mode="wait" initial={false}>
        {stateKey === 'loading' ? (
          <motion.div
            key="thread-loading"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={TRANSITION_FADE}
            className="flex flex-1 flex-col justify-end gap-3 p-6"
          >
            <Skeleton className="h-12 w-2/3 rounded-[18px]" />
            <Skeleton className="ml-auto h-12 w-1/2 rounded-[18px]" />
            <Skeleton className="h-14 w-3/4 rounded-[18px]" />
          </motion.div>
        ) : stateKey === 'error' ? (
          <motion.div
            key="thread-error"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={TRANSITION_FADE}
            className="flex flex-1 items-center justify-center p-6"
          >
            <EmptyState
              icon={<RefreshCw className="h-5 w-5" />}
              title="Could not load messages"
              description="Check your connection and retry."
              action={
                <Button variant="primary" onClick={onRefetch}>
                  Retry
                </Button>
              }
            />
          </motion.div>
        ) : stateKey === 'empty' ? (
          <motion.div
            key="thread-empty"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={TRANSITION_FADE}
            className="flex flex-1 items-center justify-center p-6"
          >
            <EmptyState
              icon={<Lock className="h-5 w-5" />}
              title={
                conversationType === 'group' ? `Welcome to ${peerName}` : `Say hi to ${peerName}`
              }
              description={
                conversationType === 'group'
                  ? 'Messages are private between group members.'
                  : 'Messages are private between you and your contact.'
              }
            />
          </motion.div>
        ) : (
          <motion.div
            key="thread-ready"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={TRANSITION_FADE}
            className="flex min-h-0 flex-1 flex-col"
          >
            <MessageList
              {...props}
              starredMessageIds={starredMessageIds}
              onToggleStar={(msg) => {
                toggleStar.mutate({
                  messageId: msg.id,
                  star: !starredMessageIds.has(msg.id),
                });
              }}
              onReport={setReportTarget}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <ReportDialog
        open={Boolean(reportTarget)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setReportTarget(null);
        }}
        userId={myUserId}
        targetLabel="this message"
        reportedUserId={reportTarget?.senderId ?? null}
        conversationId={conversationId}
        messageId={reportTarget?.id ?? null}
      />
    </>
  );
}
