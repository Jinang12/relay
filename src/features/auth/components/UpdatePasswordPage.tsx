import { ArrowLeft, Lock, WifiOff } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { showToast } from '@/components/ui/toastStore';
import { updateUserPassword } from '@/features/auth/api/authApi';
import { mapAuthError, updatePasswordSchema } from '@/features/auth/types/authTypes';
import { useOnlineStatus } from '@/lib/online';

export function UpdatePasswordPage() {
  const navigate = useNavigate();
  const isOnline = useOnlineStatus();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit() {
    setFieldErrors({});
    setFormError(null);

    if (!isOnline) {
      setFormError('You are offline. Reconnect to update your password.');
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

    setSubmitting(true);
    try {
      await updateUserPassword(parsed.data.password);
      showToast({ title: 'Password updated', tone: 'success' });
      void navigate('/');
    } catch (err: unknown) {
      setFormError(mapAuthError(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-dvh flex-col bg-canvas text-ink">
      <header className="flex items-center justify-between border-b border-line bg-surface px-4 py-3 sm:px-6">
        <Link
          to="/auth"
          className="inline-flex min-h-11 items-center gap-2 rounded-[6px] border border-line bg-canvas px-3 text-[13px] leading-[18px] font-medium text-ink hover:bg-surface-subtle"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Sign in</span>
        </Link>
        <div className="flex items-center gap-2">
          <Lock className="h-4 w-4 text-muted" aria-hidden="true" />
          <span className="text-[15px] leading-[22px] font-semibold">Relay</span>
        </div>
      </header>

      {!isOnline && (
        <div
          role="status"
          className="flex items-center justify-center gap-2 border-b border-line bg-warning-surface px-4 py-2 text-[13px] leading-[18px] font-medium text-warning"
        >
          <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Offline. Password updates require an internet connection.</span>
        </div>
      )}

      <main className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center px-4 py-8">
        <section className="flex flex-col gap-5 rounded-[6px] border border-line bg-surface p-5 sm:p-6">
          <div className="flex flex-col gap-1">
            <h1 className="text-[22px] leading-[28px] font-semibold text-ink">
              Set a new password
            </h1>
            <p className="text-[13px] leading-[18px] text-muted">
              Choose a strong password of at least 10 characters.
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
              void handleSubmit();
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
              label="Confirm password"
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
              }}
              error={fieldErrors.confirmPassword}
            />
            <Button type="submit" variant="primary" loading={submitting} disabled={!isOnline}>
              Update password
            </Button>
          </form>
        </section>
      </main>
    </div>
  );
}
