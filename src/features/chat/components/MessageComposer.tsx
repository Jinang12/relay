import { ArrowUp, Mic, Smile, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { IconButton } from '@/components/ui/IconButton';
import { showToast } from '@/components/ui/toastStore';
import { EmojiPickerPopover } from '@/features/chat/components/EmojiPickerPopover';
import { messageInputSchema, type ReplyPreview } from '@/features/chat/types/chatTypes';

export interface MessageComposerProps {
  conversationId: string;
  draft: string;
  replyTo: ReplyPreview | null;
  themeColors: { background: string; ink: string };
  disabled?: boolean;
  onDraftChange: (text: string) => void;
  onClearReply: () => void;
  onTypingChange: (typing: boolean) => void;
  onSend: (text: string) => void;
}

export function MessageComposer({
  conversationId,
  draft,
  replyTo,
  themeColors,
  disabled = false,
  onDraftChange,
  onClearReply,
  onTypingChange,
  onSend,
}: MessageComposerProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const typingTimeoutRef = useRef<number | null>(null);
  const [emojiOpen, setEmojiOpen] = useState(false);

  const hasText = draft.trim().length > 0;

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${String(Math.min(el.scrollHeight, 136))}px`;
  }, [draft, conversationId]);

  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) window.clearTimeout(typingTimeoutRef.current);
    };
  }, [conversationId]);

  function notifyTyping(nextText: string) {
    if (typingTimeoutRef.current) window.clearTimeout(typingTimeoutRef.current);
    if (!nextText.trim()) {
      onTypingChange(false);
      return;
    }
    onTypingChange(true);
    typingTimeoutRef.current = window.setTimeout(() => {
      onTypingChange(false);
    }, 2500);
  }

  function submitCurrentDraft() {
    const parsed = messageInputSchema.safeParse({ body: draft });
    if (!parsed.success) return;
    if (typingTimeoutRef.current) window.clearTimeout(typingTimeoutRef.current);
    onTypingChange(false);
    setEmojiOpen(false);
    onSend(parsed.data.body);
  }

  return (
    <div className="relative border-t border-line bg-surface px-3 py-2.5 pb-[calc(10px+env(safe-area-inset-bottom))] sm:px-5">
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

      <AnimatePresence>
        {replyTo && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.15 }}
            className="mb-2 flex items-center justify-between gap-2 rounded-[6px] border border-line bg-canvas px-3 py-2"
          >
            <div className="min-w-0 border-l-2 border-accent pl-2">
              <div className="text-[12px] leading-[16px] font-semibold text-ink">
                Replying to {replyTo.senderName}
              </div>
              <div className="truncate text-[13px] leading-[18px] text-muted">{replyTo.text}</div>
            </div>
            <IconButton
              label="Cancel reply"
              onClick={onClearReply}
              icon={<X className="h-4 w-4" />}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex items-end gap-2">
        <IconButton
          label="Choose emoji"
          onClick={() => {
            setEmojiOpen((o) => !o);
          }}
          icon={<Smile className="h-5 w-5" />}
        />

        <textarea
          ref={textareaRef}
          rows={1}
          aria-label="Message"
          placeholder="Message..."
          disabled={disabled}
          value={draft}
          onChange={(e) => {
            onDraftChange(e.target.value);
            notifyTyping(e.target.value);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              submitCurrentDraft();
            }
          }}
          className="min-h-11 max-h-[136px] flex-1 resize-none rounded-[16px] border border-line bg-canvas px-4 py-2.5 text-[15px] leading-[22px] text-ink placeholder:text-muted focus:border-accent focus:outline-none disabled:opacity-60"
        />

        <button
          type="button"
          aria-label={hasText ? 'Send message' : 'Voice message'}
          disabled={disabled}
          style={
            hasText
              ? { backgroundColor: themeColors.background, color: themeColors.ink }
              : undefined
          }
          onClick={() => {
            if (hasText) {
              submitCurrentDraft();
              return;
            }
            showToast({ title: 'Voice notes are coming soon.', tone: 'neutral' });
          }}
          className={`relative inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full disabled:opacity-50 ${
            hasText ? '' : 'border border-line bg-surface-subtle text-ink hover:bg-canvas'
          }`}
        >
          <AnimatePresence mode="popLayout" initial={false}>
            {hasText ? (
              <motion.span
                key="arrow"
                initial={{ opacity: 0, scale: 0.6, rotate: -25 }}
                animate={{ opacity: 1, scale: 1, rotate: 0 }}
                exit={{ opacity: 0, scale: 0.6, rotate: 25 }}
                transition={{ type: 'spring', stiffness: 480, damping: 26 }}
              >
                <ArrowUp className="h-5 w-5" aria-hidden="true" />
              </motion.span>
            ) : (
              <motion.span
                key="mic"
                initial={{ opacity: 0, scale: 0.6 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.6 }}
                transition={{ type: 'spring', stiffness: 480, damping: 26 }}
              >
                <Mic className="h-5 w-5" aria-hidden="true" />
              </motion.span>
            )}
          </AnimatePresence>
        </button>
      </div>
    </div>
  );
}
