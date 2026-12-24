import { useState } from 'react';
import { showToast } from '@/components/ui/toastStore';
import { ChatThreadBody } from '@/features/chat/components/ChatThreadBody';
import { ChatThreadHeader } from '@/features/chat/components/ChatThreadHeader';
import { MessageComposer } from '@/features/chat/components/MessageComposer';
import { useChatThreadController } from '@/features/chat/hooks/useChatThreadController';
import { prepareFileAttachment } from '@/features/chat/lib/attachmentPrep';
import {
  type ConversationSummary,
  type DecryptedMessage,
  getChatThemeColors,
} from '@/features/chat/types/chatTypes';
import { useAvatarUrl } from '@/features/profile/hooks/useProfile';
import type { UnlockedIdentity } from '@/lib/crypto/identity';
import { useThemeStore } from '@/lib/theme';

export function ChatThread({
  chat,
  myUserId,
  myIdentity,
  showBackButton,
  onBack,
  onOpenDetails,
  onRequirePassword,
  onPeerOnlineChange,
  onForwardMessage,
}: {
  chat: ConversationSummary;
  myUserId: string;
  myIdentity: UnlockedIdentity | null;
  showBackButton: boolean;
  onBack: () => void;
  onOpenDetails: () => void;
  onRequirePassword: (onUnlocked?: () => void) => void;
  onPeerOnlineChange: (online: boolean) => void;
  onForwardMessage: (msg: DecryptedMessage) => void;
}) {
  const appTheme = useThemeStore((s) => s.theme);
  const avatarUrl = useAvatarUrl(chat.avatarPath);
  const themeColors = getChatThemeColors(chat.chatTheme, appTheme);
  const [draggingFile, setDraggingFile] = useState(false);

  const ctrl = useChatThreadController({
    chat,
    myUserId,
    myIdentity,
    onRequirePassword,
    onPeerOnlineChange,
  });

  return (
    <div
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes('Files')) {
          e.preventDefault();
          setDraggingFile(true);
        }
      }}
      onDragLeave={() => {
        setDraggingFile(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setDraggingFile(false);
        const file = e.dataTransfer.files[0];
        if (!file) return;
        void prepareFileAttachment(file)
          .then(ctrl.setStagedAttachment)
          .catch((err: unknown) => {
            showToast({
              title: err instanceof Error ? err.message : 'Unable to attach file.',
              tone: 'danger',
            });
          });
      }}
      className="relative flex h-full min-w-0 flex-1 flex-col bg-canvas/35"
    >
      {draggingFile && (
        <div className="pointer-events-none absolute inset-3 z-30 flex items-center justify-center rounded-[12px] border-2 border-dashed border-accent bg-surface/90 text-[15px] font-semibold text-accent">
          Drop file or photo to send
        </div>
      )}

      <ChatThreadHeader
        conversationId={chat.conversationId}
        conversationType={chat.type}
        displayName={chat.displayName}
        avatarUrl={avatarUrl.data ?? undefined}
        isPeerOnline={ctrl.isPeerOnline}
        memberCount={ctrl.members.length}
        onlineMemberCount={ctrl.onlineMemberCount}
        otherLastSeenAt={chat.otherLastSeenAt}
        showBackButton={showBackButton}
        isLocked={!myIdentity}
        onBack={onBack}
        onOpenDetails={onOpenDetails}
        onRequirePassword={() => {
          onRequirePassword();
        }}
      />

      {myIdentity && ctrl.missingCurrentKey && (
        <div className="border-b border-line bg-canvas px-4 py-2 text-[12px] leading-[17px] text-muted sm:px-5">
          You joined before setting your chat password. New messages will appear as soon as another
          member is online in this group.
        </div>
      )}

      <ChatThreadBody
        conversationId={chat.conversationId}
        conversationType={chat.type}
        members={ctrl.members}
        isLoading={ctrl.threadQuery.isLoading}
        isError={ctrl.threadQuery.isError}
        messages={ctrl.messages}
        pendingMessages={ctrl.pendingMessages}
        hasMore={ctrl.threadQuery.hasNextPage}
        loadingMore={ctrl.threadQuery.isFetchingNextPage}
        isTyping={ctrl.isPeerTyping}
        myUserId={myUserId}
        peerName={chat.displayName}
        peerAvatarUrl={avatarUrl.data ?? undefined}
        peerLastReadMessageId={ctrl.effectivePeerReadId}
        themeColors={themeColors}
        onRefetch={() => {
          void ctrl.threadQuery.refetch();
        }}
        onLoadMore={() => {
          void ctrl.threadQuery.fetchNextPage();
        }}
        onReply={(msg) => {
          const sender = ctrl.members.find((m) => m.userId === msg.senderId);
          ctrl.setReplyTo({
            messageId: msg.id,
            senderId: msg.senderId,
            senderName:
              msg.senderId === myUserId ? 'You' : (sender?.displayName ?? chat.displayName),
            text: msg.text,
          });
        }}
        onCopy={(msg) => {
          void navigator.clipboard.writeText(msg.text).then(() => {
            showToast({ title: 'Copied', tone: 'success' });
          });
        }}
        onForward={onForwardMessage}
        onEdit={(msg) => {
          ctrl.setEditingTarget({
            messageId: msg.id,
            clientId: msg.clientId,
            originalText: msg.text,
          });
          ctrl.setDraft(msg.text);
        }}
        onDelete={(msg) => {
          ctrl.handleDelete(msg.id);
        }}
        onRetryPending={ctrl.handleRetryPending}
        onCancelPending={(pending) => {
          ctrl.removePending(pending.clientId);
        }}
        onToggleReaction={ctrl.toggleReaction}
      />

      <MessageComposer
        conversationId={chat.conversationId}
        draft={ctrl.draft}
        replyTo={ctrl.replyTo}
        editingTarget={ctrl.editingTarget}
        stagedAttachment={ctrl.stagedAttachment}
        mentionCandidates={
          chat.type === 'group' ? ctrl.members.filter((m) => m.userId !== myUserId) : undefined
        }
        themeColors={themeColors}
        onDraftChange={ctrl.setDraft}
        onClearReply={() => {
          ctrl.setReplyTo(null);
        }}
        onCancelEdit={() => {
          ctrl.setEditingTarget(null);
          ctrl.clearDraft();
        }}
        onStageAttachment={ctrl.setStagedAttachment}
        onTypingChange={ctrl.sendTyping}
        onSend={ctrl.handleSend}
        onSaveEdit={ctrl.handleSaveEdit}
      />
    </div>
  );
}
