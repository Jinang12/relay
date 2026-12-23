import type { AuthMode } from '@/features/auth/types/authTypes';

export interface AuthModeTabsProps {
  mode: AuthMode;
  onSelect: (mode: AuthMode) => void;
}

export function AuthModeTabs({ mode, onSelect }: AuthModeTabsProps) {
  return (
    <div
      role="tablist"
      aria-label="Authentication mode"
      className="grid grid-cols-2 gap-1 rounded-[6px] border border-line bg-canvas p-1"
    >
      <button
        type="button"
        role="tab"
        aria-selected={mode === 'signin'}
        onClick={() => {
          onSelect('signin');
        }}
        className={`min-h-11 rounded-[4px] text-[13px] leading-[18px] font-medium transition-colors cursor-pointer ${
          mode === 'signin'
            ? 'bg-surface text-ink border border-line'
            : 'text-muted hover:text-ink border border-transparent'
        }`}
      >
        Sign in
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={mode === 'signup'}
        onClick={() => {
          onSelect('signup');
        }}
        className={`min-h-11 rounded-[4px] text-[13px] leading-[18px] font-medium transition-colors cursor-pointer ${
          mode === 'signup'
            ? 'bg-surface text-ink border border-line'
            : 'text-muted hover:text-ink border border-transparent'
        }`}
      >
        Create account
      </button>
    </div>
  );
}
