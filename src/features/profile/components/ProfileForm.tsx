import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { showToast } from '@/components/ui/toastStore';
import { AvatarPicker } from '@/features/profile/components/AvatarPicker';
import { UsernameField } from '@/features/profile/components/UsernameField';
import { useAvatarUrl, useUpdateProfileMutation } from '@/features/profile/hooks/useProfile';
import { useUsernameAvailability } from '@/features/profile/hooks/useUsernameAvailability';
import {
  mapProfileError,
  type ProfileRow,
  profileUpdateSchema,
} from '@/features/profile/types/profileTypes';
import { useOnlineStatus } from '@/lib/online';

export function ProfileForm({ profile, userId }: { profile: ProfileRow; userId: string }) {
  const isOnline = useOnlineStatus();
  const updateMutation = useUpdateProfileMutation(userId);
  const avatarUrlQuery = useAvatarUrl(profile.avatar_path);

  const [username, setUsername] = useState(profile.username);
  const [displayName, setDisplayName] = useState(profile.display_name);
  const [bio, setBio] = useState(profile.bio);
  const [avatarBlob, setAvatarBlob] = useState<Blob | null>(null);
  const [removeAvatar, setRemoveAvatar] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);

  const availability = useUsernameAvailability(username, profile.username, userId);

  async function handleSubmit() {
    setFieldErrors({});
    setFormError(null);

    if (!isOnline) {
      setFormError('You are offline. Reconnect to save your profile.');
      return;
    }

    const parsed = profileUpdateSchema.safeParse({ username, displayName, bio });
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
      await updateMutation.mutateAsync({
        username: parsed.data.username,
        displayName: parsed.data.displayName,
        bio: parsed.data.bio,
        currentAvatarPath: profile.avatar_path,
        avatarBlob,
        removeAvatar,
      });
      setAvatarBlob(null);
      setRemoveAvatar(false);
      showToast({ title: 'Profile updated', tone: 'success' });
    } catch (err: unknown) {
      setFormError(mapProfileError(err));
    }
  }

  return (
    <section className="flex flex-col gap-5 rounded-[6px] border border-line bg-surface p-5 sm:p-6">
      <div className="border-b border-line pb-3">
        <h2 className="text-[17px] leading-[24px] font-semibold text-ink">Public profile</h2>
        <p className="text-[13px] leading-[18px] text-muted">
          Visible to Relay contacts who search your handle or share a conversation.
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
        currentUrl={removeAvatar ? null : avatarUrlQuery.data}
        onCropped={(blob) => {
          setAvatarBlob(blob);
          if (blob) setRemoveAvatar(false);
        }}
        onRemove={() => {
          setAvatarBlob(null);
          setRemoveAvatar(true);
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
          value={displayName}
          onChange={(e) => {
            setDisplayName(e.target.value);
          }}
          error={fieldErrors.displayName}
        />

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <label
              htmlFor="profile-bio"
              className="text-[13px] leading-[18px] font-medium text-ink"
            >
              Bio
            </label>
            <span className="font-mono text-[12px] leading-[16px] text-muted tabular-nums">
              {bio.length}/280
            </span>
          </div>
          <textarea
            id="profile-bio"
            rows={3}
            maxLength={280}
            value={bio}
            onChange={(e) => {
              setBio(e.target.value);
            }}
            placeholder="Optional short note"
            className="w-full rounded-[6px] border border-line bg-surface px-3 py-2 text-[15px] leading-[22px] text-ink placeholder:text-muted focus:border-accent focus:outline-none"
          />
          {fieldErrors.bio && (
            <p role="alert" className="text-[13px] leading-[18px] text-danger">
              {fieldErrors.bio}
            </p>
          )}
        </div>

        <div className="flex justify-end">
          <Button
            type="submit"
            variant="primary"
            loading={updateMutation.isPending}
            disabled={!isOnline || availability.status === 'checking'}
          >
            Save profile
          </Button>
        </div>
      </form>
    </section>
  );
}
