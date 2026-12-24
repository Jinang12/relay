import { Copy, Flag, Forward, Pencil, Reply, Star, Trash2 } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect } from 'react';
import { SPRING_POP } from '@/lib/motion';

const MENU_REACTIONS = ['❤️', '👍', '😂', '😮', '😢', '🙏'];

export interface MessageContextMenuProps {
  open: boolean;
  origin?: string;
  onClose: () => void;
  hasText: boolean;
  canEdit: boolean;
  canDelete: boolean;
  isStarred: boolean;
  canReport: boolean;
  onReply: () => void;
  onCopy: () => void;
  onForward: () => void;
  onToggleStar: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onReport: () => void;
  onReact: (emoji: string) => void;
}

export function MessageContextMenu({
  open,
  origin = 'top left',
  onClose,
  hasText,
  canEdit,
  canDelete,
  isStarred,
  canReport,
  onReply,
  onCopy,
  onForward,
  onToggleStar,
  onEdit,
  onDelete,
  onReport,
  onReact,
}: MessageContextMenuProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const handleClick = () => {
      onClose();
    };
    window.addEventListener('keydown', handleKey);
    window.addEventListener('click', handleClick);
    return () => {
      window.removeEventListener('keydown', handleKey);
      window.removeEventListener('click', handleClick);
    };
  }, [onClose, open]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="menu"
          aria-label="Message actions"
          style={{ transformOrigin: origin }}
          initial={{ opacity: 0, scale: 0.78 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.78 }}
          transition={SPRING_POP}
          onClick={(e) => {
            e.stopPropagation();
          }}
          className="z-40 mt-1 flex w-52 flex-col gap-1 rounded-[12px] border border-line bg-surface p-1.5 shadow-overlay"
        >
          <div className="flex items-center justify-between border-b border-line pb-1">
            {MENU_REACTIONS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                role="menuitem"
                aria-label={`React ${emoji}`}
                onClick={() => {
                  onReact(emoji);
                  onClose();
                }}
                className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] text-[15px] hover:bg-surface-subtle"
              >
                {emoji}
              </button>
            ))}
          </div>

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onReply();
              onClose();
            }}
            className="flex min-h-10 items-center gap-2.5 rounded-[6px] px-2.5 text-[13px] font-medium text-ink hover:bg-surface-subtle"
          >
            <Reply className="h-4 w-4 text-muted" aria-hidden="true" />
            <span>Reply</span>
          </button>

          {hasText && (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onCopy();
                onClose();
              }}
              className="flex min-h-10 items-center gap-2.5 rounded-[6px] px-2.5 text-[13px] font-medium text-ink hover:bg-surface-subtle"
            >
              <Copy className="h-4 w-4 text-muted" aria-hidden="true" />
              <span>Copy</span>
            </button>
          )}

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onForward();
              onClose();
            }}
            className="flex min-h-10 items-center gap-2.5 rounded-[6px] px-2.5 text-[13px] font-medium text-ink hover:bg-surface-subtle"
          >
            <Forward className="h-4 w-4 text-muted" aria-hidden="true" />
            <span>Forward</span>
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onToggleStar();
              onClose();
            }}
            className="flex min-h-10 items-center gap-2.5 rounded-[6px] px-2.5 text-[13px] font-medium text-ink hover:bg-surface-subtle"
          >
            <Star
              className={`h-4 w-4 ${isStarred ? 'fill-current text-accent' : 'text-muted'}`}
              aria-hidden="true"
            />
            <span>{isStarred ? 'Unstar' : 'Star'}</span>
          </button>

          {canEdit && (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onEdit();
                onClose();
              }}
              className="flex min-h-10 items-center gap-2.5 rounded-[6px] px-2.5 text-[13px] font-medium text-ink hover:bg-surface-subtle"
            >
              <Pencil className="h-4 w-4 text-muted" aria-hidden="true" />
              <span>Edit</span>
            </button>
          )}

          {canDelete && (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onDelete();
                onClose();
              }}
              className="flex min-h-10 items-center gap-2.5 rounded-[6px] px-2.5 text-[13px] font-medium text-danger hover:bg-danger-surface"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              <span>Delete for everyone</span>
            </button>
          )}

          {canReport && (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onReport();
                onClose();
              }}
              className="flex min-h-10 items-center gap-2.5 rounded-[6px] px-2.5 text-[13px] font-medium text-danger hover:bg-danger-surface"
            >
              <Flag className="h-4 w-4" aria-hidden="true" />
              <span>Report</span>
            </button>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
