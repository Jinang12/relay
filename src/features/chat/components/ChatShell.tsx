import { WifiOff } from 'lucide-react';
import { LayoutGroup } from 'motion/react';
import { useState } from 'react';
import { Sheet } from '@/components/ui/Sheet';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { ContactDetailsContent } from '@/features/chat/components/ContactDetailsContent';
import { DesktopChatContainer } from '@/features/chat/components/DesktopChatContainer';
import { ForwardMessageDialog } from '@/features/chat/components/ForwardMessageDialog';
import { MobileChatContainer } from '@/features/chat/components/MobileChatContainer';
import { NewChatDialog } from '@/features/chat/components/NewChatDialog';
import { useChatStore } from '@/features/chat/hooks/useChatStore';
import { useConversationsList, useLastSeenHeartbeat } from '@/features/chat/hooks/useConversations';
import { useInboxRealtime } from '@/features/chat/hooks/useInboxRealtime';
import { useMediaBreakpoints } from '@/features/chat/hooks/useMediaBreakpoints';
import type { DecryptedMessage } from '@/features/chat/types/chatTypes';
import { ChatPasswordDialog } from '@/features/crypto/components/ChatPasswordDialog';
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

  const conversationsQuery = useConversationsList(userId || null, identity);
  const conversations = conversationsQuery.data ?? [];
  const activeChat = conversations.find((c) => c.conversationId === activeConversationId) ?? null;

  useInboxRealtime(userId || null);
  useLastSeenHeartbeat(userId || null);

  function handleOpenNewChat() {
    if (!identity) {
      openPasswordPrompt(() => {
        setNewChatOpen(true);
      });
      return;
    }
    setNewChatOpen(true);
  }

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
          {isTabletOrDesktop ? (
            <DesktopChatContainer
              conversations={conversations}
              isLoading={conversationsQuery.isLoading}
              isError={conversationsQuery.isError}
              onRetry={() => {
                void conversationsQuery.refetch();
              }}
              activeChat={activeChat}
              filter={searchFilter}
              userId={userId}
              identity={identity}
              isDesktop={isDesktop}
              detailsOpenDesktop={detailsOpenDesktop}
              peerOnline={peerOnline}
              onFilterChange={setSearchFilter}
              onSelectConversation={setActiveConversation}
              onStartNewChat={handleOpenNewChat}
              onBackToList={() => {
                setMobileView('list');
              }}
              onOpenDetails={handleToggleDetails}
              onRequirePassword={openPasswordPrompt}
              onPeerOnlineChange={setPeerOnline}
              onForwardMessage={setForwardMessage}
            />
          ) : (
            <MobileChatContainer
              conversations={conversations}
              isLoading={conversationsQuery.isLoading}
              isError={conversationsQuery.isError}
              onRetry={() => {
                void conversationsQuery.refetch();
              }}
              activeChat={activeChat}
              mobileView={mobileView}
              filter={searchFilter}
              userId={userId}
              identity={identity}
              onFilterChange={setSearchFilter}
              onSelectConversation={setActiveConversation}
              onStartNewChat={handleOpenNewChat}
              onBackToList={() => {
                setMobileView('list');
              }}
              onOpenDetails={handleToggleDetails}
              onRequirePassword={openPasswordPrompt}
              onPeerOnlineChange={setPeerOnline}
              onForwardMessage={setForwardMessage}
            />
          )}
        </div>
      </LayoutGroup>

      {activeChat && (
        <Sheet
          open={detailsOpenSheet}
          onOpenChange={setDetailsOpenSheet}
          side="right"
          title="Contact details"
          description="Chat theme and privacy verification"
        >
          <ContactDetailsContent
            chat={activeChat}
            myUserId={userId}
            myIdentity={identity}
            isPeerOnline={peerOnline}
            onRequirePassword={openPasswordPrompt}
          />
        </Sheet>
      )}

      <NewChatDialog
        open={newChatOpen}
        onOpenChange={setNewChatOpen}
        userId={userId}
        identity={identity}
        onRequirePassword={openPasswordPrompt}
        onCreated={setActiveConversation}
      />

      <ForwardMessageDialog
        message={forwardMessage}
        conversations={conversations}
        userId={userId}
        identity={identity}
        onClose={() => {
          setForwardMessage(null);
        }}
        onForwarded={(targetId) => {
          setActiveConversation(targetId);
        }}
      />

      <ChatPasswordDialog
        open={passwordDialogOpen}
        onOpenChange={setPasswordDialogOpen}
        userId={userId}
        onUnlocked={consumePendingUnlockedAction}
      />
    </div>
  );
}
