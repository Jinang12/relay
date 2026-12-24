import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { showToast } from '@/components/ui/toastStore';
import { useSubmitReportMutation } from '@/features/chat/hooks/useConversationPrefs';
import type { ReportReason } from '@/features/chat/types/chatTypes';

const REPORT_REASONS: Array<{ value: ReportReason; label: string }> = [
  { value: 'spam', label: 'Spam or unwanted messages' },
  { value: 'harassment', label: 'Harassment or abuse' },
  { value: 'malware', label: 'Suspicious file or scam' },
  { value: 'csam', label: 'Child safety concern' },
  { value: 'other', label: 'Other issue' },
];

export function ReportDialog({
  open,
  onOpenChange,
  userId,
  targetLabel,
  reportedUserId,
  conversationId,
  messageId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId: string;
  targetLabel: string;
  reportedUserId?: string | null;
  conversationId?: string | null;
  messageId?: number | null;
}) {
  const [reason, setReason] = useState<ReportReason>('spam');
  const [details, setDetails] = useState('');
  const reportMutation = useSubmitReportMutation(userId);

  async function handleSubmit() {
    try {
      await reportMutation.mutateAsync({
        reportedUserId,
        conversationId,
        messageId,
        reason,
        details,
      });
      setDetails('');
      setReason('spam');
      onOpenChange(false);
      showToast({ title: 'Report submitted', tone: 'success' });
    } catch (err: unknown) {
      showToast({
        title: err instanceof Error ? err.message : 'Unable to submit report.',
        tone: 'danger',
      });
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={`Report ${targetLabel}`}
      description="Relay keeps message contents private. Only the reason and identifiers you submit are sent for review."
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
          <Button
            variant="danger"
            loading={reportMutation.isPending}
            onClick={() => {
              void handleSubmit();
            }}
          >
            Submit report
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        <fieldset className="flex flex-col gap-1.5">
          <legend className="mb-1 text-[13px] font-medium text-ink">Reason</legend>
          {REPORT_REASONS.map((item) => (
            <label
              key={item.value}
              className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-[6px] border border-line bg-canvas px-3 py-2 text-[13px] text-ink"
            >
              <input
                type="radio"
                name="report-reason"
                checked={reason === item.value}
                onChange={() => {
                  setReason(item.value);
                }}
                className="accent-accent"
              />
              <span>{item.label}</span>
            </label>
          ))}
        </fieldset>

        <label className="flex flex-col gap-1.5">
          <span className="text-[13px] font-medium text-ink">Additional context (optional)</span>
          <textarea
            rows={3}
            maxLength={1000}
            value={details}
            onChange={(e) => {
              setDetails(e.target.value);
            }}
            placeholder="Share any details you want reviewers to know..."
            className="w-full rounded-[6px] border border-line bg-canvas px-3 py-2 text-[14px] text-ink placeholder:text-muted focus:border-accent focus:outline-none"
          />
        </label>
      </div>
    </Dialog>
  );
}
