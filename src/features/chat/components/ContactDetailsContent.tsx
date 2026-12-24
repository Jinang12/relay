import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Ban, Flag, Lock } from 'lucide-react';
import { useState } from 'react';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { showToast } from '@/components/ui/toastStore';
import { fetchPeerDetailsApi, setBlockUserApi } from '@/features/chat/api/conversationDetailsApi';
import { ChatThemePicker } from '@/features/chat/components/ChatThemePicker';
import { ContactSecurityCode } from '@/features/chat/components/ContactSecurityCode';
import { ReportDialog } from '@/features/chat/components/ReportDialog';
import { SharedMediaPanel } from '@/features/chat/components/SharedMediaPanel';
import { useUpdateChatThemeMutation } from '@/features/chat/hooks/useConversations';
import { formatLastSeenLabel } from '@/features/chat/lib/chatFormatters';
import type { ConversationSummary } from '@/features/chat/types/chatTypes';
import { useAvatarUrl } from '@/features/profile/hooks/useProfile';
import type { UnlockedIdentity } from '@/lib/crypto/identity';

export interface ContactDetailsContentProps {
  chat: ConversationSummary;
  myUserId: string;
  myIdentity: UnlockedIdentity | null;
  isPeerOnline: boolean;
  onRequirePassword: () => void;
}

export function ContactDetailsContent({
  chat,
  myUserId,
  myIdentity,
  isPeerOnline,
  onRequirePassword,
}: ContactDetailsContentProps) {
  const [reportOpen, setReportOpen] = useState(false);
  const queryClient = useQueryClient();
  const avatarUrl = useAvatarUrl(chat.otherAvatarPath);
  const updateThemeMutation = useUpdateChatThemeMutation(myUserId);

  const detailsQuery = useQuery({
    queryKey: ['peer-details', chat.conversationId, chat.otherUserId],
    enabled: Boolean(chat.otherUserId),
    queryFn: () => {
      if (!chat.otherUserId) {
        return Promise.resolve({
          lastReadMessageId: null,
          lastSeenAt: null,
          bio: '',
          isBlocked: false,
        });
      }
      return fetchPeerDetailsApi({
        conversationId: chat.conversationId,
        otherUserId: chat.otherUserId,
      });
    },
    staleTime: 15_000,
  });

  const blockMutation = useMutation({
    mutationFn: (block: boolean) => {
      if (!chat.otherUserId) return Promise.resolve();
      return setBlockUserApi({ myUserId, otherUserId: chat.otherUserId, block });
    },
    onSuccess: (_, block) => {
      void queryClient.invalidateQueries({
        queryKey: ['peer-details', chat.conversationId, chat.otherUserId],
      });
      showToast({
        title: block ? 'Contact blocked' : 'Contact unblocked',
        tone: block ? 'warning' : 'success',
      });
    },
  });

  const isBlocked = detailsQuery.data?.isBlocked ?? false;
  const statusText = formatLastSeenLabel(
    detailsQuery.data?.lastSeenAt ?? chat.otherLastSeenAt,
    isPeerOnline,
  );

  return (
    <div className="flex flex-col gap-5 p-4 sm:p-5">
      <div className="flex flex-col items-center gap-2 border-b border-line pb-5 text-center">
        <Avatar
          name={chat.displayName}
          src={avatarUrl.data ?? undefined}
          size="lg"
          presence={statusText === 'Online' ? 'online' : undefined}
        />
        <div>
          <h3 className="text-[17px] leading-[24px] font-semibold text-ink">{chat.displayName}</h3>
          {chat.otherUsername && (
            <p className="text-[13px] leading-[18px] text-muted">@{chat.otherUsername}</p>
          )}
          <p className="mt-1 text-[12px] leading-[16px] text-muted">{statusText}</p>
        </div>
        {detailsQuery.data?.bio && (
          <p className="mt-1 text-[13px] leading-[18px] text-ink">{detailsQuery.data.bio}</p>
        )}
      </div>

      <ChatThemePicker
        selectedTheme={chat.chatTheme}
        onSelect={(theme) => {
          updateThemeMutation.mutate({ conversationId: chat.conversationId, theme });
        }}
      />

      <SharedMediaPanel
        conversationId={chat.conversationId}
        userId={myUserId}
        identity={myIdentity}
      />

      <section className="flex flex-col gap-2">
        <div className="flex items-center gap-1.5 text-[12px] leading-[16px] text-muted">
          <Lock className="h-3.5 w-3.5 text-success" aria-hidden="true" />
          <span>Messages are private</span>
        </div>
        {chat.otherUserId && (
          <ContactSecurityCode
            myUserId={myUserId}
            myIdentity={myIdentity}
            peerUserId={chat.otherUserId}
            peerName={chat.displayName}
            onRequirePassword={onRequirePassword}
          />
        )}
      </section>

      {chat.otherUserId && (
        <div className="flex flex-col gap-2 border-t border-line pt-4">
          <Button
            variant={isBlocked ? 'secondary' : 'danger'}
            icon={<Ban className="h-4 w-4" />}
            loading={blockMutation.isPending}
            onClick={() => {
              blockMutation.mutate(!isBlocked);
            }}
          >
            {isBlocked ? 'Unblock contact' : 'Block contact'}
          </Button>
          <Button
            variant="ghost"
            icon={<Flag className="h-4 w-4" />}
            onClick={() => {
              setReportOpen(true);
            }}
          >
            Report contact
          </Button>
        </div>
      )}

      <ReportDialog
        open={reportOpen}
        onOpenChange={setReportOpen}
        userId={myUserId}
        targetLabel={chat.displayName}
        reportedUserId={chat.otherUserId}
        conversationId={chat.conversationId}
      />
    </div>
  );
}
