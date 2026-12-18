import { RefreshCw } from 'lucide-react';
import { usePendingCount } from '@/db/hooks';
import { toBnDigits } from '@/lib/bn';
import { cn } from '@/lib/utils';
import { toast, useUiStore } from '@/stores/uiStore';
import { runSync } from './syncEngine';

export function SyncButton() {
  const pending = usePendingCount();
  const syncing = useUiStore((s) => s.syncing);
  const setSyncing = useUiStore((s) => s.setSyncing);

  const sync = async () => {
    if (syncing) return;
    setSyncing(true);
    try {
      const result = await runSync();
      if (result.status === 'unavailable') {
        toast(
          `Firebase সিঙ্ক শীঘ্রই আসছে। ${toBnDigits(result.pending)}টি পরিবর্তন এই ব্রাউজারে সংরক্ষিত আছে।`,
          'info',
        );
      } else {
        toast(
          `সিঙ্ক সম্পন্ন: ${toBnDigits(result.pushed)}টি পাঠানো, ${toBnDigits(result.pulled)}টি আনা হয়েছে`,
        );
      }
    } catch {
      toast('সিঙ্ক ব্যর্থ হয়েছে, আবার চেষ্টা করুন', 'error');
    } finally {
      setSyncing(false);
    }
  };

  const label = `সিঙ্ক করুন (${toBnDigits(pending)}টি পরিবর্তন অপেক্ষমাণ)`;

  return (
    <button
      type="button"
      onClick={sync}
      title={label}
      aria-label={label}
      className="relative grid size-10 place-items-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/25"
    >
      <RefreshCw className={cn('size-5', syncing && 'animate-spin')} />
      {pending > 0 && (
        <span className="absolute -top-1 -right-1 grid h-5 min-w-5 place-items-center rounded-full bg-rose-500 px-1 text-[10px] font-bold">
          {pending > 99 ? '৯৯+' : toBnDigits(pending)}
        </span>
      )}
    </button>
  );
}
