import { MessageSquarePlus, Moon, RefreshCw, Search, Settings, Sun } from 'lucide-react';
import { Link } from 'react-router';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { IconButton } from '@/components/ui/IconButton';
import { Input } from '@/components/ui/Input';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { ChatListRow } from '@/features/chat/components/ChatListRow';
import type { ConversationSummary } from '@/features/chat/types/chatTypes';
import { useAvatarUrl, useMyProfile } from '@/features/profile/hooks/useProfile';
import { useThemeStore } from '@/lib/theme';

export interface ChatSidebarProps {
  conversations: ConversationSummary[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  activeConversationId: string | null;
  isMobileLayout: boolean;
  filter: string;
  onFilterChange: (value: string) => void;
  onSelectConversation: (id: string) => void;
  onStartNewChat: () => void;
}

export function ChatSidebar({
  conversations,
  isLoading,
  isError,
  onRetry,
  activeConversationId,
  isMobileLayout,
  filter,
  onFilterChange,
  onSelectConversation,
  onStartNewChat,
}: ChatSidebarProps) {
  const auth = useAuth();
  const theme = useThemeStore((s) => s.theme);
  const toggleTheme = useThemeStore((s) => s.toggleTheme);
  const profileQuery = useMyProfile(auth.user?.id ?? null);
  const myAvatarUrl = useAvatarUrl(profileQuery.data?.avatar_path);

  const query = filter.trim().toLowerCase();
  const filtered = query
    ? conversations.filter(
        (c) =>
          c.displayName.toLowerCase().includes(query) ||
          (c.otherUsername?.toLowerCase().includes(query) ?? false),
      )
    : conversations;

  return (
    <aside className="flex h-full w-full flex-col bg-surface">
      <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <Link
            to="/settings/profile"
            aria-label="Profile settings"
            className="shrink-0 rounded-full"
          >
            <Avatar
              name={profileQuery.data?.display_name ?? 'Relay'}
              src={myAvatarUrl.data ?? undefined}
              size="md"
            />
          </Link>
          <h1 className="text-[17px] leading-[24px] font-semibold text-ink">Chats</h1>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <IconButton
            label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
            onClick={toggleTheme}
            icon={theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          />
          <Link
            to="/settings/profile"
            aria-label="Settings"
            className="inline-flex h-11 w-11 items-center justify-center rounded-[6px] text-ink hover:bg-surface-subtle"
          >
            <Settings className="h-4 w-4" aria-hidden="true" />
          </Link>
          <IconButton
            label="New chat"
            variant="primary"
            onClick={onStartNewChat}
            icon={<MessageSquarePlus className="h-4 w-4" />}
          />
        </div>
      </div>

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
              title={query ? 'No matching chats' : 'No chats yet'}
              description={
                query
                  ? 'No conversations matched your search.'
                  : 'Say hello to someone to get things started.'
              }
              action={
                !query && isMobileLayout ? (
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
              return (
                <ChatListRow
                  key={chat.conversationId}
                  chat={chat}
                  active={isSelected}
                  shareAvatarLayout={!isSelected || isMobileLayout}
                  onSelect={() => {
                    onSelectConversation(chat.conversationId);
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
