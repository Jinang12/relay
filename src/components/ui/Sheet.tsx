import * as RadixDialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { ReactNode } from 'react';
import { IconButton } from '@/components/ui/IconButton';
import { cn } from '@/lib/cn';
import { SPRING_SOFT, TRANSITION_FAST_FADE } from '@/lib/motion';

type SheetSide = 'right' | 'bottom';

export interface SheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  side?: SheetSide;
  trigger?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function Sheet({
  open,
  onOpenChange,
  title,
  description,
  side = 'right',
  trigger,
  children,
  className,
}: SheetProps) {
  const hiddenTransform = side === 'right' ? { opacity: 0, x: 28 } : { opacity: 0, y: 28 };
  const visibleTransform = side === 'right' ? { opacity: 1, x: 0 } : { opacity: 1, y: 0 };

  return (
    <RadixDialog.Root open={open} onOpenChange={onOpenChange}>
      {trigger && <RadixDialog.Trigger asChild>{trigger}</RadixDialog.Trigger>}
      <AnimatePresence>
        {open && (
          <RadixDialog.Portal forceMount>
            <RadixDialog.Overlay asChild>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={TRANSITION_FAST_FADE}
                className="fixed inset-0 z-50 bg-ink/35 dark:bg-black/60"
              />
            </RadixDialog.Overlay>
            <RadixDialog.Content asChild>
              <motion.div
                initial={hiddenTransform}
                animate={visibleTransform}
                exit={hiddenTransform}
                transition={SPRING_SOFT}
                className={cn(
                  'fixed z-50 flex flex-col border-line bg-surface shadow-overlay focus:outline-none',
                  side === 'right'
                    ? 'inset-y-0 right-0 w-full max-w-[320px] border-l'
                    : 'inset-x-0 bottom-0 max-h-[85dvh] rounded-t-[16px] border-t pb-[env(safe-area-inset-bottom)]',
                  className,
                )}
              >
                <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <RadixDialog.Title className="truncate text-[17px] leading-[24px] font-semibold text-ink">
                      {title}
                    </RadixDialog.Title>
                    {description && (
                      <RadixDialog.Description className="truncate text-[13px] leading-[18px] text-muted">
                        {description}
                      </RadixDialog.Description>
                    )}
                  </div>
                  <RadixDialog.Close asChild>
                    <IconButton label="Close panel" icon={<X className="h-4 w-4" />} />
                  </RadixDialog.Close>
                </div>
                <div className="flex-1 overflow-y-auto p-4">{children}</div>
              </motion.div>
            </RadixDialog.Content>
          </RadixDialog.Portal>
        )}
      </AnimatePresence>
    </RadixDialog.Root>
  );
}
