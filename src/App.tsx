import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router';
import { AppHome } from '@/components/AppHome';
import { ToastViewport } from '@/components/ui/Toast';
import { TooltipProvider } from '@/components/ui/Tooltip';
import { AuthScreen } from '@/features/auth/components/AuthScreen';
import {
  PublicAuthRoute,
  RequireAppAccess,
  RequireOnboardingAccess,
} from '@/features/auth/components/RouteGuards';
import { UpdatePasswordPage } from '@/features/auth/components/UpdatePasswordPage';
import { PrivacySettingsPage } from '@/features/crypto/components/PrivacySettingsPage';
import { AccountSettingsPage } from '@/features/profile/components/AccountSettingsPage';
import { OnboardingPage } from '@/features/profile/components/OnboardingPage';
import { ProfileSettingsPage } from '@/features/profile/components/ProfileSettingsPage';
import { ROUTE_PAGE_MOTION, TRANSITION_FAST_FADE } from '@/lib/motion';

function AnimatedRoutes() {
  const location = useLocation();
  const routeKey = location.pathname.startsWith('/settings') ? '/settings' : location.pathname;

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={routeKey}
        initial={ROUTE_PAGE_MOTION.initial}
        animate={ROUTE_PAGE_MOTION.animate}
        exit={ROUTE_PAGE_MOTION.exit}
        transition={TRANSITION_FAST_FADE}
        className="min-h-dvh"
      >
        <Routes location={location}>
          <Route
            path="/auth"
            element={
              <PublicAuthRoute>
                <AuthScreen />
              </PublicAuthRoute>
            }
          />
          <Route path="/auth/update-password" element={<UpdatePasswordPage />} />
          <Route
            path="/onboarding"
            element={
              <RequireOnboardingAccess>
                <OnboardingPage />
              </RequireOnboardingAccess>
            }
          />
          <Route
            path="/"
            element={
              <RequireAppAccess>
                <AppHome />
              </RequireAppAccess>
            }
          />
          <Route
            path="/settings/profile"
            element={
              <RequireAppAccess>
                <ProfileSettingsPage />
              </RequireAppAccess>
            }
          />
          <Route
            path="/settings/account"
            element={
              <RequireAppAccess>
                <AccountSettingsPage />
              </RequireAppAccess>
            }
          />
          <Route
            path="/settings/privacy"
            element={
              <RequireAppAccess>
                <PrivacySettingsPage />
              </RequireAppAccess>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </motion.div>
    </AnimatePresence>
  );
}

export function App() {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            retry: 1,
            refetchOnWindowFocus: false,
          },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <MotionConfig reducedMotion="user">
        <TooltipProvider>
          <BrowserRouter>
            <AnimatedRoutes />
          </BrowserRouter>
          <ToastViewport />
        </TooltipProvider>
      </MotionConfig>
    </QueryClientProvider>
  );
}
