import { useQuery } from '@tanstack/react-query';
import { Check, Search, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { showToast } from '@/components/ui/toastStore';
import type { SearchUserMatch } from '@/features/chat/api/conversationApi';
import { GroupPhotoPicker } from '@/features/chat/components/GroupPhotoPicker';
import { useUserSearch } from '@/features/chat/hooks/useConversations';
import { useCreateGroupMutation } from '@/features/chat/hooks/useGroupMembers';
import { groupTitleSchema } from '@/features/chat/types/chatTypes';
import { fetchPublicKeysForUsers } from '@/features/crypto/api/cryptoApi';
import { useMyProfile } from '@/features/profile/hooks/useProfile';
import type { UnlockedIdentity } from '@/lib/crypto/identity';

export function CreateGroupForm({
  userId,
  identity,
  onRequirePassword,
  onCreated,
}: {
  userId: string;
  identity: UnlockedIdentity | null;
  onRequirePassword: (retry: () => void) => void;
  onCreated: (conversationId: string) => void;
}) {
  const profileQuery = useMyProfile(userId);
  const [title, setTitle] = useState('');
  const [memberQuery, setMemberQuery] = useState('');
  const [selected, setSelected] = useState<SearchUserMatch[]>([]);
  const [photoBlob, setPhotoBlob] = useState<Blob | null>(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [titleError, setTitleError] = useState<string | null>(null);

  const searchQuery = useUserSearch(memberQuery, userId);
  const createMutation = useCreateGroupMutation(userId, identity);

  useEffect(() => {
    return () => {
      if (photoPreviewUrl) URL.revokeObjectURL(photoPreviewUrl);
    };
  }, [photoPreviewUrl]);

  const selectedIds = selected.map((m) => m.id);
  const keyCheckQuery = useQuery({
    queryKey: ['group-draft-keys', selectedIds.join(',')],
    enabled: selectedIds.length > 0,
    queryFn: () => fetchPublicKeysForUsers(selectedIds),
  });

  const pendingPasswordMembers = keyCheckQuery.data
    ? selected.filter((m) => !keyCheckQuery.data.has(m.id))
    : [];

  function toggleMember(match: SearchUserMatch) {
    setSelected((prev) =>
      prev.some((m) => m.id === match.id)
        ? prev.filter((m) => m.id !== match.id)
        : [...prev, match],
    );
  }

  async function handleSubmit() {
    const parsed = groupTitleSchema.safeParse(title);
    if (!parsed.success) {
      setTitleError(parsed.error.issues[0]?.message ?? 'Enter a group name.');
      return;
    }
    if (selected.length === 0) {
      showToast({ title: 'Pick at least one person to add.', tone: 'warning' });
      return;
    }
    if (!identity) {
      onRequirePassword(() => {
        void handleSubmit();
      });
      return;
    }
    setTitleError(null);
    try {
      const conversationId = await createMutation.mutateAsync({
        title: parsed.data,
        memberIds: selected.map((m) => m.id),
        actorName: profileQuery.data?.display_name ?? 'Someone',
        avatarBlob: photoBlob,
      });
      onCreated(conversationId);
    } catch (err: unknown) {
      showToast({
        title: err instanceof Error ? err.message : 'Unable to create group.',
        tone: 'danger',
      });
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <GroupPhotoPicker
          name={title}
          previewUrl={photoPreviewUrl ?? undefined}
          disabled={createMutation.isPending}
          onCropped={(blob, url) => {
            if (photoPreviewUrl) URL.revokeObjectURL(photoPreviewUrl);
            setPhotoBlob(blob);
            setPhotoPreviewUrl(url);
          }}
        />
        <div className="min-w-0 flex-1">
          <Input
            label="Group name"
            placeholder="Weekend trip"
            value={title}
            error={titleError ?? undefined}
            onChange={(e) => {
              setTitle(e.target.value);
              if (titleError) setTitleError(null);
            }}
          />
        </div>
      </div>

      {selected.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {selected.map((member) => (
            <button
              key={member.id}
              type="button"
              onClick={() => {
                toggleMember(member);
              }}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-line bg-canvas px-3 text-[13px] font-medium text-ink hover:bg-surface-subtle"
            >
              <span>{member.displayName}</span>
              <X className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
            </button>
          ))}
        </div>
      )}

      {pendingPasswordMembers.length > 0 && (
        <p className="rounded-[6px] border border-line bg-canvas px-3 py-2 text-[12px] leading-[17px] text-muted">
          {pendingPasswordMembers.map((m) => m.displayName).join(', ')}{' '}
          {pendingPasswordMembers.length === 1 ? "hasn't" : "haven't"} set a chat password yet. They
          will see new messages once they do.
        </p>
      )}

      <Input
        label="Add people"
        placeholder="Search by username"
        leadingIcon={<Search className="h-4 w-4" />}
        value={memberQuery}
        onChange={(e) => {
          setMemberQuery(e.target.value);
        }}
      />

      <div className="flex max-h-44 flex-col gap-1 overflow-y-auto">
        {searchQuery.data?.map((match) => {
          const picked = selected.some((m) => m.id === match.id);
          return (
            <button
              key={match.id}
              type="button"
              onClick={() => {
                toggleMember(match);
              }}
              className="flex min-h-12 w-full items-center gap-3 rounded-[6px] px-2.5 py-1.5 text-left hover:bg-canvas"
            >
              <Avatar name={match.displayName} size="sm" />
              <div className="min-w-0 flex-1">
                <div className="truncate text-[14px] font-medium text-ink">{match.displayName}</div>
                <div className="truncate text-[12px] text-muted">@{match.username}</div>
              </div>
              {picked && <Check className="h-4 w-4 text-accent" aria-hidden="true" />}
            </button>
          );
        })}
      </div>

      <Button
        variant="primary"
        loading={createMutation.isPending}
        disabled={selected.length === 0}
        onClick={() => {
          void handleSubmit();
        }}
      >
        Create group ({String(selected.length)})
      </Button>
    </div>
  );
}
