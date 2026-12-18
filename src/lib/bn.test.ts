import { describe, expect, it } from 'vitest';
import { parseIsoDate, toIsoDate } from '@/domain/dates';
import { formatBytesBn, formatDateBn, toBnDigits } from './bn';

describe('bn helpers', () => {
  it('converts digits', () => {
    expect(toBnDigits(2026)).toBe('২০২৬');
    expect(toBnDigits('12.5')).toBe('১২.৫');
  });

  it('formats dates', () => {
    expect(formatDateBn(new Date(2026, 10, 6))).toBe('শুক্রবার, ৬ নভেম্বর ২০২৬');
  });

  it('formats bytes', () => {
    expect(formatBytesBn(512)).toBe('৫১২ বাইট');
    expect(formatBytesBn(1536)).toBe('১.৫ KB');
  });
});

describe('dates', () => {
  it('round-trips local ISO dates and rejects invalid ones', () => {
    expect(toIsoDate(new Date(2026, 0, 5))).toBe('2026-01-05');
    expect(parseIsoDate('2026-02-30')).toBeNull();
    expect(parseIsoDate('nope')).toBeNull();
    expect(parseIsoDate('2026-11-06')?.getDay()).toBe(5);
  });
});
