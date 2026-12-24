import { Avatar } from '@/components/ui/Avatar';
import type { GroupMemberInfo } from '@/features/chat/types/chatTypes';
import { useAvatarUrl } from '@/features/profile/hooks/useProfile';

function MentionRow({
  member,
  active,
  onSelect,
}: {
  member: GroupMemberInfo;
  active: boolean;
  onSelect: () => void;
}) {
  const avatarUrl = useAvatarUrl(member.avatarPath);

  return (
    <button
      type="button"
      role="option"
      aria-selected={active}
      onMouseDown={(e) => {
        e.preventDefault();
        onSelect();
      }}
      className={`flex min-h-11 w-full items-center gap-2.5 rounded-[6px] px-2.5 py-1.5 text-left ${
        active ? 'bg-surface-subtle text-ink' : 'text-ink hover:bg-canvas'
      }`}
    >
      <Avatar name={member.displayName} src={avatarUrl.data ?? undefined} size="sm" />
      <div className="min-w-0 flex-1">
        <span className="block truncate text-[13px] font-medium text-ink">
          {member.displayName}
        </span>
        <span className="block truncate font-mono text-[12px] text-muted">@{member.username}</span>
      </div>
    </button>
  );
}

export function MentionAutocompletePopover({
  candidates,
  activeIndex,
  onSelect,
}: {
  candidates: GroupMemberInfo[];
  activeIndex: number;
  onSelect: (member: GroupMemberInfo) => void;
}) {
  if (candidates.length === 0) return null;

  return (
    <div
      role="listbox"
      aria-label="Mention member"
      className="absolute right-3 bottom-full left-3 z-30 mb-2 max-h-56 overflow-y-auto rounded-[10px] border border-line bg-surface p-1.5 shadow-overlay sm:right-auto sm:left-5 sm:w-72"
    >
      {candidates.map((member, idx) => (
        <MentionRow
          key={member.userId}
          member={member}
          active={idx === activeIndex}
          onSelect={() => {
            onSelect(member);
          }}
        />
      ))}
    </div>
  );
}
