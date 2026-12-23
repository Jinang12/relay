import { describe, expect, it } from 'vitest';
import {
  generateConversationKey,
  unwrapConversationKey,
  wrapConversationKey,
} from '@/lib/crypto/conversationKey';
import { base64ToBytes, bytesToBase64 } from '@/lib/crypto/encoding';
import { createEncryptedIdentity, unlockEncryptedIdentity } from '@/lib/crypto/identity';
import {
  decryptAttachmentBytes,
  decryptMessage,
  encryptAttachmentBytes,
  encryptMessage,
} from '@/lib/crypto/messageCrypto';
import { computePublicKeyFingerprint, computeSecurityCode } from '@/lib/crypto/securityCode';

describe('Web Crypto E2EE primitives', () => {
  it('completes identity setup, passphrase unlock, key wrapping, message & attachment round trips', async () => {
    const aliceSetup = await createEncryptedIdentity('correct-horse-battery-staple');
    const bobSetup = await createEncryptedIdentity('second-strong-passphrase-99');

    expect(aliceSetup.unlocked.privateKey.extractable).toBe(false);
    expect(bobSetup.unlocked.privateKey.extractable).toBe(false);

    const aliceUnlocked = await unlockEncryptedIdentity(
      'correct-horse-battery-staple',
      aliceSetup.payload,
    );
    expect(aliceUnlocked.privateKey.extractable).toBe(false);

    const convId = '11111111-1111-1111-1111-111111111111';
    const convKey = await generateConversationKey();
    const bobWrapped = await wrapConversationKey(
      convKey,
      aliceUnlocked.privateKey,
      bobSetup.payload.publicKey,
      convId,
      1,
    );

    const bobConvKey = await unwrapConversationKey(
      bobWrapped.wrappedKey,
      bobWrapped.iv,
      bobSetup.unlocked.privateKey,
      aliceSetup.payload.publicKey,
      convId,
      1,
    );
    expect(bobConvKey.extractable).toBe(false);

    const aad = {
      conversationId: convId,
      senderId: 'alice-id',
      clientId: '22222222-2222-2222-2222-222222222222',
      keyVersion: 1,
    };
    const encrypted = await encryptMessage(convKey, 'Hello from Relay E2EE!', aad);
    const decrypted = await decryptMessage(bobConvKey, encrypted.ciphertext, encrypted.iv, aad);
    expect(decrypted).toBe('Hello from Relay E2EE!');

    const plainBytes = new Uint8Array([10, 20, 30, 40, 50]);
    const attAad = {
      conversationId: convId,
      senderId: 'alice-id',
      clientId: '33333333-3333-3333-3333-333333333333',
    };
    const encAtt = await encryptAttachmentBytes(convKey, plainBytes, attAad);
    const decAtt = await decryptAttachmentBytes(bobConvKey, encAtt.cipherBytes, encAtt.iv, attAad);
    expect(decAtt).toEqual(plainBytes);

    const codeAB = await computeSecurityCode(
      'user-a',
      aliceSetup.payload.publicKey,
      'user-b',
      bobSetup.payload.publicKey,
    );
    const codeBA = await computeSecurityCode(
      'user-b',
      bobSetup.payload.publicKey,
      'user-a',
      aliceSetup.payload.publicKey,
    );
    expect(codeAB).toBe(codeBA);
    expect(codeAB.split(' ')).toHaveLength(8);
  });

  it('rejects tampered ciphertext, wrong AAD, wrong passphrase, and outsider unwrap', async () => {
    const alice = await createEncryptedIdentity('alice-passphrase-1234');
    const bob = await createEncryptedIdentity('bob-passphrase-1234');
    const charlie = await createEncryptedIdentity('charlie-passphrase-1234');

    await expect(unlockEncryptedIdentity('wrong-passphrase', alice.payload)).rejects.toThrow();

    const convId = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
    const convKey = await generateConversationKey();
    const bobWrapped = await wrapConversationKey(
      convKey,
      alice.unlocked.privateKey,
      bob.payload.publicKey,
      convId,
      1,
    );

    await expect(
      unwrapConversationKey(
        bobWrapped.wrappedKey,
        bobWrapped.iv,
        charlie.unlocked.privateKey,
        alice.payload.publicKey,
        convId,
        1,
      ),
    ).rejects.toThrow();

    await expect(
      unwrapConversationKey(
        bobWrapped.wrappedKey,
        bobWrapped.iv,
        bob.unlocked.privateKey,
        alice.payload.publicKey,
        convId,
        2,
      ),
    ).rejects.toThrow();

    const aad = {
      conversationId: convId,
      senderId: 'alice',
      clientId: 'client-1',
      keyVersion: 1,
    };
    const encrypted = await encryptMessage(convKey, 'Integrity check', aad);

    const tamperedBytes = base64ToBytes(encrypted.ciphertext);
    tamperedBytes[0] = (tamperedBytes[0] ?? 0) ^ 0xff;
    const tamperedCiphertext = bytesToBase64(tamperedBytes);

    await expect(decryptMessage(convKey, tamperedCiphertext, encrypted.iv, aad)).rejects.toThrow();

    await expect(
      decryptMessage(convKey, encrypted.ciphertext, encrypted.iv, {
        ...aad,
        senderId: 'charlie',
      }),
    ).rejects.toThrow();

    await expect(
      decryptMessage(convKey, encrypted.ciphertext, encrypted.iv, {
        ...aad,
        keyVersion: 2,
      }),
    ).rejects.toThrow();

    const fp1 = await computePublicKeyFingerprint(alice.payload.publicKey);
    const fp2 = await computePublicKeyFingerprint(charlie.payload.publicKey);
    expect(fp1).not.toBe(fp2);
  });
});
