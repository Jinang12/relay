import { Paperclip, Plus, Smile } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useState, type RefObject } from 'react';
import { ComposerSendButton } from '@/features/chat/components/ComposerSendButton';
import { BUTTON_TAP, COMPOSER_MENU_MOTION, SPRING_POP, SPRING_SNAPPY } from '@/lib/motion';

interface ComposerInputRowProps {
  draft: string;
  isEditing: boolean;
  canSend: boolean;
  disabled?: boolean;
  themeColors: { background: string; ink: string };
  textareaRef: RefObject<HTMLTextAreaElement | null>;
  onOpenFile: () => void;
  onToggleEmoji: () => void;
  onDraftChange: (text: string, cursorPos: number | null) => void;
  onCursorMove?: (cursorPos: number | null) => void;
  onPasteFiles: (files: FileList) => void;
  onSubmit: () => void;
  onSpecialKeyDown?: (e: React.KeyboardEvent<HTMLTextAreaElement>) => boolean;
  onStartRecording: () => void;
}

export function ComposerInputRow({
  draft,
  isEditing,
  canSend,
  disabled,
  themeColors,
  textareaRef,
  onOpenFile,
  onToggleEmoji,
  onDraftChange,
  onCursorMove,
  onPasteFiles,
  onSubmit,
  onSpecialKeyDown,
  onStartRecording,
}: ComposerInputRowProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="relative flex items-end gap-2">
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={COMPOSER_MENU_MOTION.initial}
            animate={COMPOSER_MENU_MOTION.animate}
            exit={COMPOSER_MENU_MOTION.exit}
            transition={SPRING_POP}
            style={{ transformOrigin: 'bottom left' }}
            className="absolute bottom-14 left-0 z-30 flex items-center gap-1 rounded-[12px] border border-line bg-surface p-1.5 shadow-overlay"
          >
            {!isEditing && (
              <motion.button
                type="button"
                whileTap={BUTTON_TAP}
                onClick={() => {
                  setMenuOpen(false);
                  onOpenFile();
                }}
                className="flex min-h-11 items-center gap-2 rounded-[6px] px-3 text-[13px] font-medium text-ink hover:bg-surface-subtle"
              >
                <Paperclip className="h-4 w-4 text-accent" aria-hidden="true" />
                <span>Photo or file</span>
              </motion.button>
            )}
            <motion.button
              type="button"
              whileTap={BUTTON_TAP}
              onClick={() => {
                setMenuOpen(false);
                onToggleEmoji();
              }}
              className="flex min-h-11 items-center gap-2 rounded-[6px] px-3 text-[13px] font-medium text-ink hover:bg-surface-subtle"
            >
              <Smile className="h-4 w-4 text-accent" aria-hidden="true" />
              <span>Emoji</span>
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        type="button"
        aria-label="Add attachment"
        aria-expanded={menuOpen}
        whileTap={BUTTON_TAP}
        transition={SPRING_SNAPPY}
        onClick={() => {
          setMenuOpen((prev) => !prev);
        }}
        className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line bg-canvas text-ink hover:bg-surface-subtle"
      >
        <motion.span
          animate={{ rotate: menuOpen ? 45 : 0 }}
          transition={SPRING_POP}
          className="inline-flex"
          aria-hidden="true"
        >
          <Plus className="h-5 w-5" />
        </motion.span>
      </motion.button>

      <textarea
        ref={textareaRef}
        rows={1}
        aria-label="Message"
        placeholder={isEditing ? 'Edit message...' : 'Message...'}
        disabled={disabled}
        value={draft}
        onChange={(e) => {
          onDraftChange(e.target.value, e.target.selectionStart);
        }}
        onClick={(e) => {
          onCursorMove?.(e.currentTarget.selectionStart);
        }}
        onKeyUp={(e) => {
          onCursorMove?.(e.currentTarget.selectionStart);
        }}
        onPaste={(e) => {
          const items = e.clipboardData.files;
          if (items.length > 0 && items[0]?.type.startsWith('image/')) {
            e.preventDefault();
            onPasteFiles(items);
          }
        }}
        onKeyDown={(e) => {
          if (onSpecialKeyDown?.(e)) return;
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            onSubmit();
          }
        }}
        className="min-h-11 max-h-[136px] flex-1 resize-none rounded-[20px] border border-line bg-canvas px-4 py-2.5 text-[15px] leading-[22px] text-ink placeholder:text-muted focus:border-accent focus:outline-none disabled:opacity-60"
      />

      <ComposerSendButton
        isEditing={isEditing}
        canSend={canSend}
        disabled={Boolean(disabled)}
        themeColors={themeColors}
        onClick={() => {
          if (canSend) {
            onSubmit();
            return;
          }
          onStartRecording();
        }}
      />
    </div>
  );
}
