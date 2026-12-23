import { MessageSquarePlus, RefreshCw, Search, Users } from 'lucide-react';
import { useState } from 'react';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import { Skeleton } from '@/components/ui/Skeleton';
import { showToast } from '@/components/ui/toastStore';
import { useStartDirectChatMutation, useUserSearch } from '@/features/chat/hooks/useConversations';
import { useAvatarUrl } from '@/features/profile/hooks/useProfile';
import type { UnlockedIdentity } from '@/lib/crypto/identity';
import { useOnlineStatus } from '@/lib/online';

function UserSearchRow({
  user,
  loading,
  onSelect,
}: {
  user: { id: string; username: string; displayName: string; avatarPath: string | null };
  loading: boolean;
  onSelect: () => void;
}) {
  const avatarUrl = useAvatarUrl(user.avatarPath);

  return (
    <button
      type="button"
      disabled={loading}
      onClick={onSelect}
      className="flex min-h-14 w-full items-center gap-3 rounded-[6px] border border-transparent px-3 py-2 text-left transition-colors hover:border-line hover:bg-canvas disabled:opacity-60"
    >
      <Avatar name={user.displayName} src={avatarUrl.data ?? undefined} size="md" />
      <div className="min-w-0 flex-1">
        <div className="truncate text-[15px] leading-[22px] font-medium text-ink">
          {user.displayName}
        </div>
        <div className="truncate text-[13px] leading-[18px] text-muted">@{user.username}</div>
      </div>
      <span className="text-[13px] leading-[18px] font-medium text-accent">Chat</span>
    </button>
  );
}

export interface NewChatDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId: string;
  identity: UnlockedIdentity | null;
  onRequirePassword: (retry: () => void) => void;
  onCreated: (conversationId: string) => void;
}

export function NewChatDialog({
  open,
  onOpenChange,
  userId,
  identity,
  onRequirePassword,
  onCreated,
}: NewChatDialogProps) {
  const isOnline = useOnlineStatus();
  const [query, setQuery] = useState('');
  const searchQuery = useUserSearch(query, userId);
  const startMutation = useStartDirectChatMutation(userId, identity);

  async function handleStart(otherUserId: string) {
    if (!identity) {
      onRequirePassword(() => {
        void handleStart(otherUserId);
      });
      return;
    }
    try {
      const conversationId = await startMutation.mutateAsync(otherUserId);
      setQuery('');
      onOpenChange(false);
      onCreated(conversationId);
    } catch (err: unknown) {
      showToast({
        title: err instanceof Error ? err.message : 'Unable to start chat.',
        tone: 'danger',
      });
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) setQuery('');
        onOpenChange(next);
      }}
      title="Start a chat"
      description="Find someone by username to message privately."
    >
      <div className="flex flex-col gap-3">
        <Input
          label="Search username"
          placeholder="Type a name or @username"
          leadingIcon={<Search className="h-4 w-4" />}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
          }}
        />

        {!isOnline && (
          <p className="text-[13px] leading-[18px] text-warning">
            You are offline. Connect to search contacts.
          </p>
        )}

        <div className="flex max-h-72 flex-col gap-1 overflow-y-auto">
          {!query.trim() ? (
            <EmptyState
              icon={<Users className="h-5 w-5" />}
              title="Find someone on Relay"
              description="Type their username above to open a private conversation."
            />
          ) : searchQuery.isLoading ? (
            <div className="flex flex-col gap-2 py-2">
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
            </div>
          ) : searchQuery.isError ? (
            <EmptyState
              icon={<MessageSquarePlus className="h-5 w-5" />}
              title="Search unavailable"
              description="Could not look up users right now."
              action={
                <Button
                  size="sm"
                  variant="secondary"
                  icon={<RefreshCw className="h-4 w-4" />}
                  onClick={() => {
                    void searchQuery.refetch();
                  }}
                >
                  Retry
                </Button>
              }
            />
          ) : (searchQuery.data?.length ?? 0) === 0 ? (
            <EmptyState
              icon={<Search className="h-5 w-5" />}
              title="No matching people"
              description="Try another handle spelling."
            />
          ) : (
            searchQuery.data?.map((match) => (
              <UserSearchRow
                key={match.id}
                user={match}
                loading={startMutation.isPending}
                onSelect={() => {
                  void handleStart(match.id);
                }}
              />
            ))
          )}
        </div>
      </div>
    </Dialog>
  );
}
