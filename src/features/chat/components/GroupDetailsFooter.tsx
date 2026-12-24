import { Flag, Lock, LogOut } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { showToast } from '@/components/ui/toastStore';
import { ChatThemePicker } from '@/features/chat/components/ChatThemePicker';
import { ReportDialog } from '@/features/chat/components/ReportDialog';
import { SharedMediaPanel } from '@/features/chat/components/SharedMediaPanel';
import type { ChatThemeId } from '@/features/chat/types/chatTypes';
import type { UnlockedIdentity } from '@/lib/crypto/identity';

export function GroupDetailsFooter({
  conversationId,
  groupName,
  userId,
  identity,
  chatTheme,
  mustTransferBeforeLeave,
  leavePending,
  onSelectTheme,
  onRequestLeave,
}: {
  conversationId: string;
  groupName: string;
  userId: string;
  identity: UnlockedIdentity | null;
  chatTheme: ChatThemeId;
  mustTransferBeforeLeave: boolean;
  leavePending: boolean;
  onSelectTheme: (theme: ChatThemeId) => void;
  onRequestLeave: () => void;
}) {
  const [reportOpen, setReportOpen] = useState(false);

  return (
    <>
      <ChatThemePicker selectedTheme={chatTheme} onSelect={onSelectTheme} />

      <SharedMediaPanel conversationId={conversationId} userId={userId} identity={identity} />

      <div className="flex items-center gap-2 rounded-[6px] border border-line bg-canvas p-3 text-[13px] text-muted">
        <Lock className="h-4 w-4 shrink-0 text-success" aria-hidden="true" />
        <span>Messages in this group stay private between active members.</span>
      </div>

      <div className="flex flex-col gap-2 border-t border-line pt-4">
        <Button
          variant="danger"
          icon={<LogOut className="h-4 w-4" />}
          loading={leavePending}
          onClick={() => {
            if (mustTransferBeforeLeave) {
              showToast({
                title: 'Transfer group ownership to another member before leaving.',
                tone: 'warning',
              });
              return;
            }
            onRequestLeave();
          }}
        >
          Leave group
        </Button>
        <Button
          variant="ghost"
          icon={<Flag className="h-4 w-4" />}
          onClick={() => {
            setReportOpen(true);
          }}
        >
          Report group
        </Button>
      </div>

      <ReportDialog
        open={reportOpen}
        onOpenChange={setReportOpen}
        userId={userId}
        targetLabel={groupName}
        conversationId={conversationId}
      />
    </>
  );
}
