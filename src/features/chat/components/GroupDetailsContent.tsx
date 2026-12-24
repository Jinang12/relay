import { useState } from 'react';
import { showToast } from '@/components/ui/toastStore';
import { AddGroupMemberDialog } from '@/features/chat/components/AddGroupMemberDialog';
import { GroupDetailsDialogs } from '@/features/chat/components/GroupDetailsDialogs';
import { GroupDetailsFooter } from '@/features/chat/components/GroupDetailsFooter';
import { GroupDetailsHeader } from '@/features/chat/components/GroupDetailsHeader';
import { GroupMembersSection } from '@/features/chat/components/GroupMembersSection';
import { useUpdateChatThemeMutation } from '@/features/chat/hooks/useConversations';
import { useGroupAdminMutations, useGroupMembers } from '@/features/chat/hooks/useGroupMembers';
import type { ConversationSummary, GroupMemberInfo } from '@/features/chat/types/chatTypes';
import { useMyProfile } from '@/features/profile/hooks/useProfile';
import type { UnlockedIdentity } from '@/lib/crypto/identity';

export function GroupDetailsContent({
  chat,
  myUserId,
  myIdentity,
  onRequirePassword,
  onLeftGroup,
}: {
  chat: ConversationSummary;
  myUserId: string;
  myIdentity: UnlockedIdentity | null;
  onRequirePassword: () => void;
  onLeftGroup: () => void;
}) {
  const profileQuery = useMyProfile(myUserId);
  const membersQuery = useGroupMembers(chat.conversationId, true);
  const mutations = useGroupAdminMutations(chat.conversationId, myUserId, myIdentity);
  const updateThemeMutation = useUpdateChatThemeMutation(myUserId);

  const [addOpen, setAddOpen] = useState(false);
  const [confirmLeaveOpen, setConfirmLeaveOpen] = useState(false);
  const [transferTarget, setTransferTarget] = useState<GroupMemberInfo | null>(null);

  const members = membersQuery.data ?? [];
  const actorName = profileQuery.data?.display_name ?? 'Someone';
  const canManage = chat.myRole === 'owner' || chat.myRole === 'admin';
  const missingPasswordMembers = members.filter((m) => !m.hasPublicKey);
  const mustTransferBeforeLeave = chat.myRole === 'owner' && members.length > 1;
  const existingIds = new Set(members.map((m) => m.userId));

  function runAction(task: Promise<unknown>, successTitle: string | null, errorTitle: string) {
    void task
      .then(() => {
        if (successTitle) showToast({ title: successTitle, tone: 'success' });
      })
      .catch((err: unknown) => {
        showToast({ title: err instanceof Error ? err.message : errorTitle, tone: 'danger' });
      });
  }

  return (
    <div className="flex flex-col gap-5 p-4 sm:p-5">
      <GroupDetailsHeader
        key={chat.conversationId}
        chat={chat}
        memberCount={members.length}
        canManage={canManage}
        updating={mutations.updateProfile.isPending}
        onSaveProfile={(input) => mutations.updateProfile.mutateAsync({ ...input, actorName })}
      />

      {missingPasswordMembers.length > 0 && (
        <div className="rounded-[6px] border border-line bg-canvas p-3 text-[12px] leading-[17px] text-muted">
          Waiting for {missingPasswordMembers.map((m) => m.displayName).join(', ')} to set a chat
          password. New messages will become readable to them once they do.
        </div>
      )}

      <GroupMembersSection
        members={members}
        myUserId={myUserId}
        myRole={chat.myRole}
        canManage={canManage}
        latestMessageId={chat.lastMessageId}
        busy={mutations.removeOrLeave.isPending || mutations.updateRole.isPending}
        onOpenAdd={() => {
          if (!myIdentity) {
            onRequirePassword();
            return;
          }
          setAddOpen(true);
        }}
        onSetRole={(target, nextRole) => {
          runAction(
            mutations.updateRole.mutateAsync({
              targetUserId: target.userId,
              role: nextRole,
              actorName,
              targetName: target.displayName,
            }),
            null,
            'Unable to update role.',
          );
        }}
        onTransferOwnership={setTransferTarget}
        onRemove={(target) => {
          runAction(
            mutations.removeOrLeave.mutateAsync({
              targetUserId: target.userId,
              targetName: target.displayName,
              actorName,
            }),
            `Removed ${target.displayName}`,
            'Unable to remove member.',
          );
        }}
      />

      <GroupDetailsFooter
        conversationId={chat.conversationId}
        groupName={chat.displayName}
        userId={myUserId}
        identity={myIdentity}
        chatTheme={chat.chatTheme}
        mustTransferBeforeLeave={mustTransferBeforeLeave}
        leavePending={mutations.removeOrLeave.isPending}
        onSelectTheme={(theme) => {
          updateThemeMutation.mutate({ conversationId: chat.conversationId, theme });
        }}
        onRequestLeave={() => {
          setConfirmLeaveOpen(true);
        }}
      />

      <AddGroupMemberDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        myUserId={myUserId}
        existingMemberIds={existingIds}
        loading={mutations.addMember.isPending}
        onSelectUser={(user) => {
          runAction(
            mutations.addMember
              .mutateAsync({ userIdToAdd: user.id, targetName: user.displayName, actorName })
              .then(() => {
                setAddOpen(false);
              }),
            `Added ${user.displayName}`,
            'Unable to add member.',
          );
        }}
      />

      <GroupDetailsDialogs
        transferTarget={transferTarget}
        confirmLeaveOpen={confirmLeaveOpen}
        transferPending={mutations.transferOwnership.isPending}
        leavePending={mutations.removeOrLeave.isPending}
        onCloseTransfer={() => {
          setTransferTarget(null);
        }}
        onConfirmTransfer={(target) => {
          runAction(
            mutations.transferOwnership
              .mutateAsync({
                newOwnerId: target.userId,
                actorName,
                targetName: target.displayName,
              })
              .then(() => {
                setTransferTarget(null);
              }),
            'Ownership transferred',
            'Transfer failed.',
          );
        }}
        onCloseLeave={() => {
          setConfirmLeaveOpen(false);
        }}
        onConfirmLeave={() => {
          runAction(
            mutations.removeOrLeave
              .mutateAsync({ targetUserId: myUserId, targetName: actorName, actorName })
              .then(() => {
                setConfirmLeaveOpen(false);
                onLeftGroup();
              }),
            null,
            'Unable to leave group.',
          );
        }}
      />
    </div>
  );
}
