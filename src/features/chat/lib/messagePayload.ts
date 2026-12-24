import { z } from 'zod';

export const attachmentMetaSchema = z.object({
  storagePath: z.string().min(1),
  name: z.string().min(1).max(255),
  mimeType: z.string().min(1).max(128),
  sizeBytes: z.number().int().positive(),
  fileKeyBase64: z.string().min(1),
  iv: z.string().min(1),
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
  durationMs: z.number().int().nonnegative().optional(),
  waveform: z.array(z.number().min(0).max(1)).max(64).optional(),
});

export type AttachmentMeta = z.infer<typeof attachmentMetaSchema>;

export const messageEnvelopeSchema = z.object({
  v: z.literal(2),
  text: z.string(),
  attachments: z.array(attachmentMetaSchema).optional(),
});

export interface DecodedEnvelope {
  text: string;
  attachments: AttachmentMeta[];
}

export function encodeMessageEnvelope(input: {
  text: string;
  attachments?: AttachmentMeta[];
}): string {
  return JSON.stringify({
    v: 2,
    text: input.text,
    attachments: input.attachments && input.attachments.length > 0 ? input.attachments : undefined,
  });
}

export function decodeMessageEnvelope(rawPlaintext: string): DecodedEnvelope {
  if (!rawPlaintext.startsWith('{')) {
    return { text: rawPlaintext, attachments: [] };
  }
  try {
    const parsedJson = JSON.parse(rawPlaintext) as unknown;
    const validated = messageEnvelopeSchema.safeParse(parsedJson);
    if (!validated.success) {
      return { text: rawPlaintext, attachments: [] };
    }
    return {
      text: validated.data.text,
      attachments: validated.data.attachments ?? [],
    };
  } catch {
    return { text: rawPlaintext, attachments: [] };
  }
}

export function formatEnvelopePreview(
  envelope: DecodedEnvelope,
  kind: 'text' | 'image' | 'file' | 'voice' | 'system',
): string {
  if (envelope.text.trim()) return envelope.text;
  if (kind === 'voice') return 'Voice note';
  if (kind === 'image') return 'Photo';
  if (envelope.attachments.length > 0) {
    return envelope.attachments[0]?.name ?? 'Attachment';
  }
  return 'Message';
}
