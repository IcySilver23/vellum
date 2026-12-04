import { releaseLabel } from '@/domain/labels';

describe('releaseLabel', () => {
  it('writes a month-precision date as a month and year', () => {
    expect(releaseLabel('2026-10', 'month')).toBe('October 2026');
    expect(releaseLabel('2025-09', 'month')).toBe('September 2025');
  });

  it('writes a day-precision date with its day', () => {
    expect(releaseLabel('2026-03-14', 'day')).toBe('14 March 2026');
  });

  it('writes a year-precision date as the year alone', () => {
    expect(releaseLabel('2026', 'year')).toBe('2026');
  });

  it('returns null when the date or precision is unknown', () => {
    expect(releaseLabel(null, 'none')).toBeNull();
    expect(releaseLabel('2026-10', 'none')).toBeNull();
    expect(releaseLabel('2026', 'month')).toBeNull();
    expect(releaseLabel('2026-13', 'month')).toBeNull();
  });
});
