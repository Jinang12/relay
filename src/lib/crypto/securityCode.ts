import { encodeLengthPrefixed, toArrayBuffer, utf8ToBytes } from '@/lib/crypto/encoding';

function serializeJwkCanonical(jwk: JsonWebKey): Uint8Array {
  return encodeLengthPrefixed([
    utf8ToBytes(jwk.kty ?? ''),
    utf8ToBytes(jwk.crv ?? ''),
    utf8ToBytes(jwk.x ?? ''),
    utf8ToBytes(jwk.y ?? ''),
  ]);
}

function formatDigestGroups(digest: Uint8Array): string {
  const view = new DataView(digest.buffer, digest.byteOffset, digest.byteLength);
  const groups: string[] = [];
  for (let i = 0; i < 8; i += 1) {
    const val = view.getUint32(i * 4, false) % 100000;
    groups.push(String(val).padStart(5, '0'));
  }
  return groups.join(' ');
}

export async function computePublicKeyFingerprint(jwk: JsonWebKey): Promise<string> {
  const encoded = encodeLengthPrefixed([utf8ToBytes('relay-fp-v1'), serializeJwkCanonical(jwk)]);
  const hashBuffer = await crypto.subtle.digest('SHA-256', toArrayBuffer(encoded));
  return formatDigestGroups(new Uint8Array(hashBuffer));
}

export async function computeSecurityCode(
  userIdA: string,
  jwkA: JsonWebKey,
  userIdB: string,
  jwkB: JsonWebKey,
): Promise<string> {
  const firstFirst = userIdA <= userIdB;
  const firstId = firstFirst ? userIdA : userIdB;
  const firstJwk = firstFirst ? jwkA : jwkB;
  const secondId = firstFirst ? userIdB : userIdA;
  const secondJwk = firstFirst ? jwkB : jwkA;

  const payload = encodeLengthPrefixed([
    utf8ToBytes('relay-safety-v1'),
    utf8ToBytes(firstId),
    serializeJwkCanonical(firstJwk),
    utf8ToBytes(secondId),
    serializeJwkCanonical(secondJwk),
  ]);
  const hashBuffer = await crypto.subtle.digest('SHA-256', toArrayBuffer(payload));
  return formatDigestGroups(new Uint8Array(hashBuffer));
}
