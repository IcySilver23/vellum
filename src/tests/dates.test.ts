import { dayKey } from '@/domain/dates';

describe('local day key', () => {
  it('pads the month and day so keys sort as dates', () => {
    expect(dayKey(new Date(2026, 0, 5))).toBe('2026-01-05');
    expect(dayKey(new Date(2026, 11, 24))).toBe('2026-12-24');
  });
});
