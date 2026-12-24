import { useState } from 'react';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { showToast } from '@/components/ui/toastStore';
import { GroupPhotoPicker } from '@/features/chat/components/GroupPhotoPicker';
import type { ConversationSummary } from '@/features/chat/types/chatTypes';
import { useAvatarUrl } from '@/features/profile/hooks/useProfile';

export function GroupDetailsHeader({
  chat,
  memberCount,
  canManage,
  updating,
  onSaveProfile,
}: {
  chat: ConversationSummary;
  memberCount: number;
  canManage: boolean;
  updating: boolean;
  onSaveProfile: (input: { title: string; avatarBlob?: Blob | null }) => Promise<void>;
}) {
  const avatarUrl = useAvatarUrl(chat.avatarPath);
  const [titleInput, setTitleInput] = useState(chat.displayName);

  return (
    <div className="flex flex-col items-center gap-2 border-b border-line pb-5 text-center">
      {canManage ? (
        <GroupPhotoPicker
          name={chat.displayName}
          previewUrl={avatarUrl.data ?? undefined}
          disabled={updating}
          onCropped={(blob) => {
            void onSaveProfile({ title: chat.displayName, avatarBlob: blob })
              .then(() => showToast({ title: 'Group photo updated', tone: 'success' }))
              .catch((err: unknown) => {
                showToast({
                  title: err instanceof Error ? err.message : 'Photo update failed.',
                  tone: 'danger',
                });
              });
          }}
        />
      ) : (
        <Avatar name={chat.displayName} src={avatarUrl.data ?? undefined} size="lg" />
      )}

      {canManage ? (
        <div className="mt-1 flex w-full items-end gap-2">
          <Input
            label="Group name"
            value={titleInput}
            onChange={(e) => {
              setTitleInput(e.target.value);
            }}
          />
          {titleInput.trim() && titleInput.trim() !== chat.displayName && (
            <Button
              size="sm"
              variant="primary"
              loading={updating}
              onClick={() => {
                void onSaveProfile({ title: titleInput })
                  .then(() => showToast({ title: 'Group name updated', tone: 'success' }))
                  .catch((err: unknown) => {
                    showToast({
                      title: err instanceof Error ? err.message : 'Unable to update group.',
                      tone: 'danger',
                    });
                  });
              }}
            >
              Save
            </Button>
          )}
        </div>
      ) : (
        <h3 className="text-[17px] leading-[24px] font-semibold text-ink">{chat.displayName}</h3>
      )}
      <p className="text-[12px] text-muted">{String(memberCount)} members</p>
    </div>
  );
}
