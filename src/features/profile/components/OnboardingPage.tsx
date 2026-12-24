import { Lock, LogOut, WifiOff } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { SuccessTickView } from '@/components/ui/SuccessTickView';
import { showToast } from '@/components/ui/toastStore';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { AvatarPicker } from '@/features/profile/components/AvatarPicker';
import { UsernameField } from '@/features/profile/components/UsernameField';
import { useCreateProfileMutation } from '@/features/profile/hooks/useProfile';
import { useUsernameAvailability } from '@/features/profile/hooks/useUsernameAvailability';
import { mapProfileError, onboardingSchema } from '@/features/profile/types/profileTypes';
import { SPRING_SOFT, STEP_SLIDE_MOTION, TRANSITION_FAST_FADE } from '@/lib/motion';
import { useOnlineStatus } from '@/lib/online';

export function OnboardingPage() {
  const navigate = useNavigate();
  const isOnline = useOnlineStatus();
  const auth = useAuth();
  const userId = auth.user?.id ?? '';
  const createMutation = useCreateProfileMutation(userId);

  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [avatarBlob, setAvatarBlob] = useState<Blob | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [completed, setCompleted] = useState(false);

  const availability = useUsernameAvailability(username, undefined, userId);

  async function handleSubmit() {
    setFieldErrors({});
    setFormError(null);
    if (!isOnline) {
      setFormError('You are offline. Reconnect to finish setting up your profile.');
      return;
    }

    const parsed = onboardingSchema.safeParse({ username, displayName });
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? 'form');
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      }
      setFieldErrors(nextErrors);
      return;
    }

    if (availability.status === 'taken') {
      setFieldErrors({ username: 'That username is already taken.' });
      return;
    }

    try {
      await createMutation.mutateAsync({
        username: parsed.data.username,
        displayName: parsed.data.displayName,
        avatarBlob,
      });
      setCompleted(true);
      showToast({ title: 'Profile ready', tone: 'success' });
      window.setTimeout(() => {
        void navigate('/');
      }, 220);
    } catch (err: unknown) {
      setFormError(mapProfileError(err));
    }
  }

  return (
    <div className="flex min-h-dvh flex-col bg-canvas text-ink">
      <header className="flex items-center justify-between border-b border-line bg-surface px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2">
          <Lock className="h-4 w-4 text-accent" aria-hidden="true" />
          <span className="text-[17px] leading-[24px] font-semibold">Relay</span>
        </div>
        <Button
          variant="ghost"
          size="sm"
          icon={<LogOut className="h-4 w-4" />}
          onClick={() => {
            void auth.signOut().then(() => navigate('/auth'));
          }}
        >
          Sign out
        </Button>
      </header>

      {!isOnline && (
        <div
          role="status"
          className="flex items-center justify-center gap-2 border-b border-line bg-warning-surface px-4 py-2 text-[13px] leading-[18px] font-medium text-warning"
        >
          <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Offline. Reconnect to finish onboarding.</span>
        </div>
      )}

      <main className="mx-auto flex w-full max-w-[460px] flex-1 flex-col justify-center px-4 py-8 pb-[calc(32px+env(safe-area-inset-bottom))]">
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={SPRING_SOFT}
          className="flex flex-col gap-5 rounded-[12px] border border-line bg-surface p-5 sm:p-6"
        >
          <AnimatePresence mode="wait" initial={false}>
            {completed ? (
              <SuccessTickView key="done" label="Welcome to Relay" />
            ) : (
              <motion.div
                key="form"
                initial={STEP_SLIDE_MOTION.initial}
                animate={STEP_SLIDE_MOTION.animate}
                exit={STEP_SLIDE_MOTION.exit}
                transition={TRANSITION_FAST_FADE}
                className="flex flex-col gap-5"
              >
                <div className="flex flex-col gap-1">
                  <h1 className="text-[22px] leading-[28px] font-semibold text-ink">
                    Complete your profile
                  </h1>
                  <p className="text-[13px] leading-[18px] text-muted">
                    Choose a handle and optional photo so friends can find you.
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

                <AvatarPicker
                  name={displayName || username}
                  onCropped={(blob) => {
                    setAvatarBlob(blob);
                  }}
                />

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void handleSubmit();
                  }}
                  className="flex flex-col gap-4"
                  noValidate
                >
                  <UsernameField
                    value={username}
                    onChange={setUsername}
                    status={availability.status}
                    error={fieldErrors.username}
                  />

                  <Input
                    label="Display name"
                    placeholder="Elena Vance"
                    autoComplete="name"
                    value={displayName}
                    onChange={(e) => {
                      setDisplayName(e.target.value);
                    }}
                    error={fieldErrors.displayName}
                  />

                  <Button
                    type="submit"
                    variant="primary"
                    loading={createMutation.isPending}
                    disabled={!isOnline || availability.status === 'checking'}
                  >
                    Finish setup
                  </Button>
                </form>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.section>
      </main>
    </div>
  );
}
