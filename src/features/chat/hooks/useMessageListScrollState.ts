import { type RefObject, useEffect, useRef, useState } from 'react';

export function useMessageListScrollState({
  scrollRef,
  messageCount,
  isTyping,
  scrollToIndex,
}: {
  scrollRef: RefObject<HTMLDivElement | null>;
  messageCount: number;
  isTyping: boolean;
  scrollToIndex: (index: number, align?: 'center' | 'end') => void;
}) {
  const [awayFromBottom, setAwayFromBottom] = useState(false);
  const [seenCount, setSeenCount] = useState(messageCount);
  const [isScrolling, setIsScrolling] = useState(false);
  const lastCountRef = useRef(0);
  const scrollTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el || messageCount === 0) return;
    const isInitial = lastCountRef.current === 0;
    const delta = messageCount - lastCountRef.current;
    const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 220;
    if (isInitial || (delta > 0 && nearBottom) || isTyping) {
      scrollToIndex(messageCount - 1, 'end');
    }
    lastCountRef.current = messageCount;
  }, [isTyping, messageCount, scrollRef, scrollToIndex]);

  function handleScroll() {
    const el = scrollRef.current;
    if (!el) return;
    const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
    const away = distance > 180;
    setAwayFromBottom(away);
    if (!away) {
      setSeenCount(messageCount);
    }
    setIsScrolling(true);
    if (scrollTimerRef.current) window.clearTimeout(scrollTimerRef.current);
    scrollTimerRef.current = window.setTimeout(() => {
      setIsScrolling(false);
    }, 650);
  }

  function jumpToBottom() {
    if (messageCount > 0) {
      scrollToIndex(messageCount - 1, 'end');
    }
    setAwayFromBottom(false);
    setSeenCount(messageCount);
  }

  const unseenWhileAway = awayFromBottom ? Math.max(0, messageCount - seenCount) : 0;

  return { awayFromBottom, unseenWhileAway, isScrolling, handleScroll, jumpToBottom };
}
