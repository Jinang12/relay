import { MessageSquarePlus, RefreshCw } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { ChatListRow } from '@/features/chat/components/ChatListRow';
import { type ConversationSummary, isConversationMuted } from '@/features/chat/types/chatTypes';
import { TRANSITION_FADE } from '@/lib/motion';

export function ChatSidebarContent({
  conversations,
  isLoading,
  isError,
  query,
  showArchived,
  activeConversationId,
  isMobileLayout,
  onRetry,
  onSelectConversation,
  onStartNewChat,
  onTogglePin,
  onToggleMute,
  onToggleArchive,
}: {
  conversations: ConversationSummary[];
  isLoading: boolean;
  isError: boolean;
  query: string;
  showArchived: boolean;
  activeConversationId: string | null;
  isMobileLayout: boolean;
  onRetry: () => void;
  onSelectConversation: (id: string) => void;
  onStartNewChat: () => void;
  onTogglePin: (conversationId: string, pinned: boolean) => void;
  onToggleMute: (conversationId: string, mutedUntil: string | null) => void;
  onToggleArchive: (conversationId: string, archived: boolean) => void;
}) {
  const listStateKey = isLoading
    ? 'loading'
    : isError
      ? 'error'
      : conversations.length === 0
        ? 'empty'
        : 'rows';

  return (
    <div className="flex-1 overflow-y-auto px-2.5 py-2.5">
      <AnimatePresence mode="wait" initial={false}>
        {listStateKey === 'loading' ? (
          <motion.div
            key="loading"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={TRANSITION_FADE}
            className="flex flex-col gap-2.5 p-1.5"
          >
            <Skeleton className="h-[72px] w-full rounded-[10px]" />
            <Skeleton className="h-[72px] w-full rounded-[10px]" />
            <Skeleton className="h-[72px] w-full rounded-[10px]" />
          </motion.div>
        ) : listStateKey === 'error' ? (
          <motion.div
            key="error"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={TRANSITION_FADE}
            className="p-2"
          >
            <EmptyState
              icon={<RefreshCw className="h-5 w-5" />}
              title="Could not load chats"
              description="Check your connection and try again."
              action={
                <Button size="sm" variant="primary" onClick={onRetry}>
                  Retry
                </Button>
              }
            />
          </motion.div>
        ) : listStateKey === 'empty' ? (
          <motion.div
            key="empty"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={TRANSITION_FADE}
            className="p-2"
          >
            <EmptyState
              icon={<MessageSquarePlus className="h-5 w-5" />}
              title={
                query ? 'No matching chats' : showArchived ? 'No archived chats' : 'No chats yet'
              }
              description={
                query
                  ? 'No conversations matched your search.'
                  : showArchived
                    ? 'Archived conversations appear here.'
                    : 'Say hello to someone to get things started.'
              }
              action={
                !query && !showArchived && isMobileLayout ? (
                  <Button variant="primary" onClick={onStartNewChat}>
                    Start a chat
                  </Button>
                ) : undefined
              }
            />
          </motion.div>
        ) : (
          <motion.div
            key="rows"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={TRANSITION_FADE}
            className="flex flex-col gap-1"
          >
            {conversations.map((chat, index) => {
              const isSelected = chat.conversationId === activeConversationId;
              const muted = isConversationMuted(chat.mutedUntil);
              return (
                <ChatListRow
                  key={chat.conversationId}
                  chat={chat}
                  index={index}
                  animateMount
                  active={isSelected}
                  shareAvatarLayout={!isSelected && !isMobileLayout}
                  onSelect={() => {
                    onSelectConversation(chat.conversationId);
                  }}
                  onTogglePin={() => {
                    onTogglePin(chat.conversationId, !chat.pinnedAt);
                  }}
                  onToggleMute={() => {
                    onToggleMute(chat.conversationId, muted ? null : '2099-01-01T00:00:00.000Z');
                  }}
                  onToggleArchive={() => {
                    onToggleArchive(chat.conversationId, !chat.archivedAt);
                  }}
                />
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
