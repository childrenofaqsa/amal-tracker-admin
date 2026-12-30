import {
  Link,
  useCanGoBack,
  useNavigate,
  useRouter,
  type NavigateOptions,
} from '@tanstack/react-router';
import { ChevronLeft, Leaf, Settings } from 'lucide-react';
import type { ReactNode } from 'react';
import { SyncButton } from '@/features/sync/SyncButton';
import { activeSyncProvider } from '@/features/sync/syncProvider';
import { MosqueArt } from './MosqueArt';

type AppHeaderProps = {
  subtitle: string;
  back?: NavigateOptions;
  actions?: ReactNode;
};

export function AppHeader({ subtitle, back, actions }: AppHeaderProps) {
  const navigate = useNavigate();
  const router = useRouter();
  const canGoBack = useCanGoBack();

  return (
    <header className="relative overflow-hidden bg-linear-to-br from-brand-900 via-brand-800 to-brand-600 pt-[env(safe-area-inset-top)] text-white">
      <MosqueArt className="pointer-events-none absolute right-2 bottom-5 h-24 text-amber-100/20 sm:right-10 sm:h-28" />
      <div className="relative mx-auto flex max-w-3xl items-center gap-3 px-4 pt-4 pb-12">
        {back && (
          <button
            type="button"
            onClick={() => (canGoBack ? router.history.back() : navigate(back))}
            aria-label="ফিরে যান"
            className="grid size-11 shrink-0 place-items-center rounded-full bg-cream text-brand-900 shadow-md"
          >
            <ChevronLeft className="size-6" />
          </button>
        )}
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2 text-2xl leading-tight font-bold">
            <Leaf className="size-7 fill-brand-200 text-brand-200" aria-hidden />
            আমল
          </p>
          <h1 className="text-base leading-snug font-semibold text-white">{subtitle}</h1>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {actions}
          {activeSyncProvider.isAvailable() && <SyncButton />}
          <Link
            to="/settings"
            aria-label="সেটিংস"
            className="grid size-10 place-items-center rounded-full bg-white/15 transition-colors hover:bg-white/25"
          >
            <Settings className="size-5" />
          </Link>
        </div>
      </div>
      <svg
        viewBox="0 0 400 24"
        preserveAspectRatio="none"
        className="absolute inset-x-0 -bottom-px h-6 w-full text-cream"
        aria-hidden
      >
        <path d="M0 24V10C80 -2 160 -2 220 8S340 22 400 6V24Z" fill="currentColor" />
      </svg>
    </header>
  );
}

export function PageBody({ children }: { children: ReactNode }) {
  return <main className="mx-auto -mt-2 max-w-3xl space-y-4 px-4 pb-6">{children}</main>;
}

export function LoadingPage() {
  return (
    <PageBody>
      <output className="block rounded-2xl bg-white p-6 text-center text-stone-600 shadow-sm">
        তথ্য লোড হচ্ছে...
      </output>
    </PageBody>
  );
}
