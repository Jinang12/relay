import {
  base64ToBytes,
  bytesToBase64,
  encodeLengthPrefixed,
  randomBytes,
  toArrayBuffer,
  uint32ToBigEndianBytes,
  utf8ToBytes,
} from '@/lib/crypto/encoding';

export function buildWrapInfo(conversationId: string, keyVersion: number): Uint8Array {
  return encodeLengthPrefixed([
    utf8ToBytes('relay-wrap-v1'),
    utf8ToBytes(conversationId),
    uint32ToBigEndianBytes(keyVersion),
  ]);
}

export async function generateConversationKey(): Promise<CryptoKey> {
  return crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
}

export async function importPublicEcdhKey(jwk: JsonWebKey): Promise<CryptoKey> {
  return crypto.subtle.importKey('jwk', jwk, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
}

export async function deriveKeyWrapKey(
  myPrivateKey: CryptoKey,
  peerPublicJwk: JsonWebKey,
  conversationId: string,
  keyVersion: number,
): Promise<CryptoKey> {
  const peerPublicKey = await importPublicEcdhKey(peerPublicJwk);
  const sharedBits = await crypto.subtle.deriveBits(
    { name: 'ECDH', public: peerPublicKey },
    myPrivateKey,
    256,
  );
  const hkdfBase = await crypto.subtle.importKey('raw', sharedBits, 'HKDF', false, ['deriveKey']);
  const info = buildWrapInfo(conversationId, keyVersion);

  return crypto.subtle.deriveKey(
    {
      name: 'HKDF',
      hash: 'SHA-256',
      salt: new ArrayBuffer(32),
      info: toArrayBuffer(info),
    },
    hkdfBase,
    { name: 'AES-GCM', length: 256 },
    false,
    ['wrapKey', 'unwrapKey'],
  );
}

export async function wrapConversationKey(
  conversationKey: CryptoKey,
  myPrivateKey: CryptoKey,
  recipientPublicJwk: JsonWebKey,
  conversationId: string,
  keyVersion: number,
): Promise<{ wrappedKey: string; iv: string }> {
  const wrappingKey = await deriveKeyWrapKey(
    myPrivateKey,
    recipientPublicJwk,
    conversationId,
    keyVersion,
  );
  const iv = randomBytes(12);
  const info = buildWrapInfo(conversationId, keyVersion);
  const wrapped = await crypto.subtle.wrapKey('raw', conversationKey, wrappingKey, {
    name: 'AES-GCM',
    iv: toArrayBuffer(iv),
    additionalData: toArrayBuffer(info),
  });

  return {
    wrappedKey: bytesToBase64(new Uint8Array(wrapped)),
    iv: bytesToBase64(iv),
  };
}

export async function unwrapConversationKey(
  wrappedKeyBase64: string,
  ivBase64: string,
  myPrivateKey: CryptoKey,
  wrapperPublicJwk: JsonWebKey,
  conversationId: string,
  keyVersion: number,
): Promise<CryptoKey> {
  const wrappingKey = await deriveKeyWrapKey(
    myPrivateKey,
    wrapperPublicJwk,
    conversationId,
    keyVersion,
  );
  const info = buildWrapInfo(conversationId, keyVersion);

  return crypto.subtle.unwrapKey(
    'raw',
    toArrayBuffer(base64ToBytes(wrappedKeyBase64)),
    wrappingKey,
    {
      name: 'AES-GCM',
      iv: toArrayBuffer(base64ToBytes(ivBase64)),
      additionalData: toArrayBuffer(info),
    },
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}
