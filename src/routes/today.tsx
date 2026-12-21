import { createFileRoute } from '@tanstack/react-router';
import { AppHeader, PageBody } from '@/components/AppHeader';
import { parseIsoDate } from '@/domain/dates';
import { TodayView } from '@/features/today/TodayView';
import { useTodayIso } from '@/lib/useToday';

type TodaySearch = { date?: string };

export const Route = createFileRoute('/today')({
  validateSearch: (search: Record<string, unknown>): TodaySearch =>
    typeof search.date === 'string' && parseIsoDate(search.date) ? { date: search.date } : {},
  component: TodayPage,
});

function TodayPage() {
  const { date } = Route.useSearch();
  const todayIso = useTodayIso();

  return (
    <>
      <AppHeader
        subtitle="আজকের আমল, আযকার ও আত্মশুদ্ধি"
        back={{ to: '/$section', params: { section: 'amal' } }}
      />
      <PageBody>
        <TodayView dateIso={date ?? todayIso} todayIso={todayIso} />
      </PageBody>
    </>
  );
}
