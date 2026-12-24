import { useMemo, useState } from 'react';
import type { GroupMemberInfo } from '@/features/chat/types/chatTypes';

interface MentionMatch {
  startIndex: number;
  endIndex: number;
  query: string;
}

function findActiveMention(text: string, cursorPos: number): MentionMatch | null {
  const before = text.slice(0, cursorPos);
  const match = /(?:^|\s)@([a-zA-Z0-9_.-]*)$/.exec(before);
  if (!match) return null;
  const query = match[1] ?? '';
  const atIndex = before.lastIndexOf('@');
  if (atIndex < 0) return null;
  return { startIndex: atIndex, endIndex: cursorPos, query: query.toLowerCase() };
}

export function useMentionState({
  draft,
  candidates,
  onApplyDraft,
}: {
  draft: string;
  candidates: GroupMemberInfo[];
  onApplyDraft: (nextText: string, nextCursorPos: number) => void;
}) {
  const [cursorPos, setCursorPos] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const [dismissedAt, setDismissedAt] = useState<number | null>(null);

  const match = useMemo(() => {
    if (candidates.length === 0) return null;
    const found = findActiveMention(draft, cursorPos);
    if (!found || found.startIndex === dismissedAt) return null;
    return found;
  }, [candidates.length, cursorPos, dismissedAt, draft]);

  const filtered = useMemo(() => {
    if (!match) return [];
    return candidates
      .filter(
        (m) =>
          m.username.toLowerCase().includes(match.query) ||
          m.displayName.toLowerCase().includes(match.query),
      )
      .slice(0, 6);
  }, [candidates, match]);

  const safeIndex = filtered.length > 0 ? Math.min(activeIndex, filtered.length - 1) : 0;

  function selectMember(member: GroupMemberInfo) {
    if (!match) return;
    const insertion = `@${member.username} `;
    const nextText = `${draft.slice(0, match.startIndex)}${insertion}${draft.slice(match.endIndex)}`;
    const nextPos = match.startIndex + insertion.length;
    setActiveIndex(0);
    setDismissedAt(null);
    setCursorPos(nextPos);
    onApplyDraft(nextText, nextPos);
  }

  function handleMentionKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>): boolean {
    if (filtered.length === 0) return false;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % filtered.length);
      return true;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + filtered.length) % filtered.length);
      return true;
    }
    if (e.key === 'Enter' || e.key === 'Tab') {
      const picked = filtered[safeIndex];
      if (picked) {
        e.preventDefault();
        selectMember(picked);
        return true;
      }
    }
    if (e.key === 'Escape' && match) {
      e.preventDefault();
      setDismissedAt(match.startIndex);
      return true;
    }
    return false;
  }

  function updateCursor(pos: number | null | undefined) {
    setDismissedAt(null);
    setCursorPos(pos ?? 0);
  }

  return {
    candidates: filtered,
    activeIndex: safeIndex,
    selectMember,
    handleMentionKeyDown,
    updateCursor,
  };
}
