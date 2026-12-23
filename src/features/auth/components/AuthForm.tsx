import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { showToast } from '@/components/ui/toastStore';
import {
  sendPasswordResetEmail,
  signInWithPassword,
  signUpWithPassword,
} from '@/features/auth/api/authApi';
import { AuthModeTabs } from '@/features/auth/components/AuthModeTabs';
import {
  type AuthMode,
  mapAuthError,
  resetRequestSchema,
  signInSchema,
  signUpSchema,
} from '@/features/auth/types/authTypes';

export interface AuthFormProps {
  mode: AuthMode;
  isOnline: boolean;
  onModeChange: (mode: AuthMode) => void;
}

export function AuthForm({ mode, isOnline, onModeChange }: AuthFormProps) {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function switchMode(next: AuthMode) {
    onModeChange(next);
    setFieldErrors({});
    setFormError(null);
    setNotice(null);
  }

  function applyZodIssues(issues: ReadonlyArray<{ path: PropertyKey[]; message: string }>) {
    const nextErrors: Record<string, string> = {};
    for (const issue of issues) {
      const key = String(issue.path[0] ?? 'form');
      if (!nextErrors[key]) nextErrors[key] = issue.message;
    }
    setFieldErrors(nextErrors);
  }

  async function submitReset() {
    const parsed = resetRequestSchema.safeParse({ email });
    if (!parsed.success) {
      applyZodIssues(parsed.error.issues);
      return;
    }
    await sendPasswordResetEmail(parsed.data.email);
    setNotice('If an account exists for that email, a reset link has been sent.');
    showToast({ title: 'Reset email requested', tone: 'success' });
  }

  async function submitSignIn() {
    const parsed = signInSchema.safeParse({ email, password });
    if (!parsed.success) {
      applyZodIssues(parsed.error.issues);
      return;
    }
    await signInWithPassword(parsed.data.email, parsed.data.password);
    void navigate('/');
  }

  async function submitSignUp() {
    const parsed = signUpSchema.safeParse({ email, password, confirmPassword });
    if (!parsed.success) {
      applyZodIssues(parsed.error.issues);
      return;
    }
    const res = await signUpWithPassword(parsed.data.email, parsed.data.password);
    if (res.needsConfirmation) {
      setNotice('Check your email to confirm your account, then sign in.');
    } else {
      void navigate('/onboarding');
    }
  }

  async function handleSubmit() {
    setFieldErrors({});
    setFormError(null);
    setNotice(null);
    if (!isOnline) {
      setFormError('You are offline. Reconnect to authenticate.');
      return;
    }
    setSubmitting(true);
    try {
      if (mode === 'reset') await submitReset();
      else if (mode === 'signin') await submitSignIn();
      else await submitSignUp();
    } catch (err: unknown) {
      setFormError(mapAuthError(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      {mode !== 'reset' && <AuthModeTabs mode={mode} onSelect={switchMode} />}

      {formError && (
        <div
          role="alert"
          className="rounded-[6px] border border-line bg-danger-surface px-3 py-2.5 text-[13px] leading-[18px] text-danger"
        >
          {formError}
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="rounded-[6px] border border-line bg-success-surface px-3 py-2.5 text-[13px] leading-[18px] text-success"
        >
          {notice}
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
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@domain.com"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
          }}
          error={fieldErrors.email}
        />

        {mode !== 'reset' && (
          <Input
            label="Password"
            type="password"
            autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
            placeholder={mode === 'signup' ? 'At least 10 characters' : 'Your password'}
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
            }}
            error={fieldErrors.password}
          />
        )}

        {mode === 'signup' && (
          <Input
            label="Confirm password"
            type="password"
            autoComplete="new-password"
            placeholder="Re-enter password"
            value={confirmPassword}
            onChange={(e) => {
              setConfirmPassword(e.target.value);
            }}
            error={fieldErrors.confirmPassword}
          />
        )}

        <Button type="submit" variant="primary" loading={submitting} disabled={!isOnline}>
          {mode === 'signin' ? 'Sign in' : mode === 'signup' ? 'Continue' : 'Send reset link'}
        </Button>
      </form>

      <div className="flex items-center justify-between border-t border-line pt-3">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            switchMode(mode === 'reset' ? 'signin' : 'reset');
          }}
        >
          {mode === 'reset' ? 'Back to sign in' : 'Forgot password?'}
        </Button>
      </div>
    </>
  );
}
