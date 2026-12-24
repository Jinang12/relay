import { MessageSquare, User } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { Link } from 'react-router';
import { ChatSidebar } from '@/features/chat/components/ChatSidebar';
import { ChatThread } from '@/features/chat/components/ChatThread';
import type { ConversationSummary, DecryptedMessage } from '@/features/chat/types/chatTypes';
import type { UnlockedIdentity } from '@/lib/crypto/identity';

export function MobileChatContainer({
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
}: {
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
}) {
  const showMobileList = mobileView === 'list' || !activeChat;
  const showMobileThread = mobileView === 'thread' && Boolean(activeChat);

  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
      <AnimatePresence mode="wait" initial={false}>
        {showMobileList && (
          <motion.div
            key="mobile-list"
            initial={{ opacity: 0, x: -24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -24 }}
            transition={{ type: 'spring', stiffness: 360, damping: 32 }}
            className="flex min-h-0 flex-1 flex-col"
          >
            <ChatSidebar
              conversations={conversations}
              isLoading={isLoading}
              isError={isError}
              onRetry={onRetry}
              activeConversationId={activeChat?.conversationId ?? null}
              isMobileLayout
              filter={filter}
              showArchived={showArchived}
              onToggleArchived={onToggleArchived}
              onFilterChange={onFilterChange}
              onSelectConversation={onSelectConversation}
              onStartNewChat={onStartNewChat}
              onOpenCommandPalette={onOpenCommandPalette}
              onOpenStarred={onOpenStarred}
            />
          </motion.div>
        )}

        {showMobileThread && activeChat && (
          <motion.div
            key={`mobile-thread-${activeChat.conversationId}`}
            initial={{ opacity: 0, x: 32 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 32 }}
            transition={{ type: 'spring', stiffness: 360, damping: 32 }}
            className="flex min-h-0 flex-1 flex-col"
          >
            <ChatThread
              key={activeChat.conversationId}
              chat={activeChat}
              myUserId={userId}
              myIdentity={identity}
              showBackButton
              onBack={onBackToList}
              onOpenDetails={onOpenDetails}
              onRequirePassword={onRequirePassword}
              onPeerOnlineChange={onPeerOnlineChange}
              onForwardMessage={onForwardMessage}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {showMobileList && (
        <nav
          aria-label="Mobile navigation"
          className="grid grid-cols-2 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)]"
        >
          <button
            type="button"
            onClick={onBackToList}
            className="flex min-h-12 items-center justify-center gap-2 text-[13px] leading-[18px] font-semibold text-accent"
          >
            <MessageSquare className="h-4 w-4" aria-hidden="true" />
            <span>Chats</span>
          </button>
          <Link
            to="/settings/profile"
            className="flex min-h-12 items-center justify-center gap-2 text-[13px] leading-[18px] font-medium text-muted hover:text-ink"
          >
            <User className="h-4 w-4" aria-hidden="true" />
            <span>Profile</span>
          </Link>
        </nav>
      )}
    </div>
  );
}
