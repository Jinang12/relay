import { type RefObject, useEffect, useRef } from 'react';
import { showToast } from '@/components/ui/toastStore';
import { prepareFileAttachment } from '@/features/chat/lib/attachmentPrep';
import type { StagedAttachmentInput } from '@/features/chat/types/chatTypes';

export function useTextareaAutoHeight(
  ref: RefObject<HTMLTextAreaElement | null>,
  draft: string,
  conversationId: string,
) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${String(Math.min(el.scrollHeight, 136))}px`;
  }, [ref, draft, conversationId]);
}

export function useComposerTyping(
  conversationId: string,
  onTypingChange: (typing: boolean) => void,
) {
  const typingTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) window.clearTimeout(typingTimeoutRef.current);
    };
  }, [conversationId]);

  function clearTyping() {
    if (typingTimeoutRef.current) window.clearTimeout(typingTimeoutRef.current);
    onTypingChange(false);
  }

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

  return { clearTyping, notifyTyping };
}

export async function stageSelectedFile(
  files: FileList | null,
  onStageAttachment: (attachment: StagedAttachmentInput | null) => void,
) {
  const file = files?.[0];
  if (!file) return;
  try {
    onStageAttachment(await prepareFileAttachment(file));
  } catch (err: unknown) {
    showToast({
      title: err instanceof Error ? err.message : 'Unable to attach file.',
      tone: 'danger',
    });
  }
}
