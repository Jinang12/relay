import { Archive, Search } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { ChatSidebarContent } from '@/features/chat/components/ChatSidebarContent';
import { ChatSidebarHeader } from '@/features/chat/components/ChatSidebarHeader';
import { useConversationPrefsMutations } from '@/features/chat/hooks/useConversationPrefs';
import type { ConversationSummary } from '@/features/chat/types/chatTypes';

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
        isMobileLayout={isMobileLayout}
        showArchived={showArchived}
        onOpenCommandPalette={onOpenCommandPalette}
        onOpenStarred={onOpenStarred}
        onStartNewChat={onStartNewChat}
      />

      <div className="border-b border-line px-3.5 pb-3 pt-1">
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

      <ChatSidebarContent
        conversations={filtered}
        isLoading={isLoading}
        isError={isError}
        query={query}
        showArchived={showArchived}
        activeConversationId={activeConversationId}
        isMobileLayout={isMobileLayout}
        onRetry={onRetry}
        onSelectConversation={onSelectConversation}
        onStartNewChat={onStartNewChat}
        onTogglePin={(conversationId, pinned) => {
          prefs.togglePin.mutate({ conversationId, pinned });
        }}
        onToggleMute={(conversationId, mutedUntil) => {
          prefs.setMute.mutate({ conversationId, mutedUntil });
        }}
        onToggleArchive={(conversationId, archived) => {
          prefs.toggleArchive.mutate({ conversationId, archived });
        }}
      />
    </aside>
  );
}
