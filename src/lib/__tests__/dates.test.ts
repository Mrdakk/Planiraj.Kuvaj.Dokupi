import { describe, expect, it } from '@jest/globals';
import { dateKey, formatMonth, formatPickedDay, isCreatedToday, monthGrid, toISODate } from '@/lib/dates';

describe('isCreatedToday', () => {
  it('returns true for a recipe created this local day', () => {
    expect(isCreatedToday(new Date().toISOString())).toBe(true);
  });

  it('returns true for a date-only stamp matching local today', () => {
    expect(isCreatedToday(toISODate(new Date()))).toBe(true);
  });

  it('returns false for an older recipe', () => {
    expect(isCreatedToday('2020-01-01T12:00:00.000Z')).toBe(false);
  });

  it('returns false when createdAt is missing', () => {
    expect(isCreatedToday(undefined)).toBe(false);
    expect(isCreatedToday(null)).toBe(false);
    expect(isCreatedToday('')).toBe(false);
  });
});

describe('dateKey', () => {
  it('keeps a plain ISO date', () => {
    expect(dateKey('2026-09-10')).toBe('2026-09-10');
  });

  it('strips time from a timestamp so plan filters still match', () => {
    expect(dateKey('2026-09-10T12:00:00.000Z')).toBe('2026-09-10');
  });
});

describe('monthGrid', () => {
  it('starts weeks on Monday and pads the edges', () => {
    const weeks = monthGrid(2026, 11);
    expect(weeks[0]).toEqual([null, '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06']);
    expect(weeks[weeks.length - 1]).toEqual(['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', null, null, null]);
  });

  it('has no padding when a month fills whole weeks', () => {
    const weeks = monthGrid(2027, 1);
    expect(weeks).toHaveLength(4);
    expect(weeks.flat()).not.toContain(null);
  });

  it('knows leap years', () => {
    expect(monthGrid(2028, 1).flat()).toContain('2028-02-29');
    expect(monthGrid(2027, 1).flat()).not.toContain('2027-02-29');
  });
});

describe('picked day labels', () => {
  it('names the month and the day with the year', () => {
    expect(formatMonth(2026, 11)).toBe('Decembar 2026');
    expect(formatPickedDay('2026-12-02')).toBe('sre 2. dec 2026');
    expect(formatPickedDay(null)).toBe('');
  });
});
