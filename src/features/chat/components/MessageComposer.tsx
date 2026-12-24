import { AnimatePresence } from 'motion/react';
import { useRef, useState } from 'react';
import { showToast } from '@/components/ui/toastStore';
import { ComposerBanners } from '@/features/chat/components/ComposerBanners';
import { ComposerInputRow } from '@/features/chat/components/ComposerInputRow';
import { EmojiPickerPopover } from '@/features/chat/components/EmojiPickerPopover';
import { MentionAutocompletePopover } from '@/features/chat/components/MentionAutocompletePopover';
import { VoiceRecorderBar } from '@/features/chat/components/VoiceRecorderBar';
import {
  stageSelectedFile,
  useComposerTyping,
  useTextareaAutoHeight,
} from '@/features/chat/hooks/useComposerHelpers';
import { useMentionState } from '@/features/chat/hooks/useMentionState';
import { useVoiceRecorder } from '@/features/chat/hooks/useVoiceRecorder';
import type {
  EditingTarget,
  GroupMemberInfo,
  ReplyPreview,
  StagedAttachmentInput,
} from '@/features/chat/types/chatTypes';

export interface MessageComposerProps {
  conversationId: string;
  draft: string;
  replyTo: ReplyPreview | null;
  editingTarget: EditingTarget | null;
  stagedAttachment: StagedAttachmentInput | null;
  mentionCandidates?: GroupMemberInfo[];
  themeColors: { background: string; ink: string };
  disabled?: boolean;
  onDraftChange: (text: string) => void;
  onClearReply: () => void;
  onCancelEdit: () => void;
  onStageAttachment: (attachment: StagedAttachmentInput | null) => void;
  onTypingChange: (typing: boolean) => void;
  onSend: (text: string, attachment?: StagedAttachmentInput) => void;
  onSaveEdit: (target: EditingTarget, newText: string) => void;
}

export function MessageComposer({
  conversationId,
  draft,
  replyTo,
  editingTarget,
  stagedAttachment,
  mentionCandidates = [],
  themeColors,
  disabled = false,
  onDraftChange,
  onClearReply,
  onCancelEdit,
  onStageAttachment,
  onTypingChange,
  onSend,
  onSaveEdit,
}: MessageComposerProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const recorder = useVoiceRecorder();
  const { clearTyping, notifyTyping } = useComposerTyping(conversationId, onTypingChange);
  const mention = useMentionState({
    draft,
    candidates: mentionCandidates,
    onApplyDraft: (nextText, nextPos) => {
      onDraftChange(nextText);
      notifyTyping(nextText);
      window.requestAnimationFrame(() => {
        const el = textareaRef.current;
        if (!el) return;
        el.focus();
        el.setSelectionRange(nextPos, nextPos);
      });
    },
  });
  const canSend = draft.trim().length > 0 || Boolean(stagedAttachment);
  useTextareaAutoHeight(textareaRef, draft, conversationId);

  function handleSubmit() {
    const cleanText = draft.trim();
    if (editingTarget) {
      if (cleanText) onSaveEdit(editingTarget, cleanText);
      return;
    }
    if (!cleanText && !stagedAttachment) return;
    clearTyping();
    setEmojiOpen(false);
    onSend(cleanText, stagedAttachment ?? undefined);
    onStageAttachment(null);
  }

  return (
    <div className="relative border-t border-line bg-surface px-3 py-2.5 pb-[calc(10px+env(safe-area-inset-bottom))] sm:px-5">
      <input
        ref={fileInputRef}
        type="file"
        aria-label="Attach file"
        className="hidden"
        onChange={(e) => {
          void stageSelectedFile(e.target.files, onStageAttachment);
          e.target.value = '';
        }}
      />

      <AnimatePresence>
        {emojiOpen && (
          <EmojiPickerPopover
            onSelect={(emoji) => {
              const next = `${draft}${emoji}`;
              onDraftChange(next);
              notifyTyping(next);
              textareaRef.current?.focus();
            }}
          />
        )}
      </AnimatePresence>

      <MentionAutocompletePopover
        candidates={mention.candidates}
        activeIndex={mention.activeIndex}
        onSelect={mention.selectMember}
      />

      <ComposerBanners
        editingTarget={editingTarget}
        replyTo={replyTo}
        stagedAttachment={stagedAttachment}
        onCancelEdit={onCancelEdit}
        onClearReply={onClearReply}
        onClearAttachment={() => {
          onStageAttachment(null);
        }}
      />

      {recorder.isRecording ? (
        <VoiceRecorderBar
          elapsedMs={recorder.elapsedMs}
          liveBars={recorder.liveBars}
          themeColors={themeColors}
          onCancel={recorder.cancelRecording}
          onSend={() => {
            void recorder
              .stopRecording()
              .then((note) => {
                onSend('', {
                  kind: 'voice',
                  name: 'Voice note',
                  mimeType: note.mimeType,
                  bytes: note.bytes,
                  durationMs: note.durationMs,
                  waveform: note.waveform,
                });
              })
              .catch((err: unknown) => {
                showToast({
                  title: err instanceof Error ? err.message : 'Recording failed.',
                  tone: 'danger',
                });
              });
          }}
        />
      ) : (
        <ComposerInputRow
          draft={draft}
          isEditing={Boolean(editingTarget)}
          canSend={canSend}
          disabled={disabled}
          themeColors={themeColors}
          textareaRef={textareaRef}
          onOpenFile={() => {
            fileInputRef.current?.click();
          }}
          onToggleEmoji={() => {
            setEmojiOpen((o) => !o);
          }}
          onDraftChange={(next, cursorPos) => {
            onDraftChange(next);
            notifyTyping(next);
            mention.updateCursor(cursorPos);
          }}
          onCursorMove={mention.updateCursor}
          onPasteFiles={(files) => {
            void stageSelectedFile(files, onStageAttachment);
          }}
          onSubmit={handleSubmit}
          onSpecialKeyDown={mention.handleMentionKeyDown}
          onStartRecording={() => {
            void recorder.startRecording().catch((err: unknown) => {
              showToast({
                title: err instanceof Error ? err.message : 'Microphone access blocked.',
                tone: 'danger',
              });
            });
          }}
        />
      )}
    </div>
  );
}
