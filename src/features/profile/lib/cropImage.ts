import { MAX_AVATAR_OUTPUT_BYTES } from '@/features/profile/types/profileTypes';

export interface CropParams {
  zoom: number;
  offsetX: number;
  offsetY: number;
}

const TARGET_SIZE = 512;

export function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      resolve(img);
    };
    img.onerror = () => {
      reject(new Error('Could not decode selected image.'));
    };
    img.src = src;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, mime: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Failed to encode cropped avatar.'));
          return;
        }
        resolve(blob);
      },
      mime,
      quality,
    );
  });
}

export async function renderCroppedAvatarBlob(
  image: HTMLImageElement,
  crop: CropParams,
): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = TARGET_SIZE;
  canvas.height = TARGET_SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context is unavailable.');
  }

  const baseScale = Math.max(TARGET_SIZE / image.naturalWidth, TARGET_SIZE / image.naturalHeight);
  const scale = baseScale * Math.max(1, crop.zoom);
  const drawW = image.naturalWidth * scale;
  const drawH = image.naturalHeight * scale;
  const maxOffsetX = Math.max(0, (drawW - TARGET_SIZE) / 2);
  const maxOffsetY = Math.max(0, (drawH - TARGET_SIZE) / 2);
  const dx = (TARGET_SIZE - drawW) / 2 + crop.offsetX * maxOffsetX;
  const dy = (TARGET_SIZE - drawH) / 2 + crop.offsetY * maxOffsetY;

  ctx.clearRect(0, 0, TARGET_SIZE, TARGET_SIZE);
  ctx.drawImage(image, dx, dy, drawW, drawH);

  let blob = await canvasToBlob(canvas, 'image/webp', 0.86);
  if (blob.type !== 'image/webp' || blob.size > MAX_AVATAR_OUTPUT_BYTES) {
    blob = await canvasToBlob(canvas, 'image/jpeg', 0.82);
  }
  if (blob.size > MAX_AVATAR_OUTPUT_BYTES) {
    blob = await canvasToBlob(canvas, 'image/jpeg', 0.65);
  }
  if (blob.size > MAX_AVATAR_OUTPUT_BYTES) {
    throw new Error('Compressed avatar still exceeds 2 MB.');
  }
  return blob;
}
