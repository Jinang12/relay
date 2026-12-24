import { useEffect } from 'react';
import type { ConversationSummary } from '@/features/chat/types/chatTypes';
import { useThemeStore } from '@/lib/theme';

export function useGlobalShortcuts(params: {
  conversations: ConversationSummary[];
  activeConversationId: string | null;
  onOpenPalette: () => void;
  onOpenNewChat: () => void;
  onSelectConversation: (id: string) => void;
}) {
  const {
    conversations,
    activeConversationId,
    onOpenPalette,
    onOpenNewChat,
    onSelectConversation,
  } = params;
  const toggleTheme = useThemeStore((s) => s.toggleTheme);

  useEffect(() => {
    const visibleChats = conversations.filter((c) => !c.archivedAt);
    const handler = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onOpenPalette();
        return;
      }
      if (mod && e.shiftKey && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        onOpenNewChat();
        return;
      }
      if (mod && e.shiftKey && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        toggleTheme();
        return;
      }
      if (e.altKey && (e.key === 'ArrowDown' || e.key === 'ArrowUp') && visibleChats.length > 0) {
        e.preventDefault();
        const idx = visibleChats.findIndex((c) => c.conversationId === activeConversationId);
        const nextIdx =
          e.key === 'ArrowDown'
            ? (idx + 1) % visibleChats.length
            : (idx - 1 + visibleChats.length) % visibleChats.length;
        const target = visibleChats[nextIdx];
        if (target) onSelectConversation(target.conversationId);
      }
    };
    window.addEventListener('keydown', handler);
    return () => {
      window.removeEventListener('keydown', handler);
    };
  }, [
    activeConversationId,
    conversations,
    onOpenNewChat,
    onOpenPalette,
    onSelectConversation,
    toggleTheme,
  ]);
}
