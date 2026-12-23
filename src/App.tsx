import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'motion/react';
import { lazy, Suspense, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { AppHome } from '@/components/AppHome';
import { Skeleton } from '@/components/ui/Skeleton';
import { ToastViewport } from '@/components/ui/Toast';
import { TooltipProvider } from '@/components/ui/Tooltip';

const LazyKitPage = import.meta.env.DEV
  ? lazy(() =>
      import('@/features/kit/components/KitPage').then((mod) => ({ default: mod.KitPage })),
    )
  : null;

function KitFallback() {
  return (
    <div className="min-h-dvh bg-canvas p-6">
      <div className="mx-auto flex max-w-6xl flex-col gap-4">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    </div>
  );
}

export function App() {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            retry: 1,
            refetchOnWindowFocus: false,
          },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <MotionConfig reducedMotion="user">
        <TooltipProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<AppHome />} />
              {LazyKitPage && (
                <Route
                  path="/kit"
                  element={
                    <Suspense fallback={<KitFallback />}>
                      <LazyKitPage />
                    </Suspense>
                  }
                />
              )}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
          <ToastViewport />
        </TooltipProvider>
      </MotionConfig>
    </QueryClientProvider>
  );
}
