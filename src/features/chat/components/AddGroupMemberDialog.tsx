import { Search, Users } from 'lucide-react';
import { useState } from 'react';
import { Dialog } from '@/components/ui/Dialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import { UserSearchRow } from '@/features/chat/components/UserSearchRow';
import { useUserSearch } from '@/features/chat/hooks/useConversations';

export function AddGroupMemberDialog({
  open,
  onOpenChange,
  myUserId,
  existingMemberIds,
  loading,
  onSelectUser,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  myUserId: string;
  existingMemberIds: Set<string>;
  loading: boolean;
  onSelectUser: (user: { id: string; displayName: string }) => void;
}) {
  const [query, setQuery] = useState('');
  const searchQuery = useUserSearch(query, myUserId);
  const candidates = (searchQuery.data ?? []).filter((u) => !existingMemberIds.has(u.id));

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) setQuery('');
        onOpenChange(next);
      }}
      title="Add member"
      description="Search for someone to invite into this group."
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
        <div className="flex max-h-64 flex-col gap-1 overflow-y-auto">
          {!query.trim() ? (
            <EmptyState
              icon={<Users className="h-5 w-5" />}
              title="Invite to group"
              description="New members can read messages sent after they join."
            />
          ) : candidates.length === 0 && !searchQuery.isLoading ? (
            <EmptyState
              icon={<Search className="h-5 w-5" />}
              title="No matching people"
              description="Everyone matching is already in this group or not found."
            />
          ) : (
            candidates.map((user) => (
              <UserSearchRow
                key={user.id}
                user={user}
                actionLabel="Add"
                loading={loading}
                onSelect={() => {
                  setQuery('');
                  onSelectUser({ id: user.id, displayName: user.displayName });
                }}
              />
            ))
          )}
        </div>
      </div>
    </Dialog>
  );
}
