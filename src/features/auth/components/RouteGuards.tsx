import { AlertCircle, RefreshCw } from 'lucide-react';
import type { ReactNode } from 'react';
import { Navigate } from 'react-router';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { useHydrateIdentity } from '@/features/crypto/hooks/useCryptoIdentity';
import { useMyProfile } from '@/features/profile/hooks/useProfile';
import { mapProfileError } from '@/features/profile/types/profileTypes';

function FullScreenLoading() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-canvas p-4">
      <div className="flex w-full max-w-md flex-col gap-3 rounded-[6px] border border-line bg-surface p-6">
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-11 w-full" />
        <Skeleton className="h-11 w-full" />
      </div>
    </div>
  );
}

function FullScreenError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-canvas p-4">
      <EmptyState
        className="w-full max-w-md"
        icon={<AlertCircle className="h-5 w-5" />}
        title="Unable to load session"
        description={message}
        action={
          <Button variant="primary" icon={<RefreshCw className="h-4 w-4" />} onClick={onRetry}>
            Retry
          </Button>
        }
      />
    </div>
  );
}

export function RequireAppAccess({ children }: { children: ReactNode }) {
  const auth = useAuth();
  const userId = auth.user?.id ?? null;
  const profileQuery = useMyProfile(userId);
  const hydrated = useHydrateIdentity(userId);

  if (auth.isLoading) return <FullScreenLoading />;
  if (auth.error) return <FullScreenError message={auth.error} onRetry={auth.retry} />;
  if (!auth.user) return <Navigate to="/auth" replace />;
  if (profileQuery.isLoading || hydrated.hydrating) return <FullScreenLoading />;
  if (profileQuery.isError) {
    return (
      <FullScreenError
        message={mapProfileError(profileQuery.error)}
        onRetry={() => {
          void profileQuery.refetch();
        }}
      />
    );
  }
  if (!profileQuery.data) return <Navigate to="/onboarding" replace />;
  return <>{children}</>;
}

export function RequireOnboardingAccess({ children }: { children: ReactNode }) {
  const auth = useAuth();
  const profileQuery = useMyProfile(auth.user?.id ?? null);

  if (auth.isLoading) return <FullScreenLoading />;
  if (auth.error) return <FullScreenError message={auth.error} onRetry={auth.retry} />;
  if (!auth.user) return <Navigate to="/auth" replace />;
  if (profileQuery.isLoading) return <FullScreenLoading />;
  if (profileQuery.isError) {
    return (
      <FullScreenError
        message={mapProfileError(profileQuery.error)}
        onRetry={() => {
          void profileQuery.refetch();
        }}
      />
    );
  }
  if (profileQuery.data) return <Navigate to="/" replace />;
  return <>{children}</>;
}

export function PublicAuthRoute({ children }: { children: ReactNode }) {
  const auth = useAuth();
  const userId = auth.user?.id ?? null;
  const profileQuery = useMyProfile(userId);

  if (auth.isLoading) return <FullScreenLoading />;
  if (auth.user) {
    if (profileQuery.isLoading) return <FullScreenLoading />;
    if (!profileQuery.isError && !profileQuery.data) return <Navigate to="/onboarding" replace />;
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
}
