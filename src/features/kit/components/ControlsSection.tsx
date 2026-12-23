import { KeyRound, Lock, Plus, Search, Send, Settings, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { Input } from '@/components/ui/Input';
import { Tooltip } from '@/components/ui/Tooltip';

export function ControlsSection() {
  const [searchValue, setSearchValue] = useState('');
  const [handleValue, setHandleValue] = useState('invalid handle!');

  return (
    <section className="flex flex-col gap-6 rounded-[6px] border border-line bg-surface p-4 sm:p-6">
      <div className="border-b border-line pb-3">
        <h2 className="text-[17px] leading-[24px] font-semibold text-ink">
          Controls, Inputs & Identity
        </h2>
        <p className="text-[13px] leading-[18px] text-muted">
          44px minimum touch targets, visible focus rings, and hairline borders.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <Button variant="primary" icon={<Send className="h-4 w-4" />}>
          Primary action
        </Button>
        <Button variant="secondary" icon={<Plus className="h-4 w-4" />}>
          Secondary
        </Button>
        <Button variant="ghost">Ghost</Button>
        <Button variant="danger" icon={<Trash2 className="h-4 w-4" />}>
          Revoke device
        </Button>
        <Button variant="primary" loading>
          Encrypting
        </Button>
        <Button variant="secondary" disabled>
          Disabled
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <Tooltip content="Compose message" shortcut="N">
          <IconButton
            variant="primary"
            label="Compose message"
            icon={<Plus className="h-4 w-4" />}
          />
        </Tooltip>
        <Tooltip content="Security keys" shortcut="K">
          <IconButton
            variant="default"
            label="Security keys"
            icon={<KeyRound className="h-4 w-4" />}
          />
        </Tooltip>
        <Tooltip content="Settings" shortcut=",">
          <IconButton variant="ghost" label="Settings" icon={<Settings className="h-4 w-4" />} />
        </Tooltip>
        <IconButton variant="danger" label="Delete key" icon={<Trash2 className="h-4 w-4" />} />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Input
          label="Search conversations"
          placeholder="Filter by handle or fingerprint"
          value={searchValue}
          onChange={(e) => {
            setSearchValue(e.target.value);
          }}
          leadingIcon={<Search className="h-4 w-4" />}
          hint="Matches local decrypted metadata only."
        />
        <Input
          label="Relay handle"
          value={handleValue}
          onChange={(e) => {
            setHandleValue(e.target.value);
          }}
          leadingIcon={<Lock className="h-4 w-4" />}
          error="Only lowercase letters, numbers, and hyphens are allowed."
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-4">
        <div className="flex items-center gap-3">
          <Avatar name="Elena Vance" size="sm" presence="online" />
          <Avatar name="Marcus Chen" size="md" presence="online" />
          <Avatar name="Priya Nair" size="lg" presence="offline" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="neutral">Neutral</Badge>
          <Badge variant="accent" mono>
            3 unread
          </Badge>
          <Badge variant="success">Verified</Badge>
          <Badge variant="warning">Offline queue</Badge>
          <Badge variant="danger">Key mismatch</Badge>
        </div>
      </div>
    </section>
  );
}
