import { DesktopChatContainer } from '@/features/chat/components/DesktopChatContainer';
import { MobileChatContainer } from '@/features/chat/components/MobileChatContainer';
import type { ConversationSummary, DecryptedMessage } from '@/features/chat/types/chatTypes';
import type { UnlockedIdentity } from '@/lib/crypto/identity';

export function ChatShellViewport({
  isTabletOrDesktop,
  isDesktop,
  conversations,
  isLoading,
  isError,
  onRetry,
  activeChat,
  mobileView,
  filter,
  showArchived,
  userId,
  identity,
  detailsOpenDesktop,
  peerOnline,
  onToggleArchived,
  onFilterChange,
  onSelectConversation,
  onStartNewChat,
  onOpenCommandPalette,
  onOpenStarred,
  onBackToList,
  onOpenDetails,
  onRequirePassword,
  onPeerOnlineChange,
  onForwardMessage,
  onLeftGroup,
}: {
  isTabletOrDesktop: boolean;
  isDesktop: boolean;
  conversations: ConversationSummary[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  activeChat: ConversationSummary | null;
  mobileView: 'list' | 'thread';
  filter: string;
  showArchived: boolean;
  userId: string;
  identity: UnlockedIdentity | null;
  detailsOpenDesktop: boolean;
  peerOnline: boolean;
  onToggleArchived: () => void;
  onFilterChange: (q: string) => void;
  onSelectConversation: (id: string) => void;
  onStartNewChat: () => void;
  onOpenCommandPalette: () => void;
  onOpenStarred: () => void;
  onBackToList: () => void;
  onOpenDetails: () => void;
  onRequirePassword: (onUnlocked?: () => void) => void;
  onPeerOnlineChange: (online: boolean) => void;
  onForwardMessage: (msg: DecryptedMessage) => void;
  onLeftGroup: () => void;
}) {
  if (isTabletOrDesktop) {
    return (
      <DesktopChatContainer
        conversations={conversations}
        isLoading={isLoading}
        isError={isError}
        onRetry={onRetry}
        activeChat={activeChat}
        filter={filter}
        showArchived={showArchived}
        userId={userId}
        identity={identity}
        isDesktop={isDesktop}
        detailsOpenDesktop={detailsOpenDesktop}
        peerOnline={peerOnline}
        onToggleArchived={onToggleArchived}
        onFilterChange={onFilterChange}
        onSelectConversation={onSelectConversation}
        onStartNewChat={onStartNewChat}
        onOpenCommandPalette={onOpenCommandPalette}
        onOpenStarred={onOpenStarred}
        onBackToList={onBackToList}
        onOpenDetails={onOpenDetails}
        onRequirePassword={onRequirePassword}
        onPeerOnlineChange={onPeerOnlineChange}
        onForwardMessage={onForwardMessage}
        onLeftGroup={onLeftGroup}
      />
    );
  }

  return (
    <MobileChatContainer
      conversations={conversations}
      isLoading={isLoading}
      isError={isError}
      onRetry={onRetry}
      activeChat={activeChat}
      mobileView={mobileView}
      filter={filter}
      showArchived={showArchived}
      userId={userId}
      identity={identity}
      onToggleArchived={onToggleArchived}
      onFilterChange={onFilterChange}
      onSelectConversation={onSelectConversation}
      onStartNewChat={onStartNewChat}
      onOpenCommandPalette={onOpenCommandPalette}
      onOpenStarred={onOpenStarred}
      onBackToList={onBackToList}
      onOpenDetails={onOpenDetails}
      onRequirePassword={onRequirePassword}
      onPeerOnlineChange={onPeerOnlineChange}
      onForwardMessage={onForwardMessage}
    />
  );
}
