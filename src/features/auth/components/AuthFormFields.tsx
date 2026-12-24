import { AnimatePresence, motion } from 'motion/react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import type { AuthMode } from '@/features/auth/types/authTypes';
import {
  ERROR_SHAKE,
  ERROR_SHAKE_TRANSITION,
  STEP_SLIDE_MOTION,
  TRANSITION_FAST_FADE,
} from '@/lib/motion';

export function AuthFormFields({
  mode,
  shaking,
  email,
  password,
  confirmPassword,
  fieldErrors,
  submitting,
  isOnline,
  onEmailChange,
  onPasswordChange,
  onConfirmPasswordChange,
  onSubmit,
}: {
  mode: AuthMode;
  shaking: boolean;
  email: string;
  password: string;
  confirmPassword: string;
  fieldErrors: Record<string, string>;
  submitting: boolean;
  isOnline: boolean;
  onEmailChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onConfirmPasswordChange: (value: string) => void;
  onSubmit: () => void;
}) {
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.form
        key={mode}
        initial={STEP_SLIDE_MOTION.initial}
        animate={shaking ? { opacity: 1, ...ERROR_SHAKE } : STEP_SLIDE_MOTION.animate}
        exit={STEP_SLIDE_MOTION.exit}
        transition={shaking ? ERROR_SHAKE_TRANSITION : TRANSITION_FAST_FADE}
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit();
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
            onEmailChange(e.target.value);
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
              onPasswordChange(e.target.value);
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
              onConfirmPasswordChange(e.target.value);
            }}
            error={fieldErrors.confirmPassword}
          />
        )}

        <Button type="submit" variant="primary" loading={submitting} disabled={!isOnline}>
          {mode === 'signin' ? 'Sign in' : mode === 'signup' ? 'Continue' : 'Send reset link'}
        </Button>
      </motion.form>
    </AnimatePresence>
  );
}
