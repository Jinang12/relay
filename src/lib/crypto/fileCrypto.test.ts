import { describe, expect, it } from 'vitest';
import {
  decodeMessageEnvelope,
  encodeMessageEnvelope,
  formatEnvelopePreview,
} from '@/features/chat/lib/messagePayload';
import { decryptDownloadedFile, encryptFileForUpload } from '@/lib/crypto/fileCrypto';

describe('Per-file encryption and v2 message payload envelope', () => {
  it('encrypts and decrypts file bytes with its own key and IV and embeds key in envelope', async () => {
    const aad = {
      conversationId: '11111111-1111-1111-1111-111111111111',
      senderId: 'alice-id',
      clientId: '22222222-2222-2222-2222-222222222222',
    };
    const rawFile = new Uint8Array([1, 2, 3, 4, 99, 100, 101]);
    const enc = await encryptFileForUpload({ plaintextBytes: rawFile, aad });

    const envelope = encodeMessageEnvelope({
      text: 'Photo caption',
      attachments: [
        {
          storagePath: `${aad.conversationId}/${aad.senderId}/file-1`,
          name: 'photo.webp',
          mimeType: 'image/webp',
          sizeBytes: rawFile.byteLength,
          fileKeyBase64: enc.fileKeyBase64,
          iv: enc.iv,
          width: 800,
          height: 600,
        },
      ],
    });

    const decoded = decodeMessageEnvelope(envelope);
    expect(decoded.text).toBe('Photo caption');
    expect(decoded.attachments).toHaveLength(1);
    const meta = decoded.attachments[0];
    expect(meta).toBeDefined();
    if (!meta) throw new Error('Missing attachment meta');

    const decryptedBytes = await decryptDownloadedFile({
      cipherBytes: enc.cipherBytes,
      fileKeyBase64: meta.fileKeyBase64,
      iv: meta.iv,
      aad,
    });
    expect(decryptedBytes).toEqual(rawFile);

    await expect(
      decryptDownloadedFile({
        cipherBytes: enc.cipherBytes,
        fileKeyBase64: meta.fileKeyBase64,
        iv: meta.iv,
        aad: { ...aad, clientId: '33333333-3333-3333-3333-333333333333' },
      }),
    ).rejects.toThrow();

    expect(formatEnvelopePreview({ text: '', attachments: [meta] }, 'image')).toBe('Photo');
    expect(formatEnvelopePreview({ text: '', attachments: [meta] }, 'voice')).toBe('Voice note');
  });
});
