import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { Dialog } from '@/components/ui/Dialog';
import { Skeleton } from '@/components/ui/Skeleton';
import { SuccessTickView } from '@/components/ui/SuccessTickView';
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
import { STEP_SLIDE_MOTION, TRANSITION_FAST_FADE } from '@/lib/motion';
import { useOnlineStatus } from '@/lib/online';

export interface ChatPasswordDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId: string;
  onUnlocked?: () => void;
}

export function ChatPasswordDialog({ open, onOpenChange, userId, onUnlocked }: ChatPasswordDialogProps) {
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
  const [stepDone, setStepDone] = useState(false);

  function resetFormState() {
    setPassword('');
    setConfirmPassword('');
    setAcknowledgedLoss(false);
    setFieldErrors({});
    setFormError(null);
    setStepDone(false);
  }

  function finishWithTick() {
    setStepDone(true);
    window.setTimeout(() => {
      resetFormState();
      onUnlocked?.();
      onOpenChange(false);
    }, 220);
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
        finishWithTick();
      } catch (err: unknown) {
        setFormError(mapCryptoError(err));
      }
      return;
    }
    const parsed = unlockPassphraseSchema.safeParse({ passphrase: password });
    if (!parsed.success) {
      setFieldErrors({ passphrase: parsed.error.issues[0]?.message ?? 'Enter your chat password.' });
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
      showToast({ title: 'Chats unlocked', tone: 'success' });
      finishWithTick();
    } catch (err: unknown) {
      setFormError(mapCryptoError(err));
    }
  }

  const stepKey = userKeysQuery.isLoading ? 'loading' : stepDone ? 'done' : isSetupMode ? 'setup' : 'unlock';
  const dialogTitle = userKeysQuery.isLoading
    ? 'Checking chat access'
    : isSetupMode
      ? 'Create a chat password'
      : 'Enter your chat password';
  const dialogDescription = userKeysQuery.isLoading
    ? 'Loading your chat settings...'
    : isSetupMode
      ? 'Your chat password keeps messages private across devices — if lost, past chats cannot be recovered.'
      : 'Enter your chat password once on this device to open your private messages.';

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (!next) resetFormState();
          onOpenChange(next);
        }}
        title={dialogTitle}
        description={dialogDescription}
      >
        <AnimatePresence mode="wait" initial={false}>
          {stepKey === 'loading' ? (
            <motion.div
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={TRANSITION_FAST_FADE}
              className="flex flex-col gap-3 py-2"
            >
              <Skeleton className="h-11 w-full" />
              <Skeleton className="h-11 w-full" />
            </motion.div>
          ) : stepKey === 'done' ? (
            <SuccessTickView key="done" label="Chats ready" />
          ) : (
            <motion.div
              key={stepKey}
              initial={STEP_SLIDE_MOTION.initial}
              animate={STEP_SLIDE_MOTION.animate}
              exit={STEP_SLIDE_MOTION.exit}
              transition={TRANSITION_FAST_FADE}
            >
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
            </motion.div>
          )}
        </AnimatePresence>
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
