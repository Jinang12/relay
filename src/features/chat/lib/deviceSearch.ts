import type { InfiniteData, QueryClient } from '@tanstack/react-query';
import { fetchMessagesPageApi } from '@/features/chat/api/messageApi';
import type { MessagePageResult } from '@/features/chat/hooks/threadCacheHelpers';
import type { ConversationSummary, DecryptedMessage } from '@/features/chat/types/chatTypes';
import type { UnlockedIdentity } from '@/lib/crypto/identity';

export interface DeviceMessageHit {
  messageId: number;
  conversationId: string;
  conversationName: string;
  text: string;
  createdAt: string;
}

export async function searchDecryptedMessagesOnDevice(params: {
  query: string;
  conversations: ConversationSummary[];
  userId: string;
  identity: UnlockedIdentity | null;
  queryClient: QueryClient;
}): Promise<DeviceMessageHit[]> {
  const needle = params.query.trim().toLowerCase();
  if (needle.length < 2 || !params.identity || !params.userId) return [];

  const hits: DeviceMessageHit[] = [];
  const targets = params.conversations.slice(0, 10);

  for (const chat of targets) {
    const cached = params.queryClient.getQueryData<InfiniteData<MessagePageResult, number | null>>([
      'messages',
      chat.conversationId,
      true,
    ]);
    let msgs: DecryptedMessage[] = cached ? cached.pages.flatMap((p) => p.items) : [];
    if (msgs.length === 0) {
      try {
        const fetched = await fetchMessagesPageApi({
          conversationId: chat.conversationId,
          beforeId: null,
          limit: 25,
          myUserId: params.userId,
          myIdentity: params.identity,
        });
        msgs = fetched.items;
      } catch {
        continue;
      }
    }

    for (const msg of msgs) {
      if (msg.deletedAt || msg.decryptStatus !== 'ok' || msg.kind === 'system') continue;
      if (msg.text.toLowerCase().includes(needle)) {
        hits.push({
          messageId: msg.id,
          conversationId: chat.conversationId,
          conversationName: chat.displayName,
          text: msg.text,
          createdAt: msg.createdAt,
        });
      }
    }
  }

  return hits
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 12);
}
