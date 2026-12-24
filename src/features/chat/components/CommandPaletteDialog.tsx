import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Dialog } from '@/components/ui/Dialog';
import { Input } from '@/components/ui/Input';
import { showToast } from '@/components/ui/toastStore';
import { CommandPaletteResults } from '@/features/chat/components/CommandPaletteResults';
import { useStartDirectChatMutation, useUserSearch } from '@/features/chat/hooks/useConversations';
import { buildCommandPaletteActions } from '@/features/chat/lib/commandPaletteActions';
import {
  type DeviceMessageHit,
  searchDecryptedMessagesOnDevice,
} from '@/features/chat/lib/deviceSearch';
import { useSoundStore } from '@/features/chat/lib/notificationSound';
import type { ConversationSummary } from '@/features/chat/types/chatTypes';
import { useCryptoRuntimeStore } from '@/features/crypto/hooks/useCryptoIdentity';
import type { UnlockedIdentity } from '@/lib/crypto/identity';
import { clearIdentityKey } from '@/lib/crypto/keyStore';
import { useThemeStore } from '@/lib/theme';

export function CommandPaletteDialog({
  open,
  onOpenChange,
  userId,
  identity,
  conversations,
  showArchived,
  onToggleArchived,
  onSelectConversation,
  onOpenNewChat,
  onOpenStarred,
  onRequirePassword,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId: string;
  identity: UnlockedIdentity | null;
  conversations: ConversationSummary[];
  showArchived: boolean;
  onToggleArchived: () => void;
  onSelectConversation: (id: string) => void;
  onOpenNewChat: () => void;
  onOpenStarred: () => void;
  onRequirePassword: (retry: () => void) => void;
}) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const toggleTheme = useThemeStore((s) => s.toggleTheme);
  const soundEnabled = useSoundStore((s) => s.enabled);
  const toggleSound = useSoundStore((s) => s.toggle);
  const clearUnlocked = useCryptoRuntimeStore((s) => s.clearUnlocked);
  const [query, setQuery] = useState('');

  const trimmed = query.trim().toLowerCase();
  const userSearch = useUserSearch(query, userId);
  const startChat = useStartDirectChatMutation(userId, identity);

  const msgSearch = useQuery<DeviceMessageHit[]>({
    queryKey: ['device-msg-search', userId, trimmed, Boolean(identity)],
    enabled: open && trimmed.length >= 2 && Boolean(identity),
    queryFn: () =>
      searchDecryptedMessagesOnDevice({
        query: trimmed,
        conversations,
        userId,
        identity,
        queryClient,
      }),
    staleTime: 10_000,
  });

  const matchingChats = trimmed
    ? conversations.filter((c) => c.displayName.toLowerCase().includes(trimmed)).slice(0, 6)
    : conversations.filter((c) => !c.archivedAt).slice(0, 5);

  const actions = buildCommandPaletteActions({
    query: trimmed,
    showArchived,
    soundEnabled,
    hasIdentity: Boolean(identity),
    onClose: () => {
      onOpenChange(false);
    },
    onOpenNewChat,
    onOpenStarred,
    onToggleArchived,
    onToggleTheme: toggleTheme,
    onToggleSound: toggleSound,
    onOpenSettings: () => {
      void navigate('/settings/profile');
    },
    onLockChats: () => {
      void clearIdentityKey(userId).then(() => {
        clearUnlocked();
        showToast({ title: 'Chats locked' });
      });
    },
  });

  function openPerson(otherId: string) {
    if (!identity) {
      onRequirePassword(() => {
        openPerson(otherId);
      });
      return;
    }
    void startChat.mutateAsync(otherId).then((convId) => {
      onOpenChange(false);
      onSelectConversation(convId);
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) setQuery('');
        onOpenChange(next);
      }}
      title="Quick search & commands"
      description="Search people, chats, or messages decrypted on your device."
    >
      <div className="flex flex-col gap-3">
        <Input
          label="Search or jump to"
          placeholder="Search people, chats, messages, or actions..."
          leadingIcon={<Search className="h-4 w-4" />}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
          }}
        />
        <CommandPaletteResults
          actions={actions}
          chats={matchingChats}
          people={userSearch.data ?? []}
          messageHits={msgSearch.data ?? []}
          onSelectConversation={(id) => {
            onOpenChange(false);
            onSelectConversation(id);
          }}
          onSelectPerson={openPerson}
        />
      </div>
    </Dialog>
  );
}
