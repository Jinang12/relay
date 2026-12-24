import { showToast } from '@/components/ui/toastStore';
import { useChatStore } from '@/features/chat/hooks/useChatStore';
import {
  useDeleteMessageMutation,
  useEditMessageMutation,
  useToggleReactionMutation,
} from '@/features/chat/hooks/useMessageActions';
import { useSendMessageMutation } from '@/features/chat/hooks/useThreadMessages';
import type {
  EditingTarget,
  PendingMessage,
  ReplyPreview,
  StagedAttachmentInput,
} from '@/features/chat/types/chatTypes';
import type { UnlockedIdentity } from '@/lib/crypto/identity';

export function useChatThreadActions(params: {
  conversationId: string;
  myUserId: string;
  myIdentity: UnlockedIdentity | null;
  replyTo: ReplyPreview | null;
  onRequirePassword: (onUnlocked?: () => void) => void;
}) {
  const { conversationId, myUserId, myIdentity, replyTo, onRequirePassword } = params;
  const store = useChatStore();
  const sendMutation = useSendMessageMutation(conversationId, myUserId, myIdentity);
  const reactionMutation = useToggleReactionMutation(conversationId, myUserId, Boolean(myIdentity));
  const editMutation = useEditMessageMutation(conversationId, myUserId, myIdentity);
  const deleteMutation = useDeleteMessageMutation(conversationId, myUserId, myIdentity);

  function handleSend(text: string, attachment?: StagedAttachmentInput) {
    if (!myIdentity) {
      onRequirePassword(() => {
        handleSend(text, attachment);
      });
      return;
    }
    const clientId = crypto.randomUUID();
    const replyId = replyTo?.messageId ?? null;
    store.clearDraft(conversationId);
    store.setReplyTo(conversationId, null);
    sendMutation.mutate({
      plaintext: text,
      replyToId: replyId,
      clientId,
      stagedAttachment: attachment,
    });
  }

  function handleRetryPending(pending: PendingMessage) {
    if (!myIdentity) {
      onRequirePassword(() => {
        handleRetryPending(pending);
      });
      return;
    }
    sendMutation.mutate({
      plaintext: pending.text,
      replyToId: pending.replyToId,
      clientId: pending.clientId,
      stagedAttachment: pending.stagedAttachment,
    });
  }

  function handleSaveEdit(target: EditingTarget, newText: string) {
    store.clearDraft(conversationId);
    store.setEditingTarget(conversationId, null);
    void editMutation
      .mutateAsync({ messageId: target.messageId, clientId: target.clientId, newText })
      .catch((err: unknown) => {
        showToast({
          title: err instanceof Error ? err.message : 'Unable to edit message.',
          tone: 'danger',
        });
      });
  }

  function handleDelete(messageId: number) {
    void deleteMutation.mutateAsync(messageId).catch((err: unknown) => {
      showToast({
        title: err instanceof Error ? err.message : 'Unable to delete.',
        tone: 'danger',
      });
    });
  }

  return {
    handleSend,
    handleRetryPending,
    handleSaveEdit,
    handleDelete,
    toggleReaction: (messageId: number, emoji: string, remove: boolean) => {
      reactionMutation.mutate({ messageId, emoji, remove });
    },
  };
}
