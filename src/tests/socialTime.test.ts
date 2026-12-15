import { timeAgo } from '@/features/social/time';

describe('social time labels', () => {
  const now = new Date('2026-12-15T12:00:00Z').getTime();

  it('shows short ages for recent posts', () => {
    expect(timeAgo(now - 10_000, now)).toBe('just now');
    expect(timeAgo(now - 5 * 60_000, now)).toBe('5m');
    expect(timeAgo(now - 3 * 3_600_000, now)).toBe('3h');
    expect(timeAgo(now - 2 * 86_400_000, now)).toBe('2d');
  });

  it('shows a day and month after a week', () => {
    const old = new Date('2026-12-05T12:00:00Z').getTime();
    expect(timeAgo(old, now)).toBe('5 Dec');
  });

  it('never shows a negative age for future timestamps', () => {
    expect(timeAgo(now + 60_000, now)).toBe('just now');
  });
});
