const DB_NAME = 'relay-crypto-v1';
const DB_VERSION = 1;
const IDENTITY_STORE = 'identityKeys';
const TRUSTED_CONTACTS_STORE = 'trustedContacts';

export interface StoredIdentityRecord {
  userId: string;
  privateKey: CryptoKey;
  publicJwk: JsonWebKey;
}

export interface TrustedContactRecord {
  id: string;
  fingerprint: string;
  updatedAt: string;
}

function openCryptoDb(): Promise<IDBDatabase> {
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(new Error('IndexedDB is unavailable in this environment.'));
  }

  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(IDENTITY_STORE)) {
        db.createObjectStore(IDENTITY_STORE, { keyPath: 'userId' });
      }
      if (!db.objectStoreNames.contains(TRUSTED_CONTACTS_STORE)) {
        db.createObjectStore(TRUSTED_CONTACTS_STORE, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => {
      resolve(request.result);
    };
    request.onerror = () => {
      reject(request.error ?? new Error('Failed to open IndexedDB.'));
    };
  });
}

function runTx<T>(
  storeName: string,
  mode: IDBTransactionMode,
  executor: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  return openCryptoDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(storeName, mode);
        const store = tx.objectStore(storeName);
        const req = executor(store);
        req.onsuccess = () => {
          resolve(req.result);
        };
        req.onerror = () => {
          reject(req.error ?? new Error('IndexedDB request failed.'));
        };
        tx.oncomplete = () => {
          db.close();
        };
      }),
  );
}

export async function saveIdentityKey(
  userId: string,
  privateKey: CryptoKey,
  publicJwk: JsonWebKey,
): Promise<void> {
  if (privateKey.extractable) {
    throw new Error('Private key must be non-extractable before storage.');
  }
  const record: StoredIdentityRecord = { userId, privateKey, publicJwk };
  await runTx(IDENTITY_STORE, 'readwrite', (store) => store.put(record));
}

export async function loadIdentityKey(userId: string): Promise<StoredIdentityRecord | null> {
  const result = await runTx<StoredIdentityRecord | undefined>(
    IDENTITY_STORE,
    'readonly',
    (store) => store.get(userId) as IDBRequest<StoredIdentityRecord | undefined>,
  );
  if (!result || result.privateKey.extractable) {
    return null;
  }
  return result;
}

export async function clearIdentityKey(userId?: string): Promise<void> {
  if (typeof indexedDB === 'undefined') {
    return;
  }
  if (userId) {
    await runTx(IDENTITY_STORE, 'readwrite', (store) => store.delete(userId));
    return;
  }
  await runTx(IDENTITY_STORE, 'readwrite', (store) => store.clear());
}

export async function getTrustedContactFingerprint(
  ownerUserId: string,
  contactUserId: string,
): Promise<TrustedContactRecord | null> {
  const key = `${ownerUserId}:${contactUserId}`;
  const result = await runTx<TrustedContactRecord | undefined>(
    TRUSTED_CONTACTS_STORE,
    'readonly',
    (store) => store.get(key) as IDBRequest<TrustedContactRecord | undefined>,
  );
  return result ?? null;
}

export async function setTrustedContactFingerprint(
  ownerUserId: string,
  contactUserId: string,
  fingerprint: string,
): Promise<void> {
  const record: TrustedContactRecord = {
    id: `${ownerUserId}:${contactUserId}`,
    fingerprint,
    updatedAt: new Date().toISOString(),
  };
  await runTx(TRUSTED_CONTACTS_STORE, 'readwrite', (store) => store.put(record));
}
