import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { showToast } from '@/components/ui/toastStore';
import { updateUserPassword } from '@/features/auth/api/authApi';
import { mapAuthError, updatePasswordSchema } from '@/features/auth/types/authTypes';

export function AccountPasswordCard({ isOnline }: { isOnline: boolean }) {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [savingPassword, setSavingPassword] = useState(false);

  async function handlePasswordSubmit() {
    setFieldErrors({});
    setFormError(null);

    if (!isOnline) {
      setFormError('You are offline. Reconnect to change your password.');
      return;
    }

    const parsed = updatePasswordSchema.safeParse({ password, confirmPassword });
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? 'form');
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      }
      setFieldErrors(nextErrors);
      return;
    }

    setSavingPassword(true);
    try {
      await updateUserPassword(parsed.data.password);
      setPassword('');
      setConfirmPassword('');
      showToast({ title: 'Password updated', tone: 'success' });
    } catch (err: unknown) {
      setFormError(mapAuthError(err));
    } finally {
      setSavingPassword(false);
    }
  }

  return (
    <section className="flex flex-col gap-4 rounded-[6px] border border-line bg-surface p-5 sm:p-6">
      <div className="border-b border-line pb-3">
        <h2 className="text-[17px] leading-[24px] font-semibold text-ink">Password</h2>
        <p className="text-[13px] leading-[18px] text-muted">
          Rotate your account password across active devices.
        </p>
      </div>

      {formError && (
        <div
          role="alert"
          className="rounded-[6px] border border-line bg-danger-surface px-3 py-2.5 text-[13px] leading-[18px] text-danger"
        >
          {formError}
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void handlePasswordSubmit();
        }}
        className="flex flex-col gap-4"
        noValidate
      >
        <Input
          label="New password"
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
          }}
          error={fieldErrors.password}
        />
        <Input
          label="Confirm new password"
          type="password"
          autoComplete="new-password"
          value={confirmPassword}
          onChange={(e) => {
            setConfirmPassword(e.target.value);
          }}
          error={fieldErrors.confirmPassword}
        />
        <div className="flex justify-end">
          <Button type="submit" variant="primary" loading={savingPassword} disabled={!isOnline}>
            Update password
          </Button>
        </div>
      </form>
    </section>
  );
}
