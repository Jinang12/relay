import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { hasMyConversationKeyApi } from '@/features/crypto/api/conversationKeyApi';
import type { UnlockedIdentity } from '@/lib/crypto/identity';

export function useGroupKeySync(params: {
  conversationId: string;
  conversationType: 'direct' | 'group';
  currentKeyVersion: number;
  myUserId: string;
  myIdentity: UnlockedIdentity | null;
  requestMissingKey: () => void;
}) {
  const {
    conversationId,
    conversationType,
    currentKeyVersion,
    myUserId,
    myIdentity,
    requestMissingKey,
  } = params;
  const requestedKeyRef = useRef<string | null>(null);

  const keyCheckQuery = useQuery({
    queryKey: ['my-conv-key-check', conversationId, currentKeyVersion, Boolean(myIdentity)],
    enabled: conversationType === 'group' && Boolean(myIdentity),
    queryFn: () => hasMyConversationKeyApi(conversationId, currentKeyVersion, myUserId),
    staleTime: 10_000,
  });

  const missingCurrentKey =
    conversationType === 'group' && Boolean(myIdentity) && keyCheckQuery.data === false;

  useEffect(() => {
    if (!missingCurrentKey) return;
    const token = `${conversationId}:${String(currentKeyVersion)}`;
    if (requestedKeyRef.current === token) return;
    requestedKeyRef.current = token;
    requestMissingKey();
  }, [conversationId, currentKeyVersion, missingCurrentKey, requestMissingKey]);

  return { missingCurrentKey };
}
