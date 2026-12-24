import { WifiOff } from 'lucide-react';
import { LayoutGroup } from 'motion/react';
import { useState } from 'react';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { ChatShellDialogs } from '@/features/chat/components/ChatShellDialogs';
import { ChatShellViewport } from '@/features/chat/components/ChatShellViewport';
import { useChatStore } from '@/features/chat/hooks/useChatStore';
import { useConversationsList, useLastSeenHeartbeat } from '@/features/chat/hooks/useConversations';
import { useGlobalShortcuts } from '@/features/chat/hooks/useGlobalShortcuts';
import { useInboxRealtime } from '@/features/chat/hooks/useInboxRealtime';
import { useMediaBreakpoints } from '@/features/chat/hooks/useMediaBreakpoints';
import { useUnreadEffects } from '@/features/chat/hooks/useUnreadEffects';
import type { DecryptedMessage } from '@/features/chat/types/chatTypes';
import { useCryptoRuntimeStore } from '@/features/crypto/hooks/useCryptoIdentity';
import { useOnlineStatus } from '@/lib/online';

export function ChatShell() {
  const auth = useAuth();
  const userId = auth.user?.id ?? '';
  const identity = useCryptoRuntimeStore((s) => s.identity);
  const isOnline = useOnlineStatus();
  const { isTabletOrDesktop, isDesktop } = useMediaBreakpoints();

  const {
    activeConversationId,
    mobileView,
    detailsOpenDesktop,
    detailsOpenSheet,
    newChatOpen,
    searchFilter,
    passwordDialogOpen,
    setActiveConversation,
    setMobileView,
    toggleDetailsDesktop,
    setDetailsOpenSheet,
    setNewChatOpen,
    setSearchFilter,
    openPasswordPrompt,
    setPasswordDialogOpen,
    consumePendingUnlockedAction,
  } = useChatStore();

  const [peerOnline, setPeerOnline] = useState(false);
  const [forwardMessage, setForwardMessage] = useState<DecryptedMessage | null>(null);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [starredOpen, setStarredOpen] = useState(false);
  const [showArchived, setShowArchived] = useState(false);

  const conversationsQuery = useConversationsList(userId || null, identity);
  const conversations = conversationsQuery.data ?? [];
  const activeChat = conversations.find((c) => c.conversationId === activeConversationId) ?? null;

  useInboxRealtime(userId || null);
  useLastSeenHeartbeat(userId || null);
  useUnreadEffects(conversations);

  function handleOpenNewChat() {
    if (!identity) {
      openPasswordPrompt(() => {
        setNewChatOpen(true);
      });
      return;
    }
    setNewChatOpen(true);
  }

  useGlobalShortcuts({
    conversations,
    activeConversationId,
    onOpenPalette: () => {
      setCommandPaletteOpen(true);
    },
    onOpenNewChat: handleOpenNewChat,
    onSelectConversation: setActiveConversation,
  });

  function handleToggleDetails() {
    if (isDesktop) {
      toggleDetailsDesktop();
      return;
    }
    setDetailsOpenSheet(true);
  }

  return (
    <div className="flex h-dvh flex-col bg-canvas text-ink">
      {!isOnline && (
        <div
          role="status"
          className="flex items-center justify-center gap-2 border-b border-line bg-warning-surface px-4 py-2 text-[13px] leading-[18px] font-medium text-warning"
        >
          <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>You are offline. Messages will retry when reconnected.</span>
        </div>
      )}

      <LayoutGroup>
        <div className="flex min-h-0 flex-1 overflow-hidden">
          <ChatShellViewport
            isTabletOrDesktop={isTabletOrDesktop}
            isDesktop={isDesktop}
            conversations={conversations}
            isLoading={conversationsQuery.isLoading}
            isError={conversationsQuery.isError}
            onRetry={() => {
              void conversationsQuery.refetch();
            }}
            activeChat={activeChat}
            mobileView={mobileView}
            filter={searchFilter}
            showArchived={showArchived}
            userId={userId}
            identity={identity}
            detailsOpenDesktop={detailsOpenDesktop}
            peerOnline={peerOnline}
            onToggleArchived={() => {
              setShowArchived((prev) => !prev);
            }}
            onFilterChange={setSearchFilter}
            onSelectConversation={setActiveConversation}
            onStartNewChat={handleOpenNewChat}
            onOpenCommandPalette={() => {
              setCommandPaletteOpen(true);
            }}
            onOpenStarred={() => {
              setStarredOpen(true);
            }}
            onBackToList={() => {
              setMobileView('list');
            }}
            onOpenDetails={handleToggleDetails}
            onRequirePassword={openPasswordPrompt}
            onPeerOnlineChange={setPeerOnline}
            onForwardMessage={setForwardMessage}
            onLeftGroup={() => {
              setActiveConversation(null);
            }}
          />
        </div>
      </LayoutGroup>

      <ChatShellDialogs
        userId={userId}
        identity={identity}
        conversations={conversations}
        activeChat={activeChat}
        peerOnline={peerOnline}
        detailsOpenSheet={detailsOpenSheet}
        newChatOpen={newChatOpen}
        forwardMessage={forwardMessage}
        passwordDialogOpen={passwordDialogOpen}
        commandPaletteOpen={commandPaletteOpen}
        starredOpen={starredOpen}
        showArchived={showArchived}
        onDetailsOpenSheetChange={setDetailsOpenSheet}
        onNewChatOpenChange={setNewChatOpen}
        onCloseForward={() => {
          setForwardMessage(null);
        }}
        onPasswordDialogOpenChange={setPasswordDialogOpen}
        onCommandPaletteOpenChange={setCommandPaletteOpen}
        onStarredOpenChange={setStarredOpen}
        onToggleArchived={() => {
          setShowArchived((prev) => !prev);
        }}
        onSelectConversation={setActiveConversation}
        onOpenNewChat={handleOpenNewChat}
        onOpenStarred={() => {
          setStarredOpen(true);
        }}
        onRequirePassword={openPasswordPrompt}
        onUnlockedAction={consumePendingUnlockedAction}
        onLeftGroup={() => {
          setDetailsOpenSheet(false);
          setActiveConversation(null);
        }}
      />
    </div>
  );
}
