import { Lock } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { ChatPasswordDialog } from '@/features/crypto/components/ChatPasswordDialog';
import { ResetKeysDialog } from '@/features/crypto/components/ResetKeysDialog';
import { useCryptoRuntimeStore, useMyUserKeys } from '@/features/crypto/hooks/useCryptoIdentity';
import { SettingsShell } from '@/features/profile/components/SettingsShell';
import { useOnlineStatus } from '@/lib/online';

export function PrivacySettingsPage() {
  const isOnline = useOnlineStatus();
  const auth = useAuth();
  const userId = auth.user?.id ?? '';
  const identity = useCryptoRuntimeStore((s) => s.identity);
  const userKeysQuery = useMyUserKeys(auth.user?.id ?? null);

  const [passwordOpen, setPasswordOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);

  const hasAccountPassword = Boolean(userKeysQuery.data);
  const isReady = Boolean(identity);

  return (
    <SettingsShell title="Privacy">
      <section className="flex flex-col gap-3 rounded-[6px] border border-line bg-surface p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
          <div className="flex items-center gap-2.5">
            <Lock className="h-4 w-4 text-success" aria-hidden="true" />
            <div>
              <h2 className="text-[17px] leading-[24px] font-semibold text-ink">
                Messages are private
              </h2>
              <p className="text-[13px] leading-[18px] text-muted">
                Only you and the people you message can read what you send.
              </p>
            </div>
          </div>
          <Badge variant={isReady ? 'success' : 'neutral'}>
            {isReady ? 'Ready on this device' : hasAccountPassword ? 'Locked' : 'Not set yet'}
          </Badge>
        </div>

        <p className="text-[13px] leading-[18px] text-muted">
          You can compare any contact&apos;s security code inside their chat details panel.
        </p>
      </section>

      <section className="flex flex-wrap items-center justify-between gap-3 rounded-[6px] border border-line bg-surface p-5 sm:p-6">
        <div>
          <h2 className="text-[17px] leading-[24px] font-semibold text-ink">Chat password</h2>
          <p className="text-[13px] leading-[18px] text-muted">
            Your chat password unlocks your conversations when you sign in on a new device.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {!isReady && (
            <Button
              variant="primary"
              onClick={() => {
                setPasswordOpen(true);
              }}
            >
              {hasAccountPassword ? 'Unlock chats' : 'Set chat password'}
            </Button>
          )}
          <Button
            variant="danger"
            onClick={() => {
              setResetOpen(true);
            }}
          >
            Reset chat password
          </Button>
        </div>
      </section>

      <ChatPasswordDialog open={passwordOpen} onOpenChange={setPasswordOpen} userId={userId} />

      <ResetKeysDialog
        open={resetOpen}
        onOpenChange={setResetOpen}
        userId={userId}
        isOnline={isOnline}
        onSuccess={() => {}}
      />
    </SettingsShell>
  );
}
