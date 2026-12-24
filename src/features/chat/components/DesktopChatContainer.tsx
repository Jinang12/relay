import { MessageSquare } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ChatSidebar } from '@/features/chat/components/ChatSidebar';
import { ChatThread } from '@/features/chat/components/ChatThread';
import { ContactDetailsContent } from '@/features/chat/components/ContactDetailsContent';
import { DesktopNavRail } from '@/features/chat/components/DesktopNavRail';
import { GroupDetailsContent } from '@/features/chat/components/GroupDetailsContent';
import type { ConversationSummary, DecryptedMessage } from '@/features/chat/types/chatTypes';
import type { UnlockedIdentity } from '@/lib/crypto/identity';
import { DETAILS_PANEL_SLIDE, SPRING_SOFT } from '@/lib/motion';

export function DesktopChatContainer({
  conversations,
  isLoading,
  isError,
  onRetry,
  activeChat,
  filter,
  showArchived,
  userId,
  identity,
  isDesktop,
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
  conversations: ConversationSummary[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  activeChat: ConversationSummary | null;
  filter: string;
  showArchived: boolean;
  userId: string;
  identity: UnlockedIdentity | null;
  isDesktop: boolean;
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
  return (
    <>
      <DesktopNavRail
        userId={userId}
        onOpenCommandPalette={onOpenCommandPalette}
        onOpenStarred={onOpenStarred}
      />

      <div className="w-[320px] shrink-0 border-r border-line">
        <ChatSidebar
          conversations={conversations}
          isLoading={isLoading}
          isError={isError}
          onRetry={onRetry}
          activeConversationId={activeChat?.conversationId ?? null}
          isMobileLayout={false}
          filter={filter}
          showArchived={showArchived}
          onToggleArchived={onToggleArchived}
          onFilterChange={onFilterChange}
          onSelectConversation={onSelectConversation}
          onStartNewChat={onStartNewChat}
          onOpenCommandPalette={onOpenCommandPalette}
          onOpenStarred={onOpenStarred}
        />
      </div>

      {activeChat ? (
        <ChatThread
          key={activeChat.conversationId}
          chat={activeChat}
          myUserId={userId}
          myIdentity={identity}
          showBackButton={false}
          onBack={onBackToList}
          onOpenDetails={onOpenDetails}
          onRequirePassword={onRequirePassword}
          onPeerOnlineChange={onPeerOnlineChange}
          onForwardMessage={onForwardMessage}
        />
      ) : (
        <main className="flex flex-1 items-center justify-center bg-canvas p-8">
          <EmptyState
            className="max-w-md"
            icon={<MessageSquare className="h-5 w-5" />}
            title="Welcome to Relay"
            description="Pick a conversation on the left or start a new private chat."
            action={
              <Button variant="primary" onClick={onStartNewChat}>
                Start a chat
              </Button>
            }
          />
        </main>
      )}

      <AnimatePresence initial={false}>
        {isDesktop && activeChat && detailsOpenDesktop && (
          <motion.aside
            key={activeChat.conversationId}
            initial={DETAILS_PANEL_SLIDE.initial}
            animate={DETAILS_PANEL_SLIDE.animate}
            exit={DETAILS_PANEL_SLIDE.exit}
            transition={SPRING_SOFT}
            className="w-[300px] shrink-0 overflow-y-auto border-l border-line bg-surface"
          >
            {activeChat.type === 'group' ? (
              <GroupDetailsContent
                key={activeChat.conversationId}
                chat={activeChat}
                myUserId={userId}
                myIdentity={identity}
                onRequirePassword={() => {
                  onRequirePassword();
                }}
                onLeftGroup={onLeftGroup}
              />
            ) : (
              <ContactDetailsContent
                chat={activeChat}
                myUserId={userId}
                myIdentity={identity}
                isPeerOnline={peerOnline}
                onRequirePassword={() => {
                  onRequirePassword();
                }}
              />
            )}
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
}
