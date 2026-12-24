import type { PanInfo } from 'motion/react';
import { useRef, useState } from 'react';
import type { DecryptedMessage } from '@/features/chat/types/chatTypes';

const EDIT_WINDOW_MS = 15 * 60_000;

export function getMenuOriginFromRect(rect?: DOMRect, clientX?: number, clientY?: number): string {
  if (!rect || clientX === undefined || clientY === undefined || !rect.width || !rect.height) {
    return 'top left';
  }
  const x = Math.min(100, Math.max(0, Math.round(((clientX - rect.left) / rect.width) * 100)));
  const y = Math.min(100, Math.max(0, Math.round(((clientY - rect.top) / rect.height) * 100)));
  return `${String(x)}% ${String(y)}%`;
}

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
  const [menuOrigin, setMenuOrigin] = useState(isOwn ? 'top right' : 'top left');
  const longPressTimerRef = useRef<number | null>(null);

  function openMenu(origin?: string) {
    if (isDeleted) return;
    const withinWindow = Date.now() - new Date(message.createdAt).getTime() <= EDIT_WINDOW_MS;
    setCanEditMenu(isOwn && message.kind === 'text' && withinWindow);
    setMenuOrigin(origin ?? (isOwn ? 'top right' : 'top left'));
    setMenuOpen(true);
  }

  function openMenuAtPoint(rect: DOMRect, clientX: number, clientY: number) {
    openMenu(getMenuOriginFromRect(rect, clientX, clientY));
  }

  function clearLongPress() {
    if (longPressTimerRef.current) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  }

  function startLongPress(pointerType: string, rect?: DOMRect, clientX?: number, clientY?: number) {
    if (isDeleted || pointerType !== 'touch') return;
    clearLongPress();
    const origin = getMenuOriginFromRect(rect, clientX, clientY);
    longPressTimerRef.current = window.setTimeout(() => {
      openMenu(origin);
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
    menuOrigin,
    openMenu,
    openMenuAtPoint,
    clearLongPress,
    startLongPress,
    handleDragEnd,
  };
}
