import { Sheet } from '@/components/ui/Sheet';
import { ContactDetailsContent } from '@/features/chat/components/ContactDetailsContent';
import { GroupDetailsContent } from '@/features/chat/components/GroupDetailsContent';
import type { ConversationSummary } from '@/features/chat/types/chatTypes';
import type { UnlockedIdentity } from '@/lib/crypto/identity';

export function ChatDetailsSheet({
  activeChat,
  open,
  onOpenChange,
  userId,
  identity,
  peerOnline,
  onRequirePassword,
  onLeftGroup,
}: {
  activeChat: ConversationSummary | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId: string;
  identity: UnlockedIdentity | null;
  peerOnline: boolean;
  onRequirePassword: () => void;
  onLeftGroup: () => void;
}) {
  if (!activeChat) return null;

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      side="right"
      title={activeChat.type === 'group' ? 'Group details' : 'Contact details'}
      description={
        activeChat.type === 'group'
          ? 'Members, roles, and group settings'
          : 'Chat theme and privacy verification'
      }
    >
      {activeChat.type === 'group' ? (
        <GroupDetailsContent
          key={activeChat.conversationId}
          chat={activeChat}
          myUserId={userId}
          myIdentity={identity}
          onRequirePassword={onRequirePassword}
          onLeftGroup={onLeftGroup}
        />
      ) : (
        <ContactDetailsContent
          chat={activeChat}
          myUserId={userId}
          myIdentity={identity}
          isPeerOnline={peerOnline}
          onRequirePassword={onRequirePassword}
        />
      )}
    </Sheet>
  );
}
