import { FileText, Mic, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { Skeleton } from '@/components/ui/Skeleton';
import { DecryptedAttachmentView } from '@/features/chat/components/DecryptedAttachmentView';
import { useSharedMedia } from '@/features/chat/hooks/useConversationPrefs';
import type { UnlockedIdentity } from '@/lib/crypto/identity';

export function SharedMediaPanel({
  conversationId,
  userId,
  identity,
}: {
  conversationId: string;
  userId: string;
  identity: UnlockedIdentity | null;
}) {
  const [expanded, setExpanded] = useState(false);
  const mediaQuery = useSharedMedia(conversationId, userId, identity);
  const items = (mediaQuery.data ?? []).filter(
    (m) => m.decryptStatus === 'ok' && m.attachments.length > 0,
  );
  const visible = expanded ? items : items.slice(0, 6);

  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <span className="text-[13px] leading-[18px] font-semibold text-ink">
          Shared media ({String(items.length)})
        </span>
        {mediaQuery.isFetching && <RefreshCw className="h-3.5 w-3.5 animate-spin text-muted" />}
      </div>

      {mediaQuery.isLoading ? (
        <div className="grid grid-cols-2 gap-2">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
      ) : items.length === 0 ? (
        <p className="rounded-[6px] border border-line bg-canvas p-3 text-[12px] text-muted">
          No photos, files, or voice notes shared yet.
        </p>
      ) : (
        <>
          <div className="flex flex-col gap-2">
            {visible.map((msg) => {
              const att = msg.attachments[0];
              if (!att) return null;
              if (msg.kind === 'image') {
                return (
                  <DecryptedAttachmentView
                    key={msg.id}
                    attachment={att}
                    kind="image"
                    conversationId={msg.conversationId}
                    senderId={msg.senderId}
                    clientId={msg.clientId}
                    isOwn={false}
                  />
                );
              }
              return (
                <div
                  key={msg.id}
                  className="flex items-center gap-2 rounded-[6px] border border-line bg-canvas px-2.5 py-2 text-[12px] text-ink"
                >
                  {msg.kind === 'voice' ? (
                    <Mic className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                  ) : (
                    <FileText className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
                  )}
                  <span className="truncate">{att.name}</span>
                </div>
              );
            })}
          </div>
          {items.length > 6 && (
            <button
              type="button"
              onClick={() => {
                setExpanded((v) => !v);
              }}
              className="min-h-10 text-left text-[12px] font-medium text-accent hover:underline"
            >
              {expanded ? 'Show fewer' : `Show all ${String(items.length)}`}
            </button>
          )}
        </>
      )}
    </section>
  );
}
