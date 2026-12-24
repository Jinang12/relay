import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import type { GroupMemberInfo } from '@/features/chat/types/chatTypes';

export function GroupDetailsDialogs({
  transferTarget,
  confirmLeaveOpen,
  transferPending,
  leavePending,
  onCloseTransfer,
  onConfirmTransfer,
  onCloseLeave,
  onConfirmLeave,
}: {
  transferTarget: GroupMemberInfo | null;
  confirmLeaveOpen: boolean;
  transferPending: boolean;
  leavePending: boolean;
  onCloseTransfer: () => void;
  onConfirmTransfer: (target: GroupMemberInfo) => void;
  onCloseLeave: () => void;
  onConfirmLeave: () => void;
}) {
  return (
    <>
      <Dialog
        open={Boolean(transferTarget)}
        onOpenChange={(open) => {
          if (!open) onCloseTransfer();
        }}
        title="Transfer ownership"
        description={
          transferTarget
            ? `Make ${transferTarget.displayName} the group owner? You will stay an admin.`
            : undefined
        }
        footer={
          <>
            <Button variant="ghost" onClick={onCloseTransfer}>
              Cancel
            </Button>
            <Button
              variant="primary"
              loading={transferPending}
              onClick={() => {
                if (transferTarget) onConfirmTransfer(transferTarget);
              }}
            >
              Transfer
            </Button>
          </>
        }
      >
        <div />
      </Dialog>

      <Dialog
        open={confirmLeaveOpen}
        onOpenChange={(open) => {
          if (!open) onCloseLeave();
        }}
        title="Leave group?"
        description="You will no longer see new messages or updates from this group."
        footer={
          <>
            <Button variant="ghost" onClick={onCloseLeave}>
              Cancel
            </Button>
            <Button variant="danger" loading={leavePending} onClick={onConfirmLeave}>
              Leave
            </Button>
          </>
        }
      >
        <div />
      </Dialog>
    </>
  );
}
