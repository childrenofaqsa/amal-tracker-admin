import { formatDateBn, toBnDigits, WEEKDAYS_BN } from '@/lib/bn';
import { daysInMonth, parseIsoDate, toIsoDate } from './dates';
import type { Recurrence } from './types';

export const RECURRENCE_LABELS: Record<Recurrence['type'], string> = {
  daily: 'প্রতিদিন',
  weekly: 'প্রতি সপ্তাহ',
  monthly: 'প্রতি মাস',
};

const ascending = (a: number, b: number) => a - b;

export function isDueOn(recurrence: Recurrence, date: Date): boolean {
  if (recurrence.startDate && toIsoDate(date) < recurrence.startDate) return false;
  if (recurrence.type === 'daily') return true;
  if (recurrence.type === 'weekly') return recurrence.weekdays.includes(date.getDay());

  const lastDay = daysInMonth(date);
  const today = date.getDate();
  return recurrence.days.some((day) => Math.min(day, lastDay) === today);
}

export function describeRecurrence(recurrence: Recurrence): string {
  let text: string = RECURRENCE_LABELS[recurrence.type];

  if (recurrence.type === 'weekly') {
    const days = recurrence.weekdays.toSorted(ascending).map((d) => WEEKDAYS_BN[d]);
    text += `: ${days.join(', ')}`;
  } else if (recurrence.type === 'monthly') {
    const days = recurrence.days.toSorted(ascending).map((d) => toBnDigits(d));
    text += `: ${days.join(', ')} তারিখ`;
  }

  const start = recurrence.startDate ? parseIsoDate(recurrence.startDate) : null;
  if (start) text += ` (শুরু ${formatDateBn(start, false)})`;

  return text;
}
