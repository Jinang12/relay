import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  disablePushNotificationsApi,
  enablePushNotificationsApi,
  fetchPushStatusApi,
} from '@/features/notifications/api/pushApi';

export function usePushStatus(userId: string | null) {
  return useQuery({
    queryKey: ['push-status', userId],
    enabled: Boolean(userId),
    queryFn: () => fetchPushStatusApi(userId ?? ''),
    staleTime: 30_000,
  });
}

export function useEnablePushMutation(userId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => enablePushNotificationsApi(userId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['push-status', userId] });
    },
  });
}

export function useDisablePushMutation(userId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => disablePushNotificationsApi(userId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['push-status', userId] });
    },
  });
}
