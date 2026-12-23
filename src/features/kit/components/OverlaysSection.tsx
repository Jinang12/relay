import { MoreHorizontal, PanelRight, ShieldCheck, Trash2, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Dropdown, type DropdownItem } from '@/components/ui/Dropdown';
import { IconButton } from '@/components/ui/IconButton';
import { Input } from '@/components/ui/Input';
import { Sheet } from '@/components/ui/Sheet';
import { showToast } from '@/components/ui/toastStore';

export function OverlaysSection() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [bottomSheetOpen, setBottomSheetOpen] = useState(false);
  const [passphrase, setPassphrase] = useState('');

  const menuItems: DropdownItem[] = [
    {
      id: 'verify',
      label: 'Verify safety number',
      icon: <ShieldCheck className="h-4 w-4" />,
      shortcut: 'V',
      onSelect: () => {
        showToast({
          title: 'Safety number matched',
          description: 'Session key fingerprint verified locally.',
          tone: 'success',
        });
      },
    },
    {
      id: 'invite',
      label: 'Add device',
      icon: <UserPlus className="h-4 w-4" />,
      shortcut: 'D',
      onSelect: () => {
        showToast({ title: 'Device pairing ready', tone: 'neutral' });
      },
    },
    {
      id: 'clear',
      label: 'Clear local cache',
      icon: <Trash2 className="h-4 w-4" />,
      danger: true,
      onSelect: () => {
        showToast({
          title: 'Warning triggered',
          description: 'Local cache clearing requires confirmation.',
          tone: 'danger',
        });
      },
    },
  ];

  return (
    <section className="flex flex-col gap-5 rounded-[6px] border border-line bg-surface p-4 sm:p-6">
      <div className="border-b border-line pb-3">
        <h2 className="text-[17px] leading-[24px] font-semibold text-ink">
          Overlays: Dialog, Sheet, Dropdown & Toast
        </h2>
        <p className="text-[13px] leading-[18px] text-muted">
          Radix primitives with keyboard trapping, 120–200ms motion, and overlay-only elevation.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <Dialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          title="Export backup key"
          description="Your recovery key never leaves this device unencrypted."
          trigger={<Button variant="secondary">Open Dialog</Button>}
          footer={
            <>
              <Button
                variant="ghost"
                onClick={() => {
                  setDialogOpen(false);
                }}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                onClick={() => {
                  setDialogOpen(false);
                  showToast({ title: 'Backup key exported', tone: 'success' });
                }}
              >
                Confirm export
              </Button>
            </>
          }
        >
          <Input
            label="Backup passphrase"
            type="password"
            placeholder="Minimum 12 characters"
            value={passphrase}
            onChange={(e) => {
              setPassphrase(e.target.value);
            }}
          />
        </Dialog>

        <Sheet
          open={sheetOpen}
          onOpenChange={setSheetOpen}
          title="Thread details"
          description="Verified E2EE session"
          side="right"
          trigger={
            <Button variant="secondary" icon={<PanelRight className="h-4 w-4" />}>
              Right Sheet
            </Button>
          }
        >
          <div className="flex flex-col gap-4">
            <div className="rounded-[6px] border border-line bg-canvas p-3">
              <div className="text-[12px] leading-[16px] font-medium text-muted">Safety number</div>
              <div className="mt-1 font-mono text-[13px] leading-[20px] text-ink tabular-nums">
                4829 1044 7721 9034 1185 6420
              </div>
            </div>
            <p className="text-[13px] leading-[18px] text-muted">
              Used for the collapsible 300px details panel on tablet and secondary drawers on
              mobile.
            </p>
          </div>
        </Sheet>

        <Sheet
          open={bottomSheetOpen}
          onOpenChange={setBottomSheetOpen}
          title="Mobile actions"
          side="bottom"
          trigger={<Button variant="secondary">Bottom Sheet</Button>}
        >
          <p className="text-[15px] leading-[22px] text-ink">
            Bottom sheet respects safe-area insets and 100dvh constraints.
          </p>
        </Sheet>

        <Dropdown
          items={menuItems}
          trigger={
            <IconButton
              variant="default"
              label="Conversation actions"
              icon={<MoreHorizontal className="h-4 w-4" />}
            />
          }
        />

        <Button
          variant="ghost"
          onClick={() => {
            showToast({
              title: 'Offline queue active',
              description: 'Messages will broadcast once connection returns.',
              tone: 'warning',
            });
          }}
        >
          Trigger Toast
        </Button>
      </div>
    </section>
  );
}
