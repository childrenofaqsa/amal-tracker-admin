import { useEffect, useState } from 'react';
import { toIsoDate } from '@/domain/dates';

/** Today's local ISO date; re-evaluated when the tab regains focus so it rolls over at midnight. */
export function useTodayIso(): string {
  const [today, setToday] = useState(() => toIsoDate(new Date()));

  useEffect(() => {
    const refresh = () => setToday(toIsoDate(new Date()));
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);

  return today;
}
