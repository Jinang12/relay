import * as RadixToast from '@radix-ui/react-toast';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { IconButton } from '@/components/ui/IconButton';
import { type ToastTone, useToastStore } from '@/components/ui/toastStore';
import { cn } from '@/lib/cn';
import { SPRING_SNAPPY, TOAST_ITEM_MOTION } from '@/lib/motion';

const toneIcons: Record<ToastTone, typeof Info> = {
  neutral: Info,
  success: CheckCircle2,
  warning: AlertCircle,
  danger: AlertCircle,
};

const toneTextClasses: Record<ToastTone, string> = {
  neutral: 'text-muted',
  success: 'text-success',
  warning: 'text-warning',
  danger: 'text-danger',
};

export function ToastViewport() {
  const items = useToastStore((state) => state.items);
  const dismiss = useToastStore((state) => state.dismiss);

  return (
    <RadixToast.Provider swipeDirection="right" duration={4000}>
      <AnimatePresence initial={false}>
        {items.map((item) => {
          const tone = item.tone ?? 'neutral';
          const Icon = toneIcons[tone];
          return (
            <RadixToast.Root
              key={item.id}
              open
              forceMount
              asChild
              onOpenChange={(open) => {
                if (!open) {
                  dismiss(item.id);
                }
              }}
            >
              <motion.div
                layout="position"
                initial={TOAST_ITEM_MOTION.initial}
                animate={TOAST_ITEM_MOTION.animate}
                exit={TOAST_ITEM_MOTION.exit}
                transition={SPRING_SNAPPY}
                className="flex items-start gap-3 rounded-[12px] border border-line bg-surface p-3.5 shadow-overlay"
              >
                <Icon
                  className={cn('mt-0.5 h-4 w-4 shrink-0', toneTextClasses[tone])}
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1">
                  <RadixToast.Title className="text-[13px] leading-[18px] font-semibold text-ink">
                    {item.title}
                  </RadixToast.Title>
                  {item.description && (
                    <RadixToast.Description className="mt-0.5 text-[13px] leading-[18px] text-muted">
                      {item.description}
                    </RadixToast.Description>
                  )}
                </div>
                <RadixToast.Close asChild>
                  <IconButton label="Dismiss notification" icon={<X className="h-4 w-4" />} />
                </RadixToast.Close>
              </motion.div>
            </RadixToast.Root>
          );
        })}
      </AnimatePresence>
      <RadixToast.Viewport className="fixed top-4 right-4 z-50 flex w-[calc(100vw-32px)] max-w-sm flex-col gap-2 pt-[env(safe-area-inset-top)] outline-none sm:top-auto sm:bottom-4 sm:pt-0 sm:pb-[env(safe-area-inset-bottom)]" />
    </RadixToast.Provider>
  );
}
