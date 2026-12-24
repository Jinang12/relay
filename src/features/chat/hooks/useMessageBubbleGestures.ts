import type { PanInfo } from 'motion/react';
import { useRef, useState } from 'react';
import type { DecryptedMessage } from '@/features/chat/types/chatTypes';

const EDIT_WINDOW_MS = 15 * 60_000;

export function useMessageBubbleGestures({
  message,
  isOwn,
  isDeleted,
  onReply,
}: {
  message: DecryptedMessage;
  isOwn: boolean;
  isDeleted: boolean;
  onReply: (message: DecryptedMessage) => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [canEditMenu, setCanEditMenu] = useState(false);
  const longPressTimerRef = useRef<number | null>(null);

  function openMenu() {
    if (isDeleted) return;
    const withinWindow = Date.now() - new Date(message.createdAt).getTime() <= EDIT_WINDOW_MS;
    setCanEditMenu(isOwn && message.kind === 'text' && withinWindow);
    setMenuOpen(true);
  }

  function clearLongPress() {
    if (longPressTimerRef.current) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  }

  function startLongPress(pointerType: string) {
    if (isDeleted || pointerType !== 'touch') return;
    clearLongPress();
    longPressTimerRef.current = window.setTimeout(() => {
      openMenu();
    }, 500);
  }

  function handleDragEnd(_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) {
    if (isDeleted) return;
    const threshold = isOwn ? info.offset.x <= -32 : info.offset.x >= 32;
    if (threshold) onReply(message);
  }

  return {
    menuOpen,
    setMenuOpen,
    canEditMenu,
    openMenu,
    clearLongPress,
    startLongPress,
    handleDragEnd,
  };
}
