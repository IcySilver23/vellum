import { RISE, riseDelay, shouldRise } from '@/components/ui/riseInTiming';

describe('rise-in', () => {
  it('keeps the teardown timings', () => {
    expect(RISE).toEqual({ distance: 14, duration: 350, stagger: 40, maxSteps: 8 });
  });

  it('starts the first row at once and the next 40ms apart', () => {
    expect([0, 1, 2].map((index) => riseDelay(index, false))).toEqual([0, 40, 80]);
  });

  it('stops staggering after the eighth step', () => {
    expect(riseDelay(8, false)).toBe(320);
    expect(riseDelay(40, false)).toBe(320);
  });

  it('treats a negative position as the first row', () => {
    expect(riseDelay(-3, false)).toBe(0);
  });

  it('never waits when motion is reduced', () => {
    expect(riseDelay(4, true)).toBe(0);
  });

  it('does not wait to rise in a hidden tab', () => {
    expect(shouldRise(false, false)).toBe(false);
    expect(shouldRise(false, true)).toBe(true);
    expect(shouldRise(true, true)).toBe(false);
  });
});
