import { Link, useNavigate } from '@tanstack/react-router';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAllCategories, useAllItems } from '@/db/hooks';
import { addDays, parseIsoDate, toIsoDate } from '@/domain/dates';
import { formatDateBn, toBnDigits } from '@/lib/bn';
import { groupDueItems } from './groupDue';
import { SectionGroupCard } from './SectionGroupCard';

export function TodayView({ dateIso, todayIso }: { dateIso: string; todayIso: string }) {
  const navigate = useNavigate();
  const categories = useAllCategories();
  const items = useAllItems();
  const date = parseIsoDate(dateIso) ?? parseIsoDate(todayIso)!;
  const isToday = dateIso === todayIso;

  const goTo = (next: Date) => {
    const nextIso = toIsoDate(next);
    void navigate({ to: '/today', search: nextIso === todayIso ? {} : { date: nextIso } });
  };

  const groups =
    categories && items
      ? {
          amal: groupDueItems('amal', categories, items, date),
          azkar: groupDueItems('azkar', categories, items, date),
          attoshuddhi: groupDueItems('attoshuddhi', categories, items, date),
        }
      : null;
  const total = groups
    ? Object.values(groups)
        .flat()
        .reduce((sum, g) => sum + g.items.length, 0)
    : 0;

  return (
    <>
      <div className="rounded-3xl border border-stone-200 bg-white p-3 shadow-sm">
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            aria-label="আগের দিন"
            onClick={() => goTo(addDays(date, -1))}
          >
            <ChevronLeft />
          </Button>
          <div className="flex-1 text-center">
            <p className="font-bold text-brand-900" aria-live="polite">
              {formatDateBn(date)}
            </p>
            <p className="text-xs text-stone-500">
              {isToday ? 'আজ' : 'নির্বাচিত দিন'} · মোট {toBnDigits(total)}টি
            </p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            aria-label="পরের দিন"
            onClick={() => goTo(addDays(date, 1))}
          >
            <ChevronRight />
          </Button>
        </div>
        <div className="mt-2 flex items-center justify-center gap-2">
          <Input
            type="date"
            aria-label="তারিখ নির্বাচন"
            className="h-9 w-auto"
            value={toIsoDate(date)}
            onChange={(e) => {
              const picked = parseIsoDate(e.target.value);
              if (picked) goTo(picked);
            }}
          />
          {!isToday && (
            <Button variant="soft" size="sm" onClick={() => goTo(parseIsoDate(todayIso)!)}>
              আজ
            </Button>
          )}
        </div>
      </div>

      {!groups && (
        <output className="block rounded-2xl bg-white p-6 text-center text-stone-600">
          তথ্য লোড হচ্ছে...
        </output>
      )}
      {groups && total === 0 && (
        <div className="rounded-2xl bg-white p-6 text-center text-stone-600">
          <p>এই দিনে কোনো আমল নির্ধারিত নেই।</p>
          <Link
            to="/$section"
            params={{ section: 'amal' }}
            className="mt-2 inline-block font-semibold text-brand-700 underline"
          >
            আমল দেখুন বা যোগ করুন
          </Link>
        </div>
      )}
      {groups && total > 0 && (
        <>
          <SectionGroupCard section="amal" groups={groups.amal} />
          <SectionGroupCard section="azkar" groups={groups.azkar} />
          <SectionGroupCard section="attoshuddhi" groups={groups.attoshuddhi} />
        </>
      )}
    </>
  );
}
