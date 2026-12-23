import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import type { CropParams } from '@/features/profile/lib/cropImage';

export interface AvatarCropDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sourceUrl: string | null;
  crop: CropParams;
  onCropChange: (next: CropParams) => void;
  processing: boolean;
  onApply: () => void;
}

export function AvatarCropDialog({
  open,
  onOpenChange,
  sourceUrl,
  crop,
  onCropChange,
  processing,
  onApply,
}: AvatarCropDialogProps) {
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Crop avatar"
      description="Images are cropped square and compressed locally before upload."
      footer={
        <>
          <Button
            variant="ghost"
            onClick={() => {
              onOpenChange(false);
            }}
          >
            Cancel
          </Button>
          <Button variant="primary" loading={processing} onClick={onApply}>
            Apply crop
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="mx-auto h-40 w-40 overflow-hidden rounded-full border border-line bg-canvas">
          {sourceUrl && (
            <img
              src={sourceUrl}
              alt="Avatar crop preview"
              className="h-full w-full object-cover"
              style={{
                transform: `scale(${String(crop.zoom)}) translate(${String(crop.offsetX * 20)}%, ${String(crop.offsetY * 20)}%)`,
              }}
            />
          )}
        </div>
        <label className="flex flex-col gap-1 text-[13px] leading-[18px] font-medium text-ink">
          <span>Zoom ({crop.zoom.toFixed(1)}x)</span>
          <input
            type="range"
            min="1"
            max="3"
            step="0.1"
            value={crop.zoom}
            onChange={(e) => {
              onCropChange({ ...crop, zoom: Number(e.target.value) });
            }}
            className="min-h-11 accent-accent"
          />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1 text-[13px] leading-[18px] font-medium text-ink">
            <span>Horizontal</span>
            <input
              type="range"
              min="-1"
              max="1"
              step="0.1"
              value={crop.offsetX}
              onChange={(e) => {
                onCropChange({ ...crop, offsetX: Number(e.target.value) });
              }}
              className="min-h-11 accent-accent"
            />
          </label>
          <label className="flex flex-col gap-1 text-[13px] leading-[18px] font-medium text-ink">
            <span>Vertical</span>
            <input
              type="range"
              min="-1"
              max="1"
              step="0.1"
              value={crop.offsetY}
              onChange={(e) => {
                onCropChange({ ...crop, offsetY: Number(e.target.value) });
              }}
              className="min-h-11 accent-accent"
            />
          </label>
        </div>
      </div>
    </Dialog>
  );
}
