import { Download } from 'lucide-react';
import { Dialog } from '@/components/ui/Dialog';

export function ImageLightboxDialog({
  open,
  onOpenChange,
  src,
  fileName,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  src: string | null;
  fileName: string;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={fileName} className="max-w-3xl">
      {src && (
        <div className="flex flex-col gap-3">
          <div className="flex max-h-[70dvh] items-center justify-center overflow-hidden rounded-[6px] bg-canvas">
            <img src={src} alt={fileName} className="max-h-[70dvh] max-w-full object-contain" />
          </div>
          <div className="flex justify-end">
            <a
              href={src}
              download={fileName}
              className="inline-flex min-h-11 items-center gap-2 rounded-[6px] border border-line bg-surface px-4 text-[14px] font-medium text-ink hover:bg-surface-subtle"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Save image</span>
            </a>
          </div>
        </div>
      )}
    </Dialog>
  );
}
