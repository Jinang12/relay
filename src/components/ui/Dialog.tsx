import * as RadixDialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { ReactNode } from 'react';
import { IconButton } from '@/components/ui/IconButton';
import { cn } from '@/lib/cn';
import { DIALOG_PANEL_MOTION, SPRING_SNAPPY, TRANSITION_FAST_FADE } from '@/lib/motion';

export interface DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  trigger?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
}

export function Dialog({
  open,
  onOpenChange,
  title,
  description,
  trigger,
  children,
  footer,
  className,
}: DialogProps) {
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
                initial={DIALOG_PANEL_MOTION.initial}
                animate={DIALOG_PANEL_MOTION.animate}
                exit={DIALOG_PANEL_MOTION.exit}
                transition={SPRING_SNAPPY}
                className={cn(
                  'fixed left-1/2 top-1/2 z-50 w-[calc(100vw-32px)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-[12px] border border-line bg-surface p-5 shadow-overlay focus:outline-none',
                  className,
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex flex-col gap-1">
                    <RadixDialog.Title className="text-[17px] leading-[24px] font-semibold text-ink">
                      {title}
                    </RadixDialog.Title>
                    {description && (
                      <RadixDialog.Description className="text-[13px] leading-[18px] text-muted">
                        {description}
                      </RadixDialog.Description>
                    )}
                  </div>
                  <RadixDialog.Close asChild>
                    <IconButton label="Close dialog" icon={<X className="h-4 w-4" />} />
                  </RadixDialog.Close>
                </div>
                <div className="mt-4">{children}</div>
                {footer && <div className="mt-5 flex items-center justify-end gap-2">{footer}</div>}
              </motion.div>
            </RadixDialog.Content>
          </RadixDialog.Portal>
        )}
      </AnimatePresence>
    </RadixDialog.Root>
  );
}
