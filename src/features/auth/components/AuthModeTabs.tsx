import { motion } from 'motion/react';
import type { AuthMode } from '@/features/auth/types/authTypes';
import { SPRING_SNAPPY } from '@/lib/motion';

export interface AuthModeTabsProps {
  mode: AuthMode;
  onSelect: (mode: AuthMode) => void;
}

const TABS: Array<{ id: 'signin' | 'signup'; label: string }> = [
  { id: 'signin', label: 'Sign in' },
  { id: 'signup', label: 'Create account' },
];

export function AuthModeTabs({ mode, onSelect }: AuthModeTabsProps) {
  return (
    <div
      role="tablist"
      aria-label="Authentication mode"
      className="grid grid-cols-2 gap-1 rounded-[8px] border border-line bg-canvas p-1"
    >
      {TABS.map((tab) => {
        const active = mode === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => {
              onSelect(tab.id);
            }}
            className={`relative min-h-11 rounded-[6px] text-[13px] leading-[18px] font-medium cursor-pointer ${
              active ? 'text-ink' : 'text-muted hover:text-ink'
            }`}
          >
            {active && (
              <motion.span
                layoutId="auth-mode-tab-pill"
                transition={SPRING_SNAPPY}
                aria-hidden="true"
                className="absolute inset-0 rounded-[6px] border border-line bg-surface"
              />
            )}
            <span className="relative z-10">{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
}
