import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createMyProfile,
  deleteAvatarObject,
  fetchMyProfile,
  getAvatarSignedUrl,
  updateMyProfile,
  uploadAvatarBlob,
} from '@/features/profile/api/profileApi';
import type { ProfileRow } from '@/features/profile/types/profileTypes';

export function useMyProfile(userId: string | null) {
  return useQuery<ProfileRow | null>({
    queryKey: ['profile', userId],
    queryFn: () => {
      if (!userId) {
        return Promise.resolve(null);
      }
      return fetchMyProfile(userId);
    },
    enabled: userId !== null,
    staleTime: 60_000,
  });
}

export function useAvatarUrl(avatarPath: string | null | undefined) {
  return useQuery<string | null>({
    queryKey: ['avatar-url', avatarPath ?? null],
    queryFn: () => {
      if (!avatarPath) {
        return Promise.resolve(null);
      }
      return getAvatarSignedUrl(avatarPath);
    },
    enabled: Boolean(avatarPath),
    staleTime: 45 * 60_000,
  });
}

export function useCreateProfileMutation(userId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      username: string;
      displayName: string;
      avatarBlob: Blob | null;
    }) => {
      const avatarPath = input.avatarBlob ? await uploadAvatarBlob(userId, input.avatarBlob) : null;
      return createMyProfile({
        id: userId,
        username: input.username,
        displayName: input.displayName,
        avatarPath,
      });
    },
    onSuccess: (profile) => {
      queryClient.setQueryData(['profile', userId], profile);
    },
  });
}

export function useUpdateProfileMutation(userId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      username: string;
      displayName: string;
      bio: string;
      currentAvatarPath: string | null;
      avatarBlob: Blob | null;
      removeAvatar: boolean;
    }) => {
      let nextAvatarPath = input.currentAvatarPath;
      if (input.avatarBlob) {
        nextAvatarPath = await uploadAvatarBlob(userId, input.avatarBlob);
      } else if (input.removeAvatar) {
        nextAvatarPath = null;
      }

      const updated = await updateMyProfile(userId, {
        username: input.username,
        displayName: input.displayName,
        bio: input.bio,
        avatarPath: nextAvatarPath,
      });

      if (input.currentAvatarPath && input.currentAvatarPath !== nextAvatarPath) {
        await deleteAvatarObject(input.currentAvatarPath).catch(() => undefined);
      }

      return updated;
    },
    onSuccess: (profile) => {
      queryClient.setQueryData(['profile', userId], profile);
      void queryClient.invalidateQueries({ queryKey: ['avatar-url'] });
    },
  });
}
