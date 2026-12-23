import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'motion/react';
import { useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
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
            <Routes>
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
          </BrowserRouter>
          <ToastViewport />
        </TooltipProvider>
      </MotionConfig>
    </QueryClientProvider>
  );
}
