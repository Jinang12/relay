import { base64ToBytes, bytesToBase64 } from '@/lib/crypto/encoding';
import {
  type AttachmentAadInput,
  decryptAttachmentBytes,
  encryptAttachmentBytes,
} from '@/lib/crypto/messageCrypto';

export async function generateFileEncryptionKey(): Promise<{
  cryptoKey: CryptoKey;
  rawKeyBase64: string;
}> {
  const cryptoKey = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, [
    'encrypt',
    'decrypt',
  ]);
  const rawBuffer = await crypto.subtle.exportKey('raw', cryptoKey);
  const rawBytes = new Uint8Array(rawBuffer);
  const rawKeyBase64 = bytesToBase64(rawBytes);
  rawBytes.fill(0);
  return { cryptoKey, rawKeyBase64 };
}

export async function importFileDecryptionKey(rawKeyBase64: string): Promise<CryptoKey> {
  const rawBytes = base64ToBytes(rawKeyBase64);
  const copy = new Uint8Array(rawBytes.byteLength);
  copy.set(rawBytes);
  const key = await crypto.subtle.importKey('raw', copy.buffer, { name: 'AES-GCM' }, false, [
    'decrypt',
  ]);
  copy.fill(0);
  rawBytes.fill(0);
  return key;
}

export async function encryptFileForUpload(params: {
  plaintextBytes: Uint8Array;
  aad: AttachmentAadInput;
}): Promise<{ cipherBytes: Uint8Array; iv: string; fileKeyBase64: string }> {
  const { cryptoKey, rawKeyBase64 } = await generateFileEncryptionKey();
  const { cipherBytes, iv } = await encryptAttachmentBytes(
    cryptoKey,
    params.plaintextBytes,
    params.aad,
  );
  return { cipherBytes, iv, fileKeyBase64: rawKeyBase64 };
}

export async function decryptDownloadedFile(params: {
  cipherBytes: Uint8Array;
  fileKeyBase64: string;
  iv: string;
  aad: AttachmentAadInput;
}): Promise<Uint8Array> {
  const key = await importFileDecryptionKey(params.fileKeyBase64);
  return decryptAttachmentBytes(key, params.cipherBytes, params.iv, params.aad);
}
