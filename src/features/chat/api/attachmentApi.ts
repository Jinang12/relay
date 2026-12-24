import { toArrayBuffer } from '@/lib/crypto/encoding';
import { decryptDownloadedFile, encryptFileForUpload } from '@/lib/crypto/fileCrypto';
import { supabase } from '@/lib/supabase';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

function uploadBlobWithProgress(params: {
  storagePath: string;
  cipherBytes: Uint8Array;
  accessToken: string;
  onProgress: (pct: number) => void;
  signal?: AbortSignal;
}): Promise<void> {
  return new Promise((resolve, reject) => {
    if (params.signal?.aborted) {
      reject(new DOMException('Upload cancelled', 'AbortError'));
      return;
    }

    const xhr = new XMLHttpRequest();
    const targetUrl = `${supabaseUrl}/storage/v1/object/attachments/${params.storagePath}`;
    xhr.open('POST', targetUrl, true);
    xhr.setRequestHeader('Authorization', `Bearer ${params.accessToken}`);
    xhr.setRequestHeader('apikey', supabasePublishableKey);
    xhr.setRequestHeader('Content-Type', 'application/octet-stream');
    xhr.setRequestHeader('x-upsert', 'false');

    const handleAbort = () => {
      xhr.abort();
      reject(new DOMException('Upload cancelled', 'AbortError'));
    };
    params.signal?.addEventListener('abort', handleAbort, { once: true });

    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable && ev.total > 0) {
        params.onProgress(Math.min(99, Math.round((ev.loaded / ev.total) * 100)));
      }
    };

    xhr.onload = () => {
      params.signal?.removeEventListener('abort', handleAbort);
      if (xhr.status >= 200 && xhr.status < 300) {
        params.onProgress(100);
        resolve();
        return;
      }
      reject(new Error(`Upload failed (${String(xhr.status)})`));
    };

    xhr.onerror = () => {
      params.signal?.removeEventListener('abort', handleAbort);
      reject(new Error('Network error uploading attachment.'));
    };

    const payload = new Blob([toArrayBuffer(params.cipherBytes)], {
      type: 'application/octet-stream',
    });
    xhr.send(payload);
  });
}

export async function uploadEncryptedAttachmentApi(params: {
  conversationId: string;
  senderId: string;
  clientId: string;
  plaintextBytes: Uint8Array;
  onProgress: (pct: number) => void;
  signal?: AbortSignal;
}): Promise<{ storagePath: string; cipherSizeBytes: number; fileKeyBase64: string; iv: string }> {
  const { data: sessionData, error: sessionErr } = await supabase.auth.getSession();
  const accessToken = sessionData.session?.access_token;
  if (sessionErr || !accessToken) {
    throw new Error('Sign in required to upload files.');
  }

  const { cipherBytes, iv, fileKeyBase64 } = await encryptFileForUpload({
    plaintextBytes: params.plaintextBytes,
    aad: {
      conversationId: params.conversationId,
      senderId: params.senderId,
      clientId: params.clientId,
    },
  });

  const storagePath = `${params.conversationId}/${params.senderId}/${crypto.randomUUID()}`;
  await uploadBlobWithProgress({
    storagePath,
    cipherBytes,
    accessToken,
    onProgress: params.onProgress,
    signal: params.signal,
  });

  return {
    storagePath,
    cipherSizeBytes: cipherBytes.byteLength,
    fileKeyBase64,
    iv,
  };
}

export async function downloadDecryptedAttachmentApi(params: {
  storagePath: string;
  fileKeyBase64: string;
  iv: string;
  mimeType: string;
  conversationId: string;
  senderId: string;
  clientId: string;
}): Promise<Blob> {
  const { data, error } = await supabase.storage.from('attachments').download(params.storagePath);
  if (error) {
    throw error;
  }
  const cipherBuffer = await data.arrayBuffer();
  const plainBytes = await decryptDownloadedFile({
    cipherBytes: new Uint8Array(cipherBuffer),
    fileKeyBase64: params.fileKeyBase64,
    iv: params.iv,
    aad: {
      conversationId: params.conversationId,
      senderId: params.senderId,
      clientId: params.clientId,
    },
  });

  return new Blob([toArrayBuffer(plainBytes)], { type: params.mimeType });
}

export async function deleteStorageObjectsApi(paths: string[]): Promise<void> {
  if (paths.length === 0) return;
  const { error } = await supabase.storage.from('attachments').remove(paths);
  if (error) {
    throw error;
  }
}
