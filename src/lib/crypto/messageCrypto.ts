import {
  base64ToBytes,
  bytesToBase64,
  bytesToUtf8,
  encodeLengthPrefixed,
  randomBytes,
  toArrayBuffer,
  uint32ToBigEndianBytes,
  utf8ToBytes,
} from '@/lib/crypto/encoding';

export interface MessageAadInput {
  conversationId: string;
  senderId: string;
  clientId: string;
  keyVersion: number;
}

export interface AttachmentAadInput {
  conversationId: string;
  senderId: string;
  clientId: string;
}

export function buildMessageAad(input: MessageAadInput): Uint8Array {
  return encodeLengthPrefixed([
    utf8ToBytes('relay-msg-v1'),
    utf8ToBytes(input.conversationId),
    utf8ToBytes(input.senderId),
    utf8ToBytes(input.clientId),
    uint32ToBigEndianBytes(input.keyVersion),
  ]);
}

export function buildAttachmentAad(input: AttachmentAadInput): Uint8Array {
  return encodeLengthPrefixed([
    utf8ToBytes('relay-att-v1'),
    utf8ToBytes(input.conversationId),
    utf8ToBytes(input.senderId),
    utf8ToBytes(input.clientId),
  ]);
}

export async function encryptMessage(
  key: CryptoKey,
  plaintext: string,
  aad: MessageAadInput,
): Promise<{ ciphertext: string; iv: string }> {
  const iv = randomBytes(12);
  const cipherBuffer = await crypto.subtle.encrypt(
    {
      name: 'AES-GCM',
      iv: toArrayBuffer(iv),
      additionalData: toArrayBuffer(buildMessageAad(aad)),
    },
    key,
    toArrayBuffer(utf8ToBytes(plaintext)),
  );

  return {
    ciphertext: bytesToBase64(new Uint8Array(cipherBuffer)),
    iv: bytesToBase64(iv),
  };
}

export async function decryptMessage(
  key: CryptoKey,
  ciphertextBase64: string,
  ivBase64: string,
  aad: MessageAadInput,
): Promise<string> {
  const plainBuffer = await crypto.subtle.decrypt(
    {
      name: 'AES-GCM',
      iv: toArrayBuffer(base64ToBytes(ivBase64)),
      additionalData: toArrayBuffer(buildMessageAad(aad)),
    },
    key,
    toArrayBuffer(base64ToBytes(ciphertextBase64)),
  );
  return bytesToUtf8(new Uint8Array(plainBuffer));
}

export async function encryptAttachmentBytes(
  key: CryptoKey,
  plaintextBytes: Uint8Array,
  aad: AttachmentAadInput,
): Promise<{ cipherBytes: Uint8Array; iv: string }> {
  const iv = randomBytes(12);
  const cipherBuffer = await crypto.subtle.encrypt(
    {
      name: 'AES-GCM',
      iv: toArrayBuffer(iv),
      additionalData: toArrayBuffer(buildAttachmentAad(aad)),
    },
    key,
    toArrayBuffer(plaintextBytes),
  );
  return {
    cipherBytes: new Uint8Array(cipherBuffer),
    iv: bytesToBase64(iv),
  };
}

export async function decryptAttachmentBytes(
  key: CryptoKey,
  cipherBytes: Uint8Array,
  ivBase64: string,
  aad: AttachmentAadInput,
): Promise<Uint8Array> {
  const plainBuffer = await crypto.subtle.decrypt(
    {
      name: 'AES-GCM',
      iv: toArrayBuffer(base64ToBytes(ivBase64)),
      additionalData: toArrayBuffer(buildAttachmentAad(aad)),
    },
    key,
    toArrayBuffer(cipherBytes),
  );
  return new Uint8Array(plainBuffer);
}
