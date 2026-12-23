import { Trash2, Upload } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { AvatarCropDialog } from '@/features/profile/components/AvatarCropDialog';
import {
  type CropParams,
  loadImageElement,
  renderCroppedAvatarBlob,
} from '@/features/profile/lib/cropImage';
import { validateAvatarFile } from '@/features/profile/types/profileTypes';

export interface AvatarPickerProps {
  name: string;
  currentUrl?: string | null;
  onCropped: (blob: Blob | null, previewUrl: string | null) => void;
  onRemove?: () => void;
}

export function AvatarPicker({ name, currentUrl, onCropped, onRemove }: AvatarPickerProps) {
  const inputId = useId();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [rawSourceUrl, setRawSourceUrl] = useState<string | null>(null);
  const [cropOpen, setCropOpen] = useState(false);
  const [crop, setCrop] = useState<CropParams>({ zoom: 1, offsetX: 0, offsetY: 0 });
  const [error, setError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  useEffect(() => {
    return () => {
      if (rawSourceUrl) URL.revokeObjectURL(rawSourceUrl);
    };
  }, [rawSourceUrl]);

  function handleFileChange(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;

    const validationError = validateAvatarFile(file);
    if (validationError) {
      setError(validationError);
      return;
    }
    setError(null);
    const objectUrl = URL.createObjectURL(file);
    setRawSourceUrl(objectUrl);
    setCrop({ zoom: 1, offsetX: 0, offsetY: 0 });
    setCropOpen(true);
  }

  async function handleApplyCrop() {
    if (!rawSourceUrl) return;
    setProcessing(true);
    setError(null);
    try {
      const img = await loadImageElement(rawSourceUrl);
      const blob = await renderCroppedAvatarBlob(img, crop);
      const nextPreview = URL.createObjectURL(blob);
      setPreviewUrl(nextPreview);
      onCropped(blob, nextPreview);
      setCropOpen(false);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to crop image.');
    } finally {
      setProcessing(false);
    }
  }

  const displayUrl = previewUrl ?? currentUrl ?? undefined;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-4">
        <Avatar name={name || 'Relay'} src={displayUrl} size="lg" />
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            id={inputId}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => {
              handleFileChange(e.target.files);
              e.target.value = '';
            }}
            className="sr-only"
          />
          <Button
            variant="secondary"
            size="sm"
            icon={<Upload className="h-4 w-4" />}
            onClick={() => {
              fileInputRef.current?.click();
            }}
          >
            {displayUrl ? 'Change photo' : 'Upload photo'}
          </Button>
          {displayUrl && onRemove && (
            <Button
              variant="ghost"
              size="sm"
              icon={<Trash2 className="h-4 w-4" />}
              onClick={() => {
                setPreviewUrl(null);
                onCropped(null, null);
                onRemove();
              }}
            >
              Remove
            </Button>
          )}
        </div>
      </div>

      {error && (
        <p role="alert" className="text-[13px] leading-[18px] text-danger">
          {error}
        </p>
      )}

      <AvatarCropDialog
        open={cropOpen}
        onOpenChange={setCropOpen}
        sourceUrl={rawSourceUrl}
        crop={crop}
        onCropChange={setCrop}
        processing={processing}
        onApply={() => {
          void handleApplyCrop();
        }}
      />
    </div>
  );
}
