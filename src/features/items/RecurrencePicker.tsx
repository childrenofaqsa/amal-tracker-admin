import { CalendarCheck, CalendarDays, CalendarRange, Check } from 'lucide-react';
import { useId } from 'react';
import { RECURRENCE_LABELS } from '@/domain/recurrence';
import type { RecurrenceType } from '@/domain/types';
import { toBnDigits, WEEKDAYS_BN, WEEKDAYS_BN_SHORT } from '@/lib/bn';
import { cn } from '@/lib/utils';

const TYPE_ICONS = { daily: CalendarCheck, weekly: CalendarDays, monthly: CalendarRange };
const TYPES: RecurrenceType[] = ['daily', 'weekly', 'monthly'];

export function RecurrenceTypePills({
  value,
  onChange,
}: {
  value: RecurrenceType;
  onChange: (type: RecurrenceType) => void;
}) {
  const name = useId();
  return (
    <fieldset className="grid grid-cols-3 gap-2">
      <legend className="sr-only">পুনরাবৃত্তির ধরন</legend>
      {TYPES.map((type) => {
        const Icon = TYPE_ICONS[type];
        const selected = value === type;
        return (
          <label
            key={type}
            className={cn(
              'inline-flex cursor-pointer items-center justify-center gap-1 rounded-full border px-2 py-2 text-sm font-medium whitespace-nowrap transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand-600',
              selected
                ? 'border-brand-800 bg-brand-800 text-white shadow-md'
                : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50',
            )}
          >
            <input
              type="radio"
              name={name}
              value={type}
              checked={selected}
              onChange={() => onChange(type)}
              className="sr-only"
            />
            <Icon className="size-4" aria-hidden />
            {RECURRENCE_LABELS[type]}
            {selected && (
              <Check className="size-4 rounded-full bg-white/90 p-0.5 text-brand-800" aria-hidden />
            )}
          </label>
        );
      })}
    </fieldset>
  );
}

function toggle(list: number[], value: number): number[] {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
}

const toggleClass = (selected: boolean) =>
  cn(
    'rounded-xl border text-sm font-medium transition-colors',
    selected
      ? 'border-brand-700 bg-brand-700 text-white'
      : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-50',
  );

export function WeekdayPicker({
  value,
  onChange,
}: {
  value: number[];
  onChange: (weekdays: number[]) => void;
}) {
  return (
    <fieldset>
      <legend className="sr-only">সপ্তাহের বার</legend>
      <div className="grid grid-cols-7 gap-1.5">
        {WEEKDAYS_BN_SHORT.map((short, day) => (
          <button
            key={short}
            type="button"
            aria-pressed={value.includes(day)}
            aria-label={WEEKDAYS_BN[day]}
            onClick={() => onChange(toggle(value, day))}
            className={cn(toggleClass(value.includes(day)), 'py-2')}
          >
            {short}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function MonthDayPicker({
  value,
  onChange,
}: {
  value: number[];
  onChange: (days: number[]) => void;
}) {
  return (
    <fieldset>
      <legend className="sr-only">মাসের তারিখ</legend>
      <div className="grid grid-cols-7 gap-1.5">
        {Array.from({ length: 31 }, (_, i) => i + 1).map((day) => (
          <button
            key={day}
            type="button"
            aria-pressed={value.includes(day)}
            aria-label={`${toBnDigits(day)} তারিখ`}
            onClick={() => onChange(toggle(value, day))}
            className={cn(toggleClass(value.includes(day)), 'aspect-square')}
          >
            {toBnDigits(day)}
          </button>
        ))}
      </div>
      <p className="mt-2 text-xs text-stone-500">
        যে মাসে নির্বাচিত তারিখ নেই (যেমন ৩১), সে মাসের শেষ দিনে দেখানো হবে।
      </p>
    </fieldset>
  );
}
