import { Archive, MessageSquarePlus, RefreshCw, Search } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { ChatListRow } from '@/features/chat/components/ChatListRow';
import { ChatSidebarHeader } from '@/features/chat/components/ChatSidebarHeader';
import { useConversationPrefsMutations } from '@/features/chat/hooks/useConversationPrefs';
import { type ConversationSummary, isConversationMuted } from '@/features/chat/types/chatTypes';

export interface ChatSidebarProps {
  conversations: ConversationSummary[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  activeConversationId: string | null;
  isMobileLayout: boolean;
  filter: string;
  showArchived: boolean;
  onToggleArchived: () => void;
  onFilterChange: (value: string) => void;
  onSelectConversation: (id: string) => void;
  onStartNewChat: () => void;
  onOpenCommandPalette: () => void;
  onOpenStarred: () => void;
}

export function ChatSidebar({
  conversations,
  isLoading,
  isError,
  onRetry,
  activeConversationId,
  isMobileLayout,
  filter,
  showArchived,
  onToggleArchived,
  onFilterChange,
  onSelectConversation,
  onStartNewChat,
  onOpenCommandPalette,
  onOpenStarred,
}: ChatSidebarProps) {
  const auth = useAuth();
  const userId = auth.user?.id ?? '';
  const prefs = useConversationPrefsMutations(userId);

  const archivedCount = conversations.filter((c) => Boolean(c.archivedAt)).length;
  const visibleByArchive = showArchived
    ? conversations.filter((c) => Boolean(c.archivedAt))
    : conversations.filter((c) => !c.archivedAt);

  const query = filter.trim().toLowerCase();
  const filtered = query
    ? conversations.filter(
        (c) =>
          c.displayName.toLowerCase().includes(query) ||
          (c.otherUsername?.toLowerCase().includes(query) ?? false),
      )
    : visibleByArchive;

  return (
    <aside className="flex h-full w-full flex-col bg-surface">
      <ChatSidebarHeader
        userId={userId}
        onOpenCommandPalette={onOpenCommandPalette}
        onOpenStarred={onOpenStarred}
        onStartNewChat={onStartNewChat}
      />

      <div className="border-b border-line px-3 py-2.5">
        <Input
          placeholder="Search chats"
          aria-label="Search chats"
          leadingIcon={<Search className="h-4 w-4" />}
          value={filter}
          onChange={(e) => {
            onFilterChange(e.target.value);
          }}
        />
      </div>

      {(archivedCount > 0 || showArchived) && !query && (
        <button
          type="button"
          onClick={onToggleArchived}
          className="flex min-h-11 items-center justify-between border-b border-line bg-canvas px-4 text-[13px] font-medium text-ink hover:bg-surface-subtle"
        >
          <span className="flex items-center gap-2">
            <Archive className="h-4 w-4 text-muted" aria-hidden="true" />
            <span>{showArchived ? 'Back to active chats' : 'Archived chats'}</span>
          </span>
          {!showArchived && (
            <span className="font-mono text-[12px] text-muted">{archivedCount}</span>
          )}
        </button>
      )}

      <div className="flex-1 overflow-y-auto px-2 py-2">
        {isLoading ? (
          <div className="flex flex-col gap-2 p-2">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
          </div>
        ) : isError ? (
          <div className="p-2">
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
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-2">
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
          </div>
        ) : (
          <div className="flex flex-col gap-1">
            {filtered.map((chat) => {
              const isSelected = chat.conversationId === activeConversationId;
              const muted = isConversationMuted(chat.mutedUntil);
              return (
                <ChatListRow
                  key={chat.conversationId}
                  chat={chat}
                  active={isSelected}
                  shareAvatarLayout={!isSelected || isMobileLayout}
                  onSelect={() => {
                    onSelectConversation(chat.conversationId);
                  }}
                  onTogglePin={() => {
                    prefs.togglePin.mutate({
                      conversationId: chat.conversationId,
                      pinned: !chat.pinnedAt,
                    });
                  }}
                  onToggleMute={() => {
                    prefs.setMute.mutate({
                      conversationId: chat.conversationId,
                      mutedUntil: muted ? null : '2099-01-01T00:00:00.000Z',
                    });
                  }}
                  onToggleArchive={() => {
                    prefs.toggleArchive.mutate({
                      conversationId: chat.conversationId,
                      archived: !chat.archivedAt,
                    });
                  }}
                />
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
}
