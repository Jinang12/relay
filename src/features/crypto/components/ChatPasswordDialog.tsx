import { useState } from 'react';
import { Dialog } from '@/components/ui/Dialog';
import { Skeleton } from '@/components/ui/Skeleton';
import { showToast } from '@/components/ui/toastStore';
import { ChatPasswordFields } from '@/features/crypto/components/ChatPasswordFields';
import { ResetKeysDialog } from '@/features/crypto/components/ResetKeysDialog';
import {
  useMyUserKeys,
  useSetupIdentityMutation,
  useUnlockIdentityMutation,
} from '@/features/crypto/hooks/useCryptoIdentity';
import {
  mapCryptoError,
  passphraseSetupSchema,
  unlockPassphraseSchema,
} from '@/features/crypto/types/cryptoTypes';
import { useOnlineStatus } from '@/lib/online';

export interface ChatPasswordDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId: string;
  onUnlocked?: () => void;
}

export function ChatPasswordDialog({
  open,
  onOpenChange,
  userId,
  onUnlocked,
}: ChatPasswordDialogProps) {
  const isOnline = useOnlineStatus();
  const userKeysQuery = useMyUserKeys(userId || null);
  const setupMutation = useSetupIdentityMutation(userId);
  const unlockMutation = useUnlockIdentityMutation(userId);

  const isSetupMode = !userKeysQuery.data;

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [acknowledgedLoss, setAcknowledgedLoss] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [resetOpen, setResetOpen] = useState(false);

  function resetFormState() {
    setPassword('');
    setConfirmPassword('');
    setAcknowledgedLoss(false);
    setFieldErrors({});
    setFormError(null);
  }

  async function handleSubmit() {
    setFieldErrors({});
    setFormError(null);
    if (!isOnline) {
      setFormError('You are offline. Reconnect to unlock your chats.');
      return;
    }

    if (isSetupMode) {
      const parsed = passphraseSetupSchema.safeParse({
        passphrase: password,
        confirmPassphrase: confirmPassword,
        acknowledgedLoss,
      });
      if (!parsed.success) {
        const nextErrors: Record<string, string> = {};
        for (const issue of parsed.error.issues) {
          const field = String(issue.path[0] ?? 'form');
          if (!nextErrors[field]) nextErrors[field] = issue.message;
        }
        setFieldErrors(nextErrors);
        return;
      }
      try {
        await setupMutation.mutateAsync(parsed.data.passphrase);
        resetFormState();
        onUnlocked?.();
        onOpenChange(false);
      } catch (err: unknown) {
        setFormError(mapCryptoError(err));
      }
      return;
    }

    const parsed = unlockPassphraseSchema.safeParse({ passphrase: password });
    if (!parsed.success) {
      setFieldErrors({
        passphrase: parsed.error.issues[0]?.message ?? 'Enter your chat password.',
      });
      return;
    }
    if (!userKeysQuery.data) {
      setFormError('Could not load your chat profile. Try again.');
      return;
    }

    try {
      await unlockMutation.mutateAsync({
        passphrase: parsed.data.passphrase,
        payload: userKeysQuery.data,
      });
      resetFormState();
      showToast({ title: 'Chats unlocked', tone: 'success' });
      onUnlocked?.();
      onOpenChange(false);
    } catch (err: unknown) {
      setFormError(mapCryptoError(err));
    }
  }

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (!next) resetFormState();
          onOpenChange(next);
        }}
        title={
          userKeysQuery.isLoading
            ? 'Checking chat access'
            : isSetupMode
              ? 'Create a chat password'
              : 'Enter your chat password'
        }
        description={
          userKeysQuery.isLoading
            ? 'Loading your chat settings...'
            : isSetupMode
              ? 'Your chat password keeps messages private across devices — if lost, past chats cannot be recovered.'
              : 'Enter your chat password once on this device to open your private messages.'
        }
      >
        {userKeysQuery.isLoading ? (
          <div className="flex flex-col gap-3 py-2">
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full" />
          </div>
        ) : (
          <ChatPasswordFields
            isSetupMode={isSetupMode}
            isOnline={isOnline}
            busy={setupMutation.isPending || unlockMutation.isPending}
            password={password}
            confirmPassword={confirmPassword}
            acknowledgedLoss={acknowledgedLoss}
            fieldErrors={fieldErrors}
            formError={formError}
            onPasswordChange={setPassword}
            onConfirmChange={setConfirmPassword}
            onAcknowledgedChange={setAcknowledgedLoss}
            onForgotClick={() => {
              onOpenChange(false);
              setResetOpen(true);
            }}
            onSubmit={() => {
              void handleSubmit();
            }}
          />
        )}
      </Dialog>

      <ResetKeysDialog
        open={resetOpen}
        onOpenChange={setResetOpen}
        userId={userId}
        isOnline={isOnline}
        onSuccess={() => {
          onUnlocked?.();
        }}
      />
    </>
  );
}
