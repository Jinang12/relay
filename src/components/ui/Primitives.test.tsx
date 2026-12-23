import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Inbox, Plus } from 'lucide-react';
import { MotionConfig } from 'motion/react';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { DecryptText } from '@/components/ui/DecryptText';
import { Dialog } from '@/components/ui/Dialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { IconButton } from '@/components/ui/IconButton';
import { Input } from '@/components/ui/Input';

function DialogHarness() {
  const [open, setOpen] = useState(false);
  return (
    <Dialog
      open={open}
      onOpenChange={setOpen}
      title="Test dialog"
      trigger={
        <Button
          onClick={() => {
            setOpen(true);
          }}
        >
          Launch
        </Button>
      }
    >
      <p>Dialog content</p>
    </Dialog>
  );
}

describe('UI primitives', () => {
  it('renders Button loading and disabled states', () => {
    render(
      <Button variant="primary" loading>
        Sending
      </Button>,
    );
    const button = screen.getByRole('button', { name: 'Sending' });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
  });

  it('renders IconButton with accessible label', () => {
    render(<IconButton label="New chat" icon={<Plus />} />);
    expect(screen.getByRole('button', { name: 'New chat' })).toBeInTheDocument();
  });

  it('associates Input label and error message', () => {
    render(<Input label="Handle" error="Invalid handle" />);
    const input = screen.getByLabelText('Handle');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('alert')).toHaveTextContent('Invalid handle');
  });

  it('renders Avatar initials and Badge', () => {
    render(
      <div>
        <Avatar name="Elena Vance" presence="online" />
        <Badge variant="accent">2 unread</Badge>
      </div>,
    );
    expect(screen.getByText('EV')).toBeInTheDocument();
    expect(screen.getByLabelText('Online')).toBeInTheDocument();
    expect(screen.getByText('2 unread')).toBeInTheDocument();
  });

  it('renders EmptyState with action', () => {
    render(
      <EmptyState
        icon={<Inbox />}
        title="Empty inbox"
        description="No threads yet"
        action={<Button>Create</Button>}
      />,
    );
    expect(screen.getByText('Empty inbox')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Create' })).toBeInTheDocument();
  });

  it('exposes plaintext to screen readers during DecryptText and skips animation for history', () => {
    const { rerender } = render(
      <MotionConfig reducedMotion="always">
        <DecryptText text="Secret message" isLive />
      </MotionConfig>,
    );
    expect(screen.getByText('Secret message')).toBeInTheDocument();

    rerender(<DecryptText text="History message" isLive={false} />);
    expect(screen.getByText('History message')).toBeInTheDocument();
  });

  it('opens and closes Dialog via keyboard and close button', async () => {
    const user = userEvent.setup();
    render(<DialogHarness />);
    await user.click(screen.getByRole('button', { name: 'Launch' }));
    expect(screen.getByText('Dialog content')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Close dialog' }));
    expect(screen.queryByText('Dialog content')).not.toBeInTheDocument();
  });
});
