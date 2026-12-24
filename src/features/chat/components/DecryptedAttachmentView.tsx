import { useQuery } from '@tanstack/react-query';
import { Download, FileText, RefreshCw } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Skeleton } from '@/components/ui/Skeleton';
import { downloadDecryptedAttachmentApi } from '@/features/chat/api/attachmentApi';
import { ImageLightboxDialog } from '@/features/chat/components/ImageLightboxDialog';
import { VoiceNotePlayer } from '@/features/chat/components/VoiceNotePlayer';
import { formatByteSize } from '@/features/chat/lib/attachmentPrep';
import type { AttachmentMeta } from '@/features/chat/lib/messagePayload';

export function DecryptedAttachmentView({
  attachment,
  kind,
  conversationId,
  senderId,
  clientId,
  isOwn,
}: {
  attachment: AttachmentMeta;
  kind: 'text' | 'image' | 'file' | 'voice' | 'system';
  conversationId: string;
  senderId: string;
  clientId: string;
  isOwn: boolean;
}) {
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const blobQuery = useQuery({
    queryKey: ['decrypted-attachment', attachment.storagePath],
    queryFn: () =>
      downloadDecryptedAttachmentApi({
        storagePath: attachment.storagePath,
        fileKeyBase64: attachment.fileKeyBase64,
        iv: attachment.iv,
        mimeType: attachment.mimeType,
        conversationId,
        senderId,
        clientId,
      }),
    staleTime: Infinity,
  });

  const blobUrl = useMemo(
    () => (blobQuery.data ? URL.createObjectURL(blobQuery.data) : null),
    [blobQuery.data],
  );

  useEffect(() => {
    return () => {
      if (blobUrl) URL.revokeObjectURL(blobUrl);
    };
  }, [blobUrl]);

  if (blobQuery.isLoading) {
    return kind === 'image' ? (
      <Skeleton className="mb-1.5 h-44 w-56 rounded-[10px]" />
    ) : (
      <Skeleton className="mb-1.5 h-12 w-52 rounded-[10px]" />
    );
  }

  if (blobQuery.isError || !blobUrl) {
    return (
      <button
        type="button"
        onClick={() => {
          void blobQuery.refetch();
        }}
        className="mb-1.5 inline-flex min-h-11 items-center gap-2 rounded-[8px] border border-current/20 px-3 py-2 text-[13px] font-medium"
      >
        <RefreshCw className="h-4 w-4" aria-hidden="true" />
        <span>Retry media</span>
      </button>
    );
  }

  if (kind === 'voice' || attachment.mimeType.startsWith('audio/')) {
    return (
      <VoiceNotePlayer
        blobUrl={blobUrl}
        durationMs={attachment.durationMs ?? 0}
        waveform={attachment.waveform ?? []}
        isOwn={isOwn}
      />
    );
  }

  if (kind === 'image' || attachment.mimeType.startsWith('image/')) {
    return (
      <>
        <button
          type="button"
          onClick={() => {
            setLightboxOpen(true);
          }}
          className="mb-1.5 block overflow-hidden rounded-[10px] focus-visible:outline-2"
        >
          <img
            src={blobUrl}
            alt={attachment.name}
            className="max-h-64 max-w-[260px] rounded-[10px] object-cover sm:max-w-[300px]"
          />
        </button>
        <ImageLightboxDialog
          open={lightboxOpen}
          onOpenChange={setLightboxOpen}
          src={blobUrl}
          fileName={attachment.name}
        />
      </>
    );
  }

  return (
    <a
      href={blobUrl}
      download={attachment.name}
      className={`mb-1.5 flex min-h-12 items-center gap-2.5 rounded-[10px] px-3 py-2 ${
        isOwn ? 'bg-black/15 hover:bg-black/25' : 'bg-surface text-ink hover:bg-canvas'
      }`}
    >
      <FileText className="h-5 w-5 shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <div className="truncate text-[13px] leading-[18px] font-medium">{attachment.name}</div>
        <div className="font-mono text-[11px] leading-[14px] opacity-80">
          {formatByteSize(attachment.sizeBytes)}
        </div>
      </div>
      <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
    </a>
  );
}
