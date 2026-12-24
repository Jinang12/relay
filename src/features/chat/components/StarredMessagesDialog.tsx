import { Star, Trash2 } from 'lucide-react';
import { Dialog } from '@/components/ui/Dialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { IconButton } from '@/components/ui/IconButton';
import { Skeleton } from '@/components/ui/Skeleton';
import {
  useStarredMessages,
  useToggleStarMutation,
} from '@/features/chat/hooks/useConversationPrefs';
import { formatListTimestamp } from '@/features/chat/lib/chatFormatters';
import type { ConversationSummary } from '@/features/chat/types/chatTypes';
import type { UnlockedIdentity } from '@/lib/crypto/identity';

export function StarredMessagesDialog({
  open,
  onOpenChange,
  userId,
  identity,
  conversations,
  onSelectConversation,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId: string;
  identity: UnlockedIdentity | null;
  conversations: ConversationSummary[];
  onSelectConversation: (conversationId: string) => void;
}) {
  const starredQuery = useStarredMessages(userId || null, identity, open);
  const toggleStar = useToggleStarMutation(userId);
  const convNames = new Map(conversations.map((c) => [c.conversationId, c.displayName]));
  const items = starredQuery.data ?? [];

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Starred messages"
      description="Your saved messages, decrypted on this device."
    >
      <div className="flex max-h-96 flex-col gap-2 overflow-y-auto">
        {starredQuery.isLoading ? (
          <>
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
          </>
        ) : items.length === 0 ? (
          <EmptyState
            icon={<Star className="h-5 w-5" />}
            title="No starred messages"
            description="Right-click or open actions on any message to star it for later."
          />
        ) : (
          items.map((msg) => (
            <div
              key={msg.id}
              className="flex items-start justify-between gap-2 rounded-[6px] border border-line bg-canvas p-3"
            >
              <button
                type="button"
                onClick={() => {
                  onOpenChange(false);
                  onSelectConversation(msg.conversationId);
                }}
                className="min-w-0 flex-1 text-left"
              >
                <div className="flex items-center justify-between gap-2 text-[12px] text-muted">
                  <span className="truncate font-semibold text-ink">
                    {convNames.get(msg.conversationId) ?? 'Conversation'}
                  </span>
                  <span className="shrink-0 font-mono">{formatListTimestamp(msg.createdAt)}</span>
                </div>
                <p className="mt-1 line-clamp-2 text-[14px] text-ink">
                  {msg.text || msg.attachments[0]?.name || 'Attachment'}
                </p>
              </button>
              <IconButton
                label="Remove star"
                onClick={() => {
                  toggleStar.mutate({ messageId: msg.id, star: false });
                }}
                icon={<Trash2 className="h-4 w-4 text-muted" />}
              />
            </div>
          ))
        )}
      </div>
    </Dialog>
  );
}
