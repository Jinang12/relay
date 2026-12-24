export const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;

export interface PreparedAttachment {
  name: string;
  mimeType: string;
  bytes: Uint8Array;
  width?: number;
  height?: number;
  kind: 'image' | 'file';
}

const RASTER_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_IMAGE_DIMENSION = 1920;

function loadImageDimensions(blob: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Could not decode image.'));
    };
    img.src = url;
  });
}

async function compressAndStripImage(file: File): Promise<PreparedAttachment> {
  const img = await loadImageDimensions(file);
  const maxSide = Math.max(img.naturalWidth, img.naturalHeight, 1);
  const scale = maxSide > MAX_IMAGE_DIMENSION ? MAX_IMAGE_DIMENSION / maxSide : 1;
  const width = Math.max(1, Math.round(img.naturalWidth * scale));
  const height = Math.max(1, Math.round(img.naturalHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Unable to prepare image.');
  }
  ctx.drawImage(img, 0, 0, width, height);

  const outputMime = file.type === 'image/png' ? 'image/png' : 'image/webp';
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) => {
        if (!result) {
          reject(new Error('Image compression failed.'));
          return;
        }
        resolve(result);
      },
      outputMime,
      0.86,
    );
  });

  if (blob.size > MAX_ATTACHMENT_BYTES) {
    throw new Error('Compressed image still exceeds 10 MB limit.');
  }

  const buffer = await blob.arrayBuffer();
  return {
    name: file.name || 'image',
    mimeType: blob.type || outputMime,
    bytes: new Uint8Array(buffer),
    width,
    height,
    kind: 'image',
  };
}

export async function prepareFileAttachment(file: File): Promise<PreparedAttachment> {
  if (RASTER_IMAGE_TYPES.has(file.type)) {
    return compressAndStripImage(file);
  }
  if (file.size === 0) {
    throw new Error('Empty files cannot be sent.');
  }
  if (file.size > MAX_ATTACHMENT_BYTES) {
    throw new Error('Files must be 10 MB or smaller.');
  }
  const buffer = await file.arrayBuffer();
  return {
    name: file.name || 'attachment',
    mimeType: file.type || 'application/octet-stream',
    bytes: new Uint8Array(buffer),
    kind: file.type === 'image/gif' ? 'image' : 'file',
  };
}

export function formatByteSize(bytes: number): string {
  if (bytes < 1024) return `${String(bytes)} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
