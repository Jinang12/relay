import { Camera } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Avatar } from '@/components/ui/Avatar';
import { showToast } from '@/components/ui/toastStore';
import { AvatarCropDialog } from '@/features/profile/components/AvatarCropDialog';
import {
  type CropParams,
  loadImageElement,
  renderCroppedAvatarBlob,
} from '@/features/profile/lib/cropImage';
import {
  ALLOWED_AVATAR_TYPES,
  MAX_AVATAR_INPUT_BYTES,
} from '@/features/profile/types/profileTypes';

export function GroupPhotoPicker({
  name,
  previewUrl,
  disabled,
  onCropped,
}: {
  name: string;
  previewUrl?: string;
  disabled?: boolean;
  onCropped: (blob: Blob, objectUrl: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [crop, setCrop] = useState<CropParams>({ zoom: 1, offsetX: 0, offsetY: 0 });
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    return () => {
      if (sourceUrl) URL.revokeObjectURL(sourceUrl);
    };
  }, [sourceUrl]);

  function handleSelect(file: File | undefined) {
    if (!file) return;
    if (!ALLOWED_AVATAR_TYPES.includes(file.type as (typeof ALLOWED_AVATAR_TYPES)[number])) {
      showToast({ title: 'Choose a JPEG, PNG, or WebP image.', tone: 'danger' });
      return;
    }
    if (file.size > MAX_AVATAR_INPUT_BYTES) {
      showToast({ title: 'Image must be under 5 MB.', tone: 'danger' });
      return;
    }
    if (sourceUrl) URL.revokeObjectURL(sourceUrl);
    setCrop({ zoom: 1, offsetX: 0, offsetY: 0 });
    setSourceUrl(URL.createObjectURL(file));
  }

  async function handleApply() {
    if (!sourceUrl) return;
    setProcessing(true);
    try {
      const img = await loadImageElement(sourceUrl);
      const blob = await renderCroppedAvatarBlob(img, crop);
      const preview = URL.createObjectURL(blob);
      onCropped(blob, preview);
      URL.revokeObjectURL(sourceUrl);
      setSourceUrl(null);
    } catch (err: unknown) {
      showToast({
        title: err instanceof Error ? err.message : 'Unable to process photo.',
        tone: 'danger',
      });
    } finally {
      setProcessing(false);
    }
  }

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        aria-label="Choose group photo"
        className="hidden"
        onChange={(e) => {
          handleSelect(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          inputRef.current?.click();
        }}
        className="group relative inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-full focus-visible:outline-none disabled:opacity-60"
        aria-label="Change group photo"
      >
        <Avatar name={name || 'Group'} src={previewUrl} size="lg" />
        <span className="absolute -right-0.5 -bottom-0.5 inline-flex h-6 w-6 items-center justify-center rounded-full border border-line bg-surface text-ink">
          <Camera className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      </button>

      <AvatarCropDialog
        open={Boolean(sourceUrl)}
        onOpenChange={(open) => {
          if (!open && sourceUrl) {
            URL.revokeObjectURL(sourceUrl);
            setSourceUrl(null);
          }
        }}
        sourceUrl={sourceUrl}
        crop={crop}
        onCropChange={setCrop}
        processing={processing}
        onApply={() => {
          void handleApply();
        }}
      />
    </>
  );
}
