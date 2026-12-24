import { useMemo } from 'react';
import {
  type ConversationSummary,
  type GroupMemberInfo,
  isUserRecentlyActive,
} from '@/features/chat/types/chatTypes';

export function useGroupPresenceState(params: {
  chat: ConversationSummary;
  myUserId: string;
  rawMembers: GroupMemberInfo[];
  liveReadByUser: Record<string, number>;
  onlineUserIds: string[];
  typingUserIds: string[];
}) {
  const { chat, myUserId, rawMembers, liveReadByUser, onlineUserIds, typingUserIds } = params;

  const members = useMemo(
    () =>
      rawMembers.map((m) => ({
        ...m,
        lastReadMessageId:
          Math.max(m.lastReadMessageId ?? 0, liveReadByUser[m.userId] ?? 0) || null,
      })),
    [liveReadByUser, rawMembers],
  );

  const onlineMemberCount = useMemo(
    () =>
      members.filter(
        (m) =>
          m.userId !== myUserId &&
          (onlineUserIds.includes(m.userId) || isUserRecentlyActive(m.lastSeenAt)),
      ).length,
    [members, myUserId, onlineUserIds],
  );

  const isPeerOnline =
    chat.type === 'group'
      ? onlineMemberCount > 0
      : (chat.otherUserId ? onlineUserIds.includes(chat.otherUserId) : false) ||
        isUserRecentlyActive(chat.otherLastSeenAt);

  const effectivePeerReadId =
    Math.max(
      chat.otherUserId ? (liveReadByUser[chat.otherUserId] ?? 0) : 0,
      chat.otherLastReadMessageId ?? 0,
    ) || null;

  const isPeerTyping =
    chat.type === 'group'
      ? typingUserIds.length > 0
      : chat.otherUserId
        ? typingUserIds.includes(chat.otherUserId)
        : false;

  return { members, onlineMemberCount, isPeerOnline, effectivePeerReadId, isPeerTyping };
}
