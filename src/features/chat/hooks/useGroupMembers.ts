import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  addGroupMemberApi,
  createGroupChatApi,
  fetchConversationMembersApi,
} from '@/features/chat/api/groupApi';
import {
  removeOrLeaveGroupMemberApi,
  transferGroupOwnershipApi,
  updateGroupMemberRoleApi,
  updateGroupProfileApi,
} from '@/features/chat/api/groupManagementApi';
import type { GroupMemberInfo, GroupRole } from '@/features/chat/types/chatTypes';
import type { UnlockedIdentity } from '@/lib/crypto/identity';

export function useGroupMembers(conversationId: string | null, enabled: boolean) {
  return useQuery<GroupMemberInfo[]>({
    queryKey: ['conversation-members', conversationId],
    enabled: Boolean(conversationId) && enabled,
    queryFn: () => {
      if (!conversationId) return Promise.resolve([]);
      return fetchConversationMembersApi(conversationId);
    },
    retry: false,
    staleTime: 15_000,
  });
}

export function useCreateGroupMutation(userId: string, identity: UnlockedIdentity | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: {
      title: string;
      memberIds: string[];
      actorName: string;
      avatarBlob?: Blob | null;
    }) => {
      if (!identity) {
        throw new Error('Enter your chat password first.');
      }
      return createGroupChatApi({
        title: input.title,
        memberIds: input.memberIds,
        myUserId: userId,
        actorName: input.actorName,
        myIdentity: identity,
        avatarBlob: input.avatarBlob,
      });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['conversations', userId] });
    },
  });
}

export function useGroupAdminMutations(
  conversationId: string,
  userId: string,
  identity: UnlockedIdentity | null,
) {
  const queryClient = useQueryClient();

  const invalidateGroup = () => {
    void queryClient.invalidateQueries({ queryKey: ['conversation-members', conversationId] });
    void queryClient.invalidateQueries({ queryKey: ['conversations', userId] });
    void queryClient.invalidateQueries({ queryKey: ['messages', conversationId] });
  };

  const addMember = useMutation({
    mutationFn: (input: { userIdToAdd: string; targetName: string; actorName: string }) => {
      if (!identity) throw new Error('Enter your chat password first.');
      return addGroupMemberApi({
        conversationId,
        userIdToAdd: input.userIdToAdd,
        targetName: input.targetName,
        actorName: input.actorName,
        myUserId: userId,
        myIdentity: identity,
      });
    },
    onSuccess: invalidateGroup,
  });

  const removeOrLeave = useMutation({
    mutationFn: (input: { targetUserId: string; targetName: string; actorName: string }) =>
      removeOrLeaveGroupMemberApi({
        conversationId,
        targetUserId: input.targetUserId,
        targetName: input.targetName,
        actorName: input.actorName,
        myUserId: userId,
        myIdentity: identity,
      }),
    onSuccess: invalidateGroup,
  });

  const updateRole = useMutation({
    mutationFn: (input: {
      targetUserId: string;
      role: GroupRole;
      actorName: string;
      targetName: string;
    }) =>
      updateGroupMemberRoleApi({
        conversationId,
        userId: input.targetUserId,
        role: input.role,
        actorName: input.actorName,
        targetName: input.targetName,
        myUserId: userId,
        myIdentity: identity,
      }),
    onSuccess: invalidateGroup,
  });

  const transferOwnership = useMutation({
    mutationFn: (input: { newOwnerId: string; actorName: string; targetName: string }) =>
      transferGroupOwnershipApi({
        conversationId,
        newOwnerId: input.newOwnerId,
        actorName: input.actorName,
        targetName: input.targetName,
        myUserId: userId,
        myIdentity: identity,
      }),
    onSuccess: invalidateGroup,
  });

  const updateProfile = useMutation({
    mutationFn: (input: { title: string; avatarBlob?: Blob | null; actorName: string }) =>
      updateGroupProfileApi({
        conversationId,
        title: input.title,
        avatarBlob: input.avatarBlob,
        myUserId: userId,
        actorName: input.actorName,
        myIdentity: identity,
      }),
    onSuccess: invalidateGroup,
  });

  return {
    addMember,
    removeOrLeave,
    updateRole,
    transferOwnership,
    updateProfile,
  };
}
