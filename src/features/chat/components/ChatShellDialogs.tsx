import { ChatDetailsSheet } from '@/features/chat/components/ChatDetailsSheet';
import { CommandPaletteDialog } from '@/features/chat/components/CommandPaletteDialog';
import { ForwardMessageDialog } from '@/features/chat/components/ForwardMessageDialog';
import { NewChatDialog } from '@/features/chat/components/NewChatDialog';
import { StarredMessagesDialog } from '@/features/chat/components/StarredMessagesDialog';
import type { ConversationSummary, DecryptedMessage } from '@/features/chat/types/chatTypes';
import { ChatPasswordDialog } from '@/features/crypto/components/ChatPasswordDialog';
import type { UnlockedIdentity } from '@/lib/crypto/identity';

export function ChatShellDialogs({
  userId,
  identity,
  conversations,
  activeChat,
  peerOnline,
  detailsOpenSheet,
  newChatOpen,
  forwardMessage,
  passwordDialogOpen,
  commandPaletteOpen,
  starredOpen,
  showArchived,
  onDetailsOpenSheetChange,
  onNewChatOpenChange,
  onCloseForward,
  onPasswordDialogOpenChange,
  onCommandPaletteOpenChange,
  onStarredOpenChange,
  onToggleArchived,
  onSelectConversation,
  onOpenNewChat,
  onOpenStarred,
  onRequirePassword,
  onUnlockedAction,
  onLeftGroup,
}: {
  userId: string;
  identity: UnlockedIdentity | null;
  conversations: ConversationSummary[];
  activeChat: ConversationSummary | null;
  peerOnline: boolean;
  detailsOpenSheet: boolean;
  newChatOpen: boolean;
  forwardMessage: DecryptedMessage | null;
  passwordDialogOpen: boolean;
  commandPaletteOpen: boolean;
  starredOpen: boolean;
  showArchived: boolean;
  onDetailsOpenSheetChange: (open: boolean) => void;
  onNewChatOpenChange: (open: boolean) => void;
  onCloseForward: () => void;
  onPasswordDialogOpenChange: (open: boolean) => void;
  onCommandPaletteOpenChange: (open: boolean) => void;
  onStarredOpenChange: (open: boolean) => void;
  onToggleArchived: () => void;
  onSelectConversation: (id: string) => void;
  onOpenNewChat: () => void;
  onOpenStarred: () => void;
  onRequirePassword: (retry?: () => void) => void;
  onUnlockedAction: () => void;
  onLeftGroup: () => void;
}) {
  return (
    <>
      <ChatDetailsSheet
        activeChat={activeChat}
        open={detailsOpenSheet}
        onOpenChange={onDetailsOpenSheetChange}
        userId={userId}
        identity={identity}
        peerOnline={peerOnline}
        onRequirePassword={onRequirePassword}
        onLeftGroup={onLeftGroup}
      />

      <NewChatDialog
        open={newChatOpen}
        onOpenChange={onNewChatOpenChange}
        userId={userId}
        identity={identity}
        onRequirePassword={onRequirePassword}
        onCreated={onSelectConversation}
      />

      <ForwardMessageDialog
        message={forwardMessage}
        conversations={conversations}
        userId={userId}
        identity={identity}
        onClose={onCloseForward}
        onForwarded={onSelectConversation}
      />

      <ChatPasswordDialog
        open={passwordDialogOpen}
        onOpenChange={onPasswordDialogOpenChange}
        userId={userId}
        onUnlocked={onUnlockedAction}
      />

      <CommandPaletteDialog
        open={commandPaletteOpen}
        onOpenChange={onCommandPaletteOpenChange}
        userId={userId}
        identity={identity}
        conversations={conversations}
        showArchived={showArchived}
        onToggleArchived={onToggleArchived}
        onSelectConversation={onSelectConversation}
        onOpenNewChat={onOpenNewChat}
        onOpenStarred={onOpenStarred}
        onRequirePassword={onRequirePassword}
      />

      <StarredMessagesDialog
        open={starredOpen}
        onOpenChange={onStarredOpenChange}
        userId={userId}
        identity={identity}
        conversations={conversations}
        onSelectConversation={onSelectConversation}
      />
    </>
  );
}
