import { CheckCircle2, Info, XCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useUiStore, type ToastTone } from '@/stores/uiStore';

const TONE_STYLES: Record<ToastTone, string> = {
  success: 'bg-brand-800 text-white',
  error: 'bg-rose-600 text-white',
  info: 'bg-stone-800 text-white',
};

const TONE_ICONS = { success: CheckCircle2, error: XCircle, info: Info };

export function Toaster() {
  const toasts = useUiStore((s) => s.toasts);
  const dismiss = useUiStore((s) => s.dismissToast);

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top)+0.75rem)] z-50 flex flex-col items-center gap-2 px-4"
    >
      {toasts.map((t) => {
        const Icon = TONE_ICONS[t.tone];
        return (
          <button
            key={t.id}
            type="button"
            onClick={() => dismiss(t.id)}
            className={cn(
              'pointer-events-auto flex max-w-md items-center gap-2 rounded-2xl px-4 py-3 text-left text-sm shadow-lg',
              TONE_STYLES[t.tone],
            )}
          >
            <Icon className="size-5 shrink-0" aria-hidden />
            {t.message}
          </button>
        );
      })}
    </div>
  );
}
