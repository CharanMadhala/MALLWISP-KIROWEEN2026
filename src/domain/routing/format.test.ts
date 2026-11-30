import { describe, expect, it } from 'vitest';

import { minutesRoundedUp, roundDistanceM } from './format';

describe('roundDistanceM', () => {
  it('rounds to the nearest 10 m, halves up', () => {
    expect(roundDistanceM(0)).toBe(0);
    expect(roundDistanceM(4.9)).toBe(0);
    expect(roundDistanceM(5)).toBe(10);
    expect(roundDistanceM(14.9)).toBe(10);
    expect(roundDistanceM(15)).toBe(20);
    expect(roundDistanceM(25)).toBe(30);
    expect(roundDistanceM(184)).toBe(180);
  });
});

describe('minutesRoundedUp', () => {
  it('rounds up to whole minutes', () => {
    expect(minutesRoundedUp(0)).toBe(0);
    expect(minutesRoundedUp(1)).toBe(1);
    expect(minutesRoundedUp(59999)).toBe(1);
    expect(minutesRoundedUp(60000)).toBe(1);
    expect(minutesRoundedUp(60001)).toBe(2);
    expect(minutesRoundedUp(117668)).toBe(2);
  });
});
