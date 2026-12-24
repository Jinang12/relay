import { Paperclip, Smile } from 'lucide-react';
import type { RefObject } from 'react';
import { IconButton } from '@/components/ui/IconButton';
import { ComposerSendButton } from '@/features/chat/components/ComposerSendButton';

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
  return (
    <div className="flex items-end gap-1.5">
      {!isEditing && (
        <IconButton
          label="Attach photo or file"
          onClick={onOpenFile}
          icon={<Paperclip className="h-5 w-5" />}
        />
      )}
      <IconButton
        label="Choose emoji"
        onClick={onToggleEmoji}
        icon={<Smile className="h-5 w-5" />}
      />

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
        className="min-h-11 max-h-[136px] flex-1 resize-none rounded-[16px] border border-line bg-canvas px-4 py-2.5 text-[15px] leading-[22px] text-ink placeholder:text-muted focus:border-accent focus:outline-none disabled:opacity-60"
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
