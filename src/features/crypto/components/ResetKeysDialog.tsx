import { AlertTriangle } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Input } from '@/components/ui/Input';
import { showToast } from '@/components/ui/toastStore';
import { useResetIdentityMutation } from '@/features/crypto/hooks/useCryptoIdentity';
import { mapCryptoError, resetKeysSchema } from '@/features/crypto/types/cryptoTypes';

export interface ResetKeysDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId: string;
  isOnline: boolean;
  onSuccess: () => void;
}

export function ResetKeysDialog({
  open,
  onOpenChange,
  userId,
  isOnline,
  onSuccess,
}: ResetKeysDialogProps) {
  const resetMutation = useResetIdentityMutation(userId);
  const [passphrase, setPassphrase] = useState('');
  const [confirmPassphrase, setConfirmPassphrase] = useState('');
  const [confirmationText, setConfirmationText] = useState('');
  const [acknowledgedLoss, setAcknowledgedLoss] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);

  async function handleConfirmReset() {
    setFieldErrors({});
    setFormError(null);
    if (!isOnline) {
      setFormError('You are offline. Reconnect to reset your chat password.');
      return;
    }

    const parsed = resetKeysSchema.safeParse({
      passphrase,
      confirmPassphrase,
      confirmationText,
      acknowledgedLoss,
    });
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? 'form');
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      }
      setFieldErrors(nextErrors);
      return;
    }

    try {
      await resetMutation.mutateAsync(parsed.data.passphrase);
      setPassphrase('');
      setConfirmPassphrase('');
      setConfirmationText('');
      setAcknowledgedLoss(false);
      showToast({ title: 'Chat password reset', tone: 'warning' });
      onOpenChange(false);
      onSuccess();
    } catch (err: unknown) {
      setFormError(mapCryptoError(err));
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Reset chat password"
      description="Create a new chat password to keep chatting on future messages."
      footer={
        <>
          <Button
            variant="ghost"
            onClick={() => {
              onOpenChange(false);
            }}
          >
            Cancel
          </Button>
          <Button
            variant="danger"
            loading={resetMutation.isPending}
            disabled={!isOnline}
            onClick={() => {
              void handleConfirmReset();
            }}
          >
            Reset chat password
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        <div
          role="alert"
          className="flex items-start gap-2 rounded-[6px] border border-line bg-danger-surface px-3 py-2.5 text-[13px] leading-[18px] text-danger"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            If you reset your chat password, earlier messages can no longer be read and contacts may
            be asked to recheck your security code.
          </span>
        </div>

        {formError && (
          <p role="alert" className="text-[13px] leading-[18px] text-danger">
            {formError}
          </p>
        )}

        <Input
          label="New chat password"
          type="password"
          autoComplete="new-password"
          placeholder="At least 12 characters"
          value={passphrase}
          onChange={(e) => {
            setPassphrase(e.target.value);
          }}
          error={fieldErrors.passphrase}
        />

        <Input
          label="Confirm chat password"
          type="password"
          autoComplete="new-password"
          value={confirmPassphrase}
          onChange={(e) => {
            setConfirmPassphrase(e.target.value);
          }}
          error={fieldErrors.confirmPassphrase}
        />

        <Input
          label="Type RESET to confirm"
          placeholder="RESET"
          value={confirmationText}
          onChange={(e) => {
            setConfirmationText(e.target.value);
          }}
          error={fieldErrors.confirmationText}
        />

        <label className="flex min-h-11 cursor-pointer items-start gap-2.5 rounded-[6px] border border-line bg-canvas px-3 py-2 text-[13px] leading-[18px] text-ink">
          <input
            type="checkbox"
            checked={acknowledgedLoss}
            onChange={(e) => {
              setAcknowledgedLoss(e.target.checked);
            }}
            className="mt-0.5 h-4 w-4 shrink-0 accent-accent"
          />
          <span>I understand earlier messages will no longer open.</span>
        </label>
        {fieldErrors.acknowledgedLoss && (
          <p role="alert" className="-mt-1 text-[13px] leading-[18px] text-danger">
            {fieldErrors.acknowledgedLoss}
          </p>
        )}
      </div>
    </Dialog>
  );
}
