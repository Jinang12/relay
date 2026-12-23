import {
  base64ToBytes,
  bytesToBase64,
  randomBytes,
  toArrayBuffer,
  utf8ToBytes,
} from '@/lib/crypto/encoding';

export const IDENTITY_KDF_ITERATIONS = 600_000;

export interface EncryptedIdentityPayload {
  publicKey: JsonWebKey;
  encryptedPrivateKey: string;
  salt: string;
  iv: string;
  kdfIterations: number;
}

export interface UnlockedIdentity {
  privateKey: CryptoKey;
  publicJwk: JsonWebKey;
}

async function derivePassphraseKey(
  passphrase: string,
  salt: Uint8Array,
  iterations: number,
  usage: 'encrypt' | 'decrypt',
): Promise<CryptoKey> {
  const baseKey = await crypto.subtle.importKey(
    'raw',
    toArrayBuffer(utf8ToBytes(passphrase)),
    'PBKDF2',
    false,
    ['deriveKey'],
  );

  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      hash: 'SHA-256',
      salt: toArrayBuffer(salt),
      iterations,
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    [usage],
  );
}

async function importNonExtractablePrivateKey(pkcs8Bytes: Uint8Array): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'pkcs8',
    toArrayBuffer(pkcs8Bytes),
    { name: 'ECDH', namedCurve: 'P-256' },
    false,
    ['deriveKey', 'deriveBits'],
  );
}

export async function createEncryptedIdentity(passphrase: string): Promise<{
  payload: EncryptedIdentityPayload;
  unlocked: UnlockedIdentity;
}> {
  const pair = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, [
    'deriveKey',
    'deriveBits',
  ]);

  const publicKey = await crypto.subtle.exportKey('jwk', pair.publicKey);
  const pkcs8Buffer = await crypto.subtle.exportKey('pkcs8', pair.privateKey);
  const pkcs8Bytes = new Uint8Array(pkcs8Buffer);

  try {
    const salt = randomBytes(16);
    const iv = randomBytes(12);
    const wrappingKey = await derivePassphraseKey(
      passphrase,
      salt,
      IDENTITY_KDF_ITERATIONS,
      'encrypt',
    );
    const cipherBuffer = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv: toArrayBuffer(iv) },
      wrappingKey,
      toArrayBuffer(pkcs8Bytes),
    );
    const nonExtractablePrivateKey = await importNonExtractablePrivateKey(pkcs8Bytes);

    return {
      payload: {
        publicKey,
        encryptedPrivateKey: bytesToBase64(new Uint8Array(cipherBuffer)),
        salt: bytesToBase64(salt),
        iv: bytesToBase64(iv),
        kdfIterations: IDENTITY_KDF_ITERATIONS,
      },
      unlocked: {
        privateKey: nonExtractablePrivateKey,
        publicJwk: publicKey,
      },
    };
  } finally {
    pkcs8Bytes.fill(0);
  }
}

export async function unlockEncryptedIdentity(
  passphrase: string,
  payload: EncryptedIdentityPayload,
): Promise<UnlockedIdentity> {
  const salt = base64ToBytes(payload.salt);
  const iv = base64ToBytes(payload.iv);
  const ciphertext = base64ToBytes(payload.encryptedPrivateKey);

  const wrappingKey = await derivePassphraseKey(passphrase, salt, payload.kdfIterations, 'decrypt');
  const plainBuffer = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: toArrayBuffer(iv) },
    wrappingKey,
    toArrayBuffer(ciphertext),
  );
  const pkcs8Bytes = new Uint8Array(plainBuffer);

  try {
    const nonExtractablePrivateKey = await importNonExtractablePrivateKey(pkcs8Bytes);
    return {
      privateKey: nonExtractablePrivateKey,
      publicJwk: payload.publicKey,
    };
  } finally {
    pkcs8Bytes.fill(0);
  }
}
