import { createRootRoute, Link, Outlet, useBlocker } from '@tanstack/react-router';
import { AppHeader, PageBody } from '@/components/AppHeader';
import { BottomNav } from '@/components/BottomNav';
import { Toaster } from '@/components/Toaster';
import { buttonVariants } from '@/components/ui/button';
import { closeOpenDialog } from '@/components/ui/dialog';

export const Route = createRootRoute({
  component: RootLayout,
  notFoundComponent: NotFound,
  errorComponent: ({ error }) => (
    <>
      <AppHeader subtitle="সমস্যা হয়েছে" />
      <PageBody>
        <div className="rounded-2xl bg-white p-6 text-center shadow-sm">
          <p className="font-semibold text-rose-700">কিছু একটা ভুল হয়েছে</p>
          <p className="mt-1 text-sm text-stone-500">
            {error instanceof Error ? error.message : String(error)}
          </p>
        </div>
      </PageBody>
    </>
  ),
});

function RootLayout() {
  useBlocker({
    shouldBlockFn: ({ action }) => action === 'BACK' && closeOpenDialog(),
    enableBeforeUnload: false,
  });

  return (
    <div className="min-h-dvh pb-24">
      <Outlet />
      <BottomNav />
      <Toaster />
    </div>
  );
}

function NotFound() {
  return (
    <>
      <AppHeader subtitle="পাতা পাওয়া যায়নি" />
      <PageBody>
        <div className="rounded-2xl bg-white p-6 text-center shadow-sm">
          <p className="font-semibold">এই পাতাটি নেই</p>
          <Link to="/" className={buttonVariants({ className: 'mt-4' })}>
            প্রথম পাতায় যান
          </Link>
          <Link
            to="/today"
            className={buttonVariants({ variant: 'outline', className: 'mt-4 ml-2' })}
          >
            আজকের তালিকা
          </Link>
        </div>
      </PageBody>
    </>
  );
}
