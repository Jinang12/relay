import { Forward } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { Dialog } from '@/components/ui/Dialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { showToast } from '@/components/ui/toastStore';
import { useForwardMessageMutation } from '@/features/chat/hooks/useMessageActions';
import type { ConversationSummary, DecryptedMessage } from '@/features/chat/types/chatTypes';
import { useAvatarUrl } from '@/features/profile/hooks/useProfile';
import type { UnlockedIdentity } from '@/lib/crypto/identity';

function ForwardTargetRow({
  chat,
  disabled,
  onSelect,
}: {
  chat: ConversationSummary;
  disabled: boolean;
  onSelect: () => void;
}) {
  const avatarUrl = useAvatarUrl(chat.otherAvatarPath);
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onSelect}
      className="flex min-h-12 w-full items-center gap-3 rounded-[6px] px-3 py-2 text-left hover:bg-surface-subtle disabled:opacity-60"
    >
      <Avatar name={chat.displayName} src={avatarUrl.data ?? undefined} size="md" />
      <span className="flex-1 truncate text-[15px] font-medium text-ink">{chat.displayName}</span>
      <span className="text-[13px] font-medium text-accent">Send</span>
    </button>
  );
}

export function ForwardMessageDialog({
  message,
  conversations,
  userId,
  identity,
  onClose,
  onForwarded,
}: {
  message: DecryptedMessage | null;
  conversations: ConversationSummary[];
  userId: string;
  identity: UnlockedIdentity | null;
  onClose: () => void;
  onForwarded: (targetConversationId: string) => void;
}) {
  const forwardMutation = useForwardMessageMutation(userId, identity);

  async function handleSelectTarget(targetId: string) {
    if (!message) return;
    try {
      await forwardMutation.mutateAsync({
        sourceMessage: message,
        targetConversationId: targetId,
      });
      showToast({ title: 'Message forwarded', tone: 'success' });
      onClose();
      onForwarded(targetId);
    } catch (err: unknown) {
      showToast({
        title: err instanceof Error ? err.message : 'Unable to forward message.',
        tone: 'danger',
      });
    }
  }

  return (
    <Dialog
      open={Boolean(message)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title="Forward message"
      description="Choose a chat to send this message to."
    >
      <div className="flex max-h-72 flex-col gap-1 overflow-y-auto">
        {conversations.length === 0 ? (
          <EmptyState
            icon={<Forward className="h-5 w-5" />}
            title="No chats available"
            description="Start a conversation first before forwarding."
          />
        ) : (
          conversations.map((chat) => (
            <ForwardTargetRow
              key={chat.conversationId}
              chat={chat}
              disabled={forwardMutation.isPending}
              onSelect={() => {
                void handleSelectTarget(chat.conversationId);
              }}
            />
          ))
        )}
      </div>
    </Dialog>
  );
}
