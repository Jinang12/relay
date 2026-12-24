import {
  formatDateSeparator,
  isSameDay,
  shouldGroupMessages,
} from '@/features/chat/lib/chatFormatters';
import type {
  DecryptedMessage,
  GroupMemberInfo,
  PendingMessage,
} from '@/features/chat/types/chatTypes';

export type TimelineRow =
  | { kind: 'date'; key: string; label: string }
  | { kind: 'system'; key: string; message: DecryptedMessage }
  | { kind: 'message'; key: string; message: DecryptedMessage; groupedWithPrev: boolean }
  | { kind: 'pending'; key: string; pending: PendingMessage };

export function buildMessageTimelineRows(
  messages: DecryptedMessage[],
  pendingMessages: PendingMessage[],
): TimelineRow[] {
  const out: TimelineRow[] = [];
  let prevDate: Date | null = null;
  for (let i = 0; i < messages.length; i += 1) {
    const msg = messages[i];
    if (!msg) continue;
    const currDate = new Date(msg.createdAt);
    if (!prevDate || !isSameDay(prevDate, currDate)) {
      out.push({
        kind: 'date',
        key: `date-${msg.createdAt.slice(0, 10)}-${String(msg.id)}`,
        label: formatDateSeparator(msg.createdAt),
      });
    }
    prevDate = currDate;
    if (msg.kind === 'system') {
      out.push({ kind: 'system', key: `sys-${String(msg.id)}`, message: msg });
      continue;
    }
    const prevMsg = i > 0 ? messages[i - 1] : undefined;
    const groupedWithPrev = prevMsg?.kind !== 'system' && shouldGroupMessages(prevMsg, msg);
    out.push({ kind: 'message', key: `msg-${String(msg.id)}`, message: msg, groupedWithPrev });
  }
  for (const p of pendingMessages) {
    out.push({ kind: 'pending', key: `pending-${p.clientId}`, pending: p });
  }
  return out;
}

export function buildGroupReadLabels(
  members: GroupMemberInfo[],
  myUserId: string,
  ownMessageIds: number[],
): Map<number, string> {
  const result = new Map<number, string>();
  if (ownMessageIds.length === 0) return result;

  const readersByMsgId = new Map<number, string[]>();
  for (const member of members) {
    if (member.userId === myUserId || !member.lastReadMessageId) continue;
    let highestReadOwnId: number | null = null;
    for (const msgId of ownMessageIds) {
      if (member.lastReadMessageId >= msgId) {
        highestReadOwnId = msgId;
      }
    }
    if (highestReadOwnId !== null) {
      const existing = readersByMsgId.get(highestReadOwnId) ?? [];
      existing.push(member.displayName);
      readersByMsgId.set(highestReadOwnId, existing);
    }
  }

  for (const [msgId, names] of readersByMsgId.entries()) {
    if (names.length <= 2) {
      result.set(msgId, `Read by ${names.join(', ')}`);
    } else {
      result.set(msgId, `Read by ${names.slice(0, 2).join(', ')} +${String(names.length - 2)}`);
    }
  }
  return result;
}

export function splitTextMentions(text: string): Array<{ text: string; isMention: boolean }> {
  const parts: Array<{ text: string; isMention: boolean }> = [];
  const regex = /(^|\s)(@[a-zA-Z0-9_.-]{2,32})/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null = regex.exec(text);

  while (match !== null) {
    const prefix = match[1] ?? '';
    const mentionToken = match[2] ?? '';
    const mentionStart = match.index + prefix.length;
    if (mentionStart > lastIndex) {
      parts.push({ text: text.slice(lastIndex, mentionStart), isMention: false });
    }
    parts.push({ text: mentionToken, isMention: true });
    lastIndex = mentionStart + mentionToken.length;
    match = regex.exec(text);
  }

  if (lastIndex < text.length) {
    parts.push({ text: text.slice(lastIndex), isMention: false });
  }
  return parts;
}
