import { AlertCircle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { ProfileForm } from '@/features/profile/components/ProfileForm';
import { SettingsShell } from '@/features/profile/components/SettingsShell';
import { useMyProfile } from '@/features/profile/hooks/useProfile';

export function ProfileSettingsPage() {
  const auth = useAuth();
  const userId = auth.user?.id ?? '';
  const profileQuery = useMyProfile(auth.user?.id ?? null);

  return (
    <SettingsShell title="Profile Settings">
      {profileQuery.isLoading ? (
        <div className="flex flex-col gap-4 rounded-[6px] border border-line bg-surface p-6">
          <Skeleton className="h-11 w-48" />
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-11 w-full" />
        </div>
      ) : profileQuery.isError || !profileQuery.data ? (
        <EmptyState
          icon={<AlertCircle className="h-5 w-5" />}
          title="Could not load profile"
          description="Verify your connection and retry loading your profile."
          action={
            <Button
              variant="primary"
              icon={<RefreshCw className="h-4 w-4" />}
              onClick={() => {
                void profileQuery.refetch();
              }}
            >
              Retry
            </Button>
          }
        />
      ) : (
        <ProfileForm key={profileQuery.data.username} profile={profileQuery.data} userId={userId} />
      )}
    </SettingsShell>
  );
}
