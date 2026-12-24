import { Command, MessageSquarePlus, Moon, MoreHorizontal, Star, Sun } from 'lucide-react';
import { Dropdown, type DropdownItem } from '@/components/ui/Dropdown';
import { IconButton } from '@/components/ui/IconButton';
import { useThemeStore } from '@/lib/theme';

export function ChatSidebarHeader({
  isMobileLayout,
  showArchived,
  onOpenCommandPalette,
  onOpenStarred,
  onStartNewChat,
}: {
  isMobileLayout: boolean;
  showArchived: boolean;
  onOpenCommandPalette: () => void;
  onOpenStarred: () => void;
  onStartNewChat: () => void;
}) {
  const theme = useThemeStore((s) => s.theme);
  const toggleTheme = useThemeStore((s) => s.toggleTheme);

  const mobileMenuItems: DropdownItem[] = [
    {
      id: 'search',
      label: 'Quick search',
      icon: <Command className="h-4 w-4" />,
      onSelect: onOpenCommandPalette,
    },
    {
      id: 'starred',
      label: 'Starred messages',
      icon: <Star className="h-4 w-4" />,
      onSelect: onOpenStarred,
    },
    {
      id: 'theme',
      label: theme === 'light' ? 'Dark mode' : 'Light mode',
      icon: theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />,
      onSelect: toggleTheme,
    },
  ];

  return (
    <div className="flex items-center justify-between gap-2 px-4 pt-3.5 pb-2">
      <h1 className="truncate text-[22px] leading-[28px] font-semibold tracking-tight text-ink">
        {showArchived ? 'Archived' : 'Chats'}
      </h1>

      <div className="flex shrink-0 items-center gap-1">
        {isMobileLayout && (
          <Dropdown
            items={mobileMenuItems}
            trigger={
              <IconButton label="More options" icon={<MoreHorizontal className="h-5 w-5" />} />
            }
          />
        )}
        <IconButton
          label="New chat"
          variant="primary"
          onClick={onStartNewChat}
          icon={<MessageSquarePlus className="h-4 w-4" />}
        />
      </div>
    </div>
  );
}
