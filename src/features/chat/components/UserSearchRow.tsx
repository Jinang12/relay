import { Avatar } from '@/components/ui/Avatar';
import { useAvatarUrl } from '@/features/profile/hooks/useProfile';

export function UserSearchRow({
  user,
  actionLabel = 'Chat',
  loading,
  onSelect,
}: {
  user: { id: string; username: string; displayName: string; avatarPath: string | null };
  actionLabel?: string;
  loading: boolean;
  onSelect: () => void;
}) {
  const avatarUrl = useAvatarUrl(user.avatarPath);

  return (
    <button
      type="button"
      disabled={loading}
      onClick={onSelect}
      className="flex min-h-14 w-full items-center gap-3 rounded-[6px] border border-transparent px-3 py-2 text-left hover:border-line hover:bg-canvas disabled:opacity-60"
    >
      <Avatar name={user.displayName} src={avatarUrl.data ?? undefined} size="md" />
      <div className="min-w-0 flex-1">
        <div className="truncate text-[15px] leading-[22px] font-medium text-ink">
          {user.displayName}
        </div>
        <div className="truncate text-[13px] leading-[18px] text-muted">@{user.username}</div>
      </div>
      <span className="text-[13px] leading-[18px] font-medium text-accent">{actionLabel}</span>
    </button>
  );
}
