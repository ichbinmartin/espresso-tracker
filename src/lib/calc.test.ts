import { describe, it, expect } from 'vitest';
import { computeBrewRatio, formatBrewRatio } from './calc';

describe('computeBrewRatio', () => {
  it('computes yield / dose rounded to two decimals', () => {
    expect(computeBrewRatio(36, 18)).toBe(2);
    expect(computeBrewRatio(40, 18)).toBe(2.22);
    expect(computeBrewRatio(50, 18)).toBe(2.78);
  });

  it('returns 0 when yield or dose is missing or zero', () => {
    expect(computeBrewRatio(null, 18)).toBe(0);
    expect(computeBrewRatio(36, null)).toBe(0);
    expect(computeBrewRatio(0, 18)).toBe(0);
    expect(computeBrewRatio(36, 0)).toBe(0);
    expect(computeBrewRatio(undefined, undefined)).toBe(0);
  });
});

describe('formatBrewRatio', () => {
  it('formats yield / dose with two decimals', () => {
    expect(formatBrewRatio(36, 18)).toBe('2.00');
    expect(formatBrewRatio(40, 18)).toBe('2.22');
  });

  it('returns the placeholder when values are missing', () => {
    expect(formatBrewRatio(null, 18)).toBe('–');
    expect(formatBrewRatio(36, null)).toBe('–');
    expect(formatBrewRatio(0, 0)).toBe('–');
  });
});
