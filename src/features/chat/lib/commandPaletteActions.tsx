import {
  Archive,
  Lock,
  MessageSquarePlus,
  Moon,
  Settings,
  Star,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { showToast } from '@/components/ui/toastStore';

export interface PaletteAction {
  id: string;
  label: string;
  shortcut?: string;
  icon: ReactNode;
  run: () => void;
}

export function buildCommandPaletteActions(params: {
  query: string;
  showArchived: boolean;
  soundEnabled: boolean;
  hasIdentity: boolean;
  onClose: () => void;
  onOpenNewChat: () => void;
  onOpenStarred: () => void;
  onToggleArchived: () => void;
  onToggleTheme: () => void;
  onToggleSound: () => void;
  onOpenSettings: () => void;
  onLockChats: () => void;
}): PaletteAction[] {
  const { query, showArchived, soundEnabled, hasIdentity } = params;
  const list: PaletteAction[] = [
    {
      id: 'new-chat',
      label: 'Start a new chat or group',
      shortcut: 'Ctrl+Shift+N',
      icon: <MessageSquarePlus className="h-4 w-4 text-muted" />,
      run: () => {
        params.onClose();
        params.onOpenNewChat();
      },
    },
    {
      id: 'starred',
      label: 'Open starred messages',
      icon: <Star className="h-4 w-4 text-muted" />,
      run: () => {
        params.onClose();
        params.onOpenStarred();
      },
    },
    {
      id: 'archived',
      label: showArchived ? 'Hide archived chats' : 'Show archived chats',
      icon: <Archive className="h-4 w-4 text-muted" />,
      run: () => {
        params.onToggleArchived();
        params.onClose();
      },
    },
    {
      id: 'theme',
      label: 'Toggle light / dark theme',
      shortcut: 'Ctrl+Shift+D',
      icon: <Moon className="h-4 w-4 text-muted" />,
      run: () => {
        params.onToggleTheme();
        params.onClose();
      },
    },
    {
      id: 'sound',
      label: soundEnabled ? 'Mute notification sounds' : 'Enable notification sounds',
      icon: soundEnabled ? (
        <Volume2 className="h-4 w-4 text-muted" />
      ) : (
        <VolumeX className="h-4 w-4 text-muted" />
      ),
      run: () => {
        params.onToggleSound();
        showToast({ title: soundEnabled ? 'Sounds muted' : 'Sounds enabled' });
        params.onClose();
      },
    },
    {
      id: 'settings',
      label: 'Profile & privacy settings',
      icon: <Settings className="h-4 w-4 text-muted" />,
      run: () => {
        params.onClose();
        params.onOpenSettings();
      },
    },
    ...(hasIdentity
      ? [
          {
            id: 'lock',
            label: 'Lock chats on this device',
            icon: <Lock className="h-4 w-4 text-muted" />,
            run: () => {
              params.onLockChats();
              params.onClose();
            },
          },
        ]
      : []),
  ];
  return query ? list.filter((a) => a.label.toLowerCase().includes(query)) : list;
}
