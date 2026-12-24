import { UserPlus } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { Button } from '@/components/ui/Button';
import { GroupMemberRow } from '@/features/chat/components/GroupMemberRow';
import type { GroupMemberInfo, GroupRole } from '@/features/chat/types/chatTypes';
import { SPRING_SNAPPY } from '@/lib/motion';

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
        <AnimatePresence initial={false}>
          {members.map((member) => (
            <motion.div
              key={member.userId}
              layout="position"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, x: -16 }}
              transition={SPRING_SNAPPY}
            >
              <GroupMemberRow
                member={member}
                isSelf={member.userId === myUserId}
                myRole={myRole}
                latestMessageId={latestMessageId}
                disabled={busy}
                onSetRole={onSetRole}
                onTransferOwnership={onTransferOwnership}
                onRemove={onRemove}
              />
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
