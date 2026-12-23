import * as RadixDropdown from '@radix-ui/react-dropdown-menu';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface DropdownItem {
  id: string;
  label: string;
  icon?: ReactNode;
  shortcut?: string;
  danger?: boolean;
  disabled?: boolean;
  onSelect: () => void;
}

export interface DropdownProps {
  trigger: ReactNode;
  items: DropdownItem[];
  align?: 'start' | 'center' | 'end';
}

export function Dropdown({ trigger, items, align = 'end' }: DropdownProps) {
  return (
    <RadixDropdown.Root>
      <RadixDropdown.Trigger asChild>{trigger}</RadixDropdown.Trigger>
      <RadixDropdown.Portal>
        <RadixDropdown.Content
          align={align}
          sideOffset={6}
          className="z-50 min-w-[200px] rounded-[6px] border border-line bg-surface p-1 shadow-overlay focus:outline-none"
        >
          {items.map((item) => (
            <RadixDropdown.Item
              key={item.id}
              disabled={item.disabled}
              onSelect={item.onSelect}
              className={cn(
                'flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-[6px] px-3 text-[13px] leading-[18px] font-medium select-none focus:outline-none data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50',
                item.danger
                  ? 'text-danger data-[highlighted]:bg-danger-surface'
                  : 'text-ink data-[highlighted]:bg-surface-subtle',
              )}
            >
              <span className="flex items-center gap-2.5">
                {item.icon && (
                  <span className="inline-flex shrink-0" aria-hidden="true">
                    {item.icon}
                  </span>
                )}
                <span>{item.label}</span>
              </span>
              {item.shortcut && (
                <kbd className="font-mono text-[12px] leading-[16px] text-muted">
                  {item.shortcut}
                </kbd>
              )}
            </RadixDropdown.Item>
          ))}
        </RadixDropdown.Content>
      </RadixDropdown.Portal>
    </RadixDropdown.Root>
  );
}
