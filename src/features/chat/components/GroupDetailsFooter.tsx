import { Lock, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { showToast } from '@/components/ui/toastStore';
import { ChatThemePicker } from '@/features/chat/components/ChatThemePicker';
import type { ChatThemeId } from '@/features/chat/types/chatTypes';

export function GroupDetailsFooter({
  chatTheme,
  mustTransferBeforeLeave,
  leavePending,
  onSelectTheme,
  onRequestLeave,
}: {
  chatTheme: ChatThemeId;
  mustTransferBeforeLeave: boolean;
  leavePending: boolean;
  onSelectTheme: (theme: ChatThemeId) => void;
  onRequestLeave: () => void;
}) {
  return (
    <>
      <ChatThemePicker selectedTheme={chatTheme} onSelect={onSelectTheme} />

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
      </div>
    </>
  );
}
