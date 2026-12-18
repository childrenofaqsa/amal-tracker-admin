import { describe, expect, it } from 'vitest';
import { describeRecurrence, isDueOn } from './recurrence';

// 2026-11-06 is a Friday (getDay() === 5).
const friday = new Date(2026, 10, 6);

describe('isDueOn', () => {
  it('daily is always due', () => {
    expect(isDueOn({ type: 'daily' }, friday)).toBe(true);
  });

  it('respects the start date', () => {
    expect(isDueOn({ type: 'daily', startDate: '2026-11-07' }, friday)).toBe(false);
    expect(isDueOn({ type: 'daily', startDate: '2026-11-06' }, friday)).toBe(true);
    expect(isDueOn({ type: 'daily', startDate: '2026-01-01' }, friday)).toBe(true);
  });

  it('weekly matches selected weekdays only', () => {
    expect(isDueOn({ type: 'weekly', weekdays: [5] }, friday)).toBe(true);
    expect(isDueOn({ type: 'weekly', weekdays: [0, 1] }, friday)).toBe(false);
  });

  it('monthly matches selected days', () => {
    expect(isDueOn({ type: 'monthly', days: [6, 20] }, friday)).toBe(true);
    expect(isDueOn({ type: 'monthly', days: [7] }, friday)).toBe(false);
  });

  it('monthly days past the end of the month fall on the last day', () => {
    const feb28 = new Date(2026, 1, 28);
    const feb27 = new Date(2026, 1, 27);
    expect(isDueOn({ type: 'monthly', days: [31] }, feb28)).toBe(true);
    expect(isDueOn({ type: 'monthly', days: [30] }, feb27)).toBe(false);
    const leapFeb29 = new Date(2028, 1, 29);
    expect(isDueOn({ type: 'monthly', days: [30] }, leapFeb29)).toBe(true);
    const nov30 = new Date(2026, 10, 30);
    expect(isDueOn({ type: 'monthly', days: [31] }, nov30)).toBe(true);
  });
});

describe('describeRecurrence', () => {
  it('describes each type in Bengali', () => {
    expect(describeRecurrence({ type: 'daily' })).toBe('প্রতিদিন');
    expect(describeRecurrence({ type: 'weekly', weekdays: [5, 1] })).toBe(
      'প্রতি সপ্তাহ: সোমবার, শুক্রবার',
    );
    expect(describeRecurrence({ type: 'monthly', days: [15, 1] })).toBe('প্রতি মাস: ১, ১৫ তারিখ');
  });

  it('includes the start date', () => {
    expect(describeRecurrence({ type: 'daily', startDate: '2026-11-06' })).toBe(
      'প্রতিদিন (শুরু ৬ নভেম্বর ২০২৬)',
    );
  });
});
