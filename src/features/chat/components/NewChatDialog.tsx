import { MessageSquarePlus, RefreshCw, Search, Users } from 'lucide-react';
import { motion } from 'motion/react';
import { useState } from 'react';
import { listRowTransition } from '@/lib/motion';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import { Skeleton } from '@/components/ui/Skeleton';
import { showToast } from '@/components/ui/toastStore';
import { CreateGroupForm } from '@/features/chat/components/CreateGroupForm';
import { UserSearchRow } from '@/features/chat/components/UserSearchRow';
import { useStartDirectChatMutation, useUserSearch } from '@/features/chat/hooks/useConversations';
import type { UnlockedIdentity } from '@/lib/crypto/identity';
import { useOnlineStatus } from '@/lib/online';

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
  const [mode, setMode] = useState<'direct' | 'group'>('direct');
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
        if (!next) {
          setQuery('');
          setMode('direct');
        }
        onOpenChange(next);
      }}
      title={mode === 'group' ? 'New group' : 'Start a chat'}
      description={
        mode === 'group'
          ? 'Create a private group chat with a name, photo, and members.'
          : 'Find someone by username to message privately.'
      }
    >
      <div className="flex flex-col gap-3">
        <div role="tablist" className="grid grid-cols-2 gap-1 rounded-[6px] bg-canvas p-1">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'direct'}
            onClick={() => {
              setMode('direct');
            }}
            className={`min-h-10 rounded-[4px] text-[13px] font-medium ${
              mode === 'direct' ? 'bg-surface text-ink shadow-xs' : 'text-muted hover:text-ink'
            }`}
          >
            Direct message
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'group'}
            onClick={() => {
              setMode('group');
            }}
            className={`min-h-10 rounded-[4px] text-[13px] font-medium ${
              mode === 'group' ? 'bg-surface text-ink shadow-xs' : 'text-muted hover:text-ink'
            }`}
          >
            New group
          </button>
        </div>

        {mode === 'group' ? (
          <CreateGroupForm
            userId={userId}
            identity={identity}
            onRequirePassword={onRequirePassword}
            onCreated={(conversationId) => {
              setMode('direct');
              onOpenChange(false);
              onCreated(conversationId);
            }}
          />
        ) : (
          <>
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
                searchQuery.data?.map((match, index) => (
                  <motion.div
                    key={match.id}
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={listRowTransition(index)}
                  >
                    <UserSearchRow
                      user={match}
                      loading={startMutation.isPending}
                      onSelect={() => {
                        void handleStart(match.id);
                      }}
                    />
                  </motion.div>
                ))
              )}
            </div>
          </>
        )}
      </div>
    </Dialog>
  );
}
