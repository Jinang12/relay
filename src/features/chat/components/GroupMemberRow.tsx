import { Crown, MoreVertical, Shield, ShieldOff, UserMinus } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Dropdown, type DropdownItem } from '@/components/ui/Dropdown';
import { IconButton } from '@/components/ui/IconButton';
import {
  type GroupMemberInfo,
  type GroupRole,
  isUserRecentlyActive,
} from '@/features/chat/types/chatTypes';
import { useAvatarUrl } from '@/features/profile/hooks/useProfile';

export function GroupMemberRow({
  member,
  isSelf,
  myRole,
  latestMessageId,
  disabled,
  onSetRole,
  onTransferOwnership,
  onRemove,
}: {
  member: GroupMemberInfo;
  isSelf: boolean;
  myRole: GroupRole;
  latestMessageId: number | null;
  disabled: boolean;
  onSetRole: (member: GroupMemberInfo, nextRole: 'admin' | 'member') => void;
  onTransferOwnership: (member: GroupMemberInfo) => void;
  onRemove: (member: GroupMemberInfo) => void;
}) {
  const avatarUrl = useAvatarUrl(member.avatarPath);
  const isOnline = isUserRecentlyActive(member.lastSeenAt);
  const isCaughtUp = latestMessageId !== null && (member.lastReadMessageId ?? 0) >= latestMessageId;

  const actions: DropdownItem[] = [];
  if (!isSelf && myRole === 'owner') {
    actions.push({
      id: 'role',
      label: member.role === 'admin' ? 'Remove admin' : 'Make admin',
      icon:
        member.role === 'admin' ? (
          <ShieldOff className="h-4 w-4" />
        ) : (
          <Shield className="h-4 w-4" />
        ),
      disabled,
      onSelect: () => {
        onSetRole(member, member.role === 'admin' ? 'member' : 'admin');
      },
    });
    actions.push({
      id: 'transfer',
      label: 'Transfer ownership',
      icon: <Crown className="h-4 w-4" />,
      disabled,
      onSelect: () => {
        onTransferOwnership(member);
      },
    });
  }
  if (
    !isSelf &&
    ((myRole === 'owner' && member.role !== 'owner') ||
      (myRole === 'admin' && member.role === 'member'))
  ) {
    actions.push({
      id: 'remove',
      label: 'Remove from group',
      icon: <UserMinus className="h-4 w-4" />,
      danger: true,
      disabled,
      onSelect: () => {
        onRemove(member);
      },
    });
  }

  return (
    <div className="flex items-center gap-2.5 rounded-[6px] px-2 py-2 hover:bg-canvas">
      <Avatar
        name={member.displayName}
        src={avatarUrl.data ?? undefined}
        size="sm"
        presence={isOnline ? 'online' : undefined}
      />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span className="truncate text-[14px] font-medium text-ink">
            {member.displayName}
            {isSelf ? ' (You)' : ''}
          </span>
          {member.role !== 'member' && (
            <Badge variant={member.role === 'owner' ? 'accent' : 'neutral'}>
              {member.role === 'owner' ? 'Owner' : 'Admin'}
            </Badge>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-1.5 text-[12px] text-muted">
          <span className="truncate">@{member.username}</span>
          {!member.hasPublicKey && <span className="text-warning">· No chat password yet</span>}
          {!isSelf && isCaughtUp && <span>· Read</span>}
        </div>
      </div>

      {actions.length > 0 && (
        <Dropdown
          items={actions}
          trigger={
            <IconButton
              label={`Manage ${member.displayName}`}
              icon={<MoreVertical className="h-4 w-4" />}
            />
          }
        />
      )}
    </div>
  );
}
