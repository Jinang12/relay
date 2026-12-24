import { Bell, BellOff } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { showToast } from '@/components/ui/toastStore';
import {
  useDisablePushMutation,
  useEnablePushMutation,
  usePushStatus,
} from '@/features/notifications/hooks/usePushNotifications';

export function PushNotificationsCard({ userId, isOnline }: { userId: string; isOnline: boolean }) {
  const statusQuery = usePushStatus(userId || null);
  const enableMutation = useEnablePushMutation(userId);
  const disableMutation = useDisablePushMutation(userId);

  const status = statusQuery.data;
  const subscribed = Boolean(status?.subscribed);
  const blockedByBrowser = status?.permission === 'denied';
  const supported = status?.supported ?? false;
  const configured = status?.configured ?? false;

  return (
    <section className="flex flex-wrap items-center justify-between gap-3 rounded-[6px] border border-line bg-surface p-5 sm:p-6">
      <div className="flex max-w-md flex-col gap-1">
        <div className="flex items-center gap-2">
          <h2 className="text-[17px] leading-[24px] font-semibold text-ink">Push notifications</h2>
          <Badge variant={subscribed ? 'success' : blockedByBrowser ? 'warning' : 'neutral'}>
            {subscribed ? 'Enabled' : blockedByBrowser ? 'Blocked' : 'Off'}
          </Badge>
        </div>
        <p className="text-[13px] leading-[18px] text-muted">
          Receive alerts when new messages arrive without exposing message text.
        </p>
        {blockedByBrowser && (
          <p className="text-[12px] leading-[16px] text-warning">
            Notifications are blocked in your browser settings for this site.
          </p>
        )}
      </div>

      {subscribed ? (
        <Button
          variant="secondary"
          icon={<BellOff className="h-4 w-4" />}
          loading={disableMutation.isPending}
          disabled={!isOnline}
          onClick={() => {
            void disableMutation
              .mutateAsync()
              .then(() => {
                showToast({ title: 'Push notifications turned off' });
              })
              .catch((err: unknown) => {
                showToast({
                  title: err instanceof Error ? err.message : 'Unable to disable notifications.',
                  tone: 'danger',
                });
              });
          }}
        >
          Turn off
        </Button>
      ) : (
        <Button
          variant="primary"
          icon={<Bell className="h-4 w-4" />}
          loading={enableMutation.isPending}
          disabled={!isOnline || !supported || !configured || blockedByBrowser}
          onClick={() => {
            void enableMutation
              .mutateAsync()
              .then(() => {
                showToast({ title: 'Push notifications enabled', tone: 'success' });
              })
              .catch((err: unknown) => {
                showToast({
                  title: err instanceof Error ? err.message : 'Unable to enable notifications.',
                  tone: 'danger',
                });
              });
          }}
        >
          Enable notifications
        </Button>
      )}
    </section>
  );
}
