import { Lock, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { MessageList } from '@/features/chat/components/MessageList';
import type {
  DecryptedMessage,
  GroupMemberInfo,
  PendingMessage,
} from '@/features/chat/types/chatTypes';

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

export function ChatThreadBody({
  conversationId,
  conversationType,
  members,
  isLoading,
  isError,
  messages,
  pendingMessages,
  hasMore,
  loadingMore,
  isTyping,
  myUserId,
  peerName,
  peerAvatarUrl,
  peerLastReadMessageId,
  themeColors,
  onRefetch,
  onLoadMore,
  onReply,
  onCopy,
  onForward,
  onEdit,
  onDelete,
  onRetryPending,
  onCancelPending,
  onToggleReaction,
}: ChatThreadBodyProps) {
  if (isLoading) {
    return (
      <div className="flex flex-1 flex-col justify-end gap-3 p-5">
        <Skeleton className="h-12 w-2/3 rounded-[16px]" />
        <Skeleton className="ml-auto h-12 w-1/2 rounded-[16px]" />
        <Skeleton className="h-14 w-3/4 rounded-[16px]" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex flex-1 items-center justify-center p-4">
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
      </div>
    );
  }

  if (messages.length === 0 && pendingMessages.length === 0) {
    return (
      <div className="flex flex-1 items-center justify-center p-6">
        <EmptyState
          icon={<Lock className="h-5 w-5" />}
          title={conversationType === 'group' ? `Welcome to ${peerName}` : `Say hi to ${peerName}`}
          description={
            conversationType === 'group'
              ? 'Messages are private between group members.'
              : 'Messages are private between you and your contact.'
          }
        />
      </div>
    );
  }

  return (
    <MessageList
      conversationId={conversationId}
      conversationType={conversationType}
      members={members}
      messages={messages}
      pendingMessages={pendingMessages}
      hasMore={hasMore}
      loadingMore={loadingMore}
      isTyping={isTyping}
      myUserId={myUserId}
      peerName={peerName}
      peerAvatarUrl={peerAvatarUrl}
      peerLastReadMessageId={peerLastReadMessageId}
      themeColors={themeColors}
      onLoadMore={onLoadMore}
      onReply={onReply}
      onCopy={onCopy}
      onForward={onForward}
      onEdit={onEdit}
      onDelete={onDelete}
      onRetryPending={onRetryPending}
      onCancelPending={onCancelPending}
      onToggleReaction={onToggleReaction}
    />
  );
}
