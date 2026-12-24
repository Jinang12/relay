import { UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { GroupMemberRow } from '@/features/chat/components/GroupMemberRow';
import type { GroupMemberInfo, GroupRole } from '@/features/chat/types/chatTypes';

export function GroupMembersSection({
  members,
  myUserId,
  myRole,
  canManage,
  latestMessageId,
  busy,
  onOpenAdd,
  onSetRole,
  onTransferOwnership,
  onRemove,
}: {
  members: GroupMemberInfo[];
  myUserId: string;
  myRole: GroupRole;
  canManage: boolean;
  latestMessageId: number | null;
  busy: boolean;
  onOpenAdd: () => void;
  onSetRole: (member: GroupMemberInfo, role: 'admin' | 'member') => void;
  onTransferOwnership: (member: GroupMemberInfo) => void;
  onRemove: (member: GroupMemberInfo) => void;
}) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <span className="text-[13px] font-medium text-ink">Members</span>
        {canManage && (
          <Button
            size="sm"
            variant="secondary"
            icon={<UserPlus className="h-4 w-4" />}
            onClick={onOpenAdd}
          >
            Add
          </Button>
        )}
      </div>
      <div className="flex flex-col">
        {members.map((member) => (
          <GroupMemberRow
            key={member.userId}
            member={member}
            isSelf={member.userId === myUserId}
            myRole={myRole}
            latestMessageId={latestMessageId}
            disabled={busy}
            onSetRole={onSetRole}
            onTransferOwnership={onTransferOwnership}
            onRemove={onRemove}
          />
        ))}
      </div>
    </div>
  );
}
