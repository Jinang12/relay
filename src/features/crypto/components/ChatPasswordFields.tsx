import { Lock } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

export interface ChatPasswordFieldsProps {
  isSetupMode: boolean;
  isOnline: boolean;
  busy: boolean;
  password: string;
  confirmPassword: string;
  acknowledgedLoss: boolean;
  fieldErrors: Record<string, string>;
  formError: string | null;
  onPasswordChange: (value: string) => void;
  onConfirmChange: (value: string) => void;
  onAcknowledgedChange: (value: boolean) => void;
  onForgotClick: () => void;
  onSubmit: () => void;
}

export function ChatPasswordFields({
  isSetupMode,
  isOnline,
  busy,
  password,
  confirmPassword,
  acknowledgedLoss,
  fieldErrors,
  formError,
  onPasswordChange,
  onConfirmChange,
  onAcknowledgedChange,
  onForgotClick,
  onSubmit,
}: ChatPasswordFieldsProps) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
      className="flex flex-col gap-4"
      noValidate
    >
      {formError && (
        <p
          role="alert"
          className="rounded-[6px] border border-line bg-danger-surface px-3 py-2 text-[13px] leading-[18px] text-danger"
        >
          {formError}
        </p>
      )}

      <Input
        label="Chat password"
        type="password"
        autoComplete={isSetupMode ? 'new-password' : 'current-password'}
        placeholder={isSetupMode ? 'At least 12 characters' : 'Enter chat password'}
        leadingIcon={<Lock className="h-4 w-4" />}
        value={password}
        onChange={(e) => {
          onPasswordChange(e.target.value);
        }}
        error={fieldErrors.passphrase}
      />

      {isSetupMode && (
        <>
          <Input
            label="Confirm chat password"
            type="password"
            autoComplete="new-password"
            placeholder="Re-enter chat password"
            value={confirmPassword}
            onChange={(e) => {
              onConfirmChange(e.target.value);
            }}
            error={fieldErrors.confirmPassphrase}
          />

          <label className="flex min-h-11 cursor-pointer items-start gap-2.5 rounded-[6px] border border-line bg-canvas px-3 py-2.5 text-[13px] leading-[18px] text-ink">
            <input
              type="checkbox"
              checked={acknowledgedLoss}
              onChange={(e) => {
                onAcknowledgedChange(e.target.checked);
              }}
              className="mt-0.5 h-4 w-4 shrink-0 accent-accent"
            />
            <span>I understand losing this password forfeits past chats.</span>
          </label>
          {fieldErrors.acknowledgedLoss && (
            <p role="alert" className="-mt-2 text-[13px] leading-[18px] text-danger">
              {fieldErrors.acknowledgedLoss}
            </p>
          )}
        </>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        {!isSetupMode ? (
          <Button type="button" variant="ghost" size="sm" onClick={onForgotClick}>
            Forgot chat password?
          </Button>
        ) : (
          <span />
        )}
        <Button type="submit" variant="primary" loading={busy} disabled={!isOnline}>
          {isSetupMode ? 'Continue' : 'Unlock chats'}
        </Button>
      </div>
    </form>
  );
}
