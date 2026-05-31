import { describe, it, expect } from 'vitest';
import { computeAnalysisData, computeTrendline } from './analysis';
import { makeCoffee, makeShot } from '../test/fixtures';

describe('computeAnalysisData', () => {
  it('computes coffee age (days) and extraction value per shot', () => {
    const coffee = makeCoffee({ id: 'c1', roast_date: '2026-05-01' });
    const shot = makeShot({
      coffee_id: 'c1',
      timestamp: '2026-05-11T00:00:00.000Z', // 10 days after roast
      duration: 30,
      yield_grams: 36,
    });

    const data = computeAnalysisData([shot], [coffee]);

    expect(data).toHaveLength(1);
    expect(data[0].coffeeAge).toBe(10);
    // 30 / 36 = 0.8333 -> rounded to 0.83
    expect(data[0].extractionValue).toBe(0.83);
    expect(data[0].shot).toBe(shot);
  });

  it('prefers the embedded coffee relation over the coffees list', () => {
    const embedded = makeCoffee({ id: 'cE', roast_date: '2026-05-01' });
    const shot = makeShot({ coffee_id: 'cX', coffee: embedded, timestamp: '2026-05-06T00:00:00.000Z' });

    const data = computeAnalysisData([shot], []);

    expect(data).toHaveLength(1);
    expect(data[0].coffeeAge).toBe(5);
  });

  it('drops shots whose coffee cannot be resolved', () => {
    const shot = makeShot({ coffee_id: 'missing', coffee: undefined });
    expect(computeAnalysisData([shot], [])).toEqual([]);
  });

  it('drops shots pulled before the roast date (negative age)', () => {
    const coffee = makeCoffee({ id: 'c1', roast_date: '2026-05-10' });
    const shot = makeShot({ coffee_id: 'c1', timestamp: '2026-05-01T00:00:00.000Z' });

    expect(computeAnalysisData([shot], [coffee])).toEqual([]);
  });

  it('filters by coffee id when provided', () => {
    const c1 = makeCoffee({ id: 'c1', roast_date: '2026-05-01' });
    const c2 = makeCoffee({ id: 'c2', roast_date: '2026-05-01' });
    const s1 = makeShot({ coffee_id: 'c1', timestamp: '2026-05-05T00:00:00.000Z' });
    const s2 = makeShot({ coffee_id: 'c2', timestamp: '2026-05-05T00:00:00.000Z' });

    const data = computeAnalysisData([s1, s2], [c1, c2], 'c1');

    expect(data).toHaveLength(1);
    expect(data[0].shot).toBe(s1);
  });
});

describe('computeTrendline', () => {
  it('returns an empty array for fewer than two points', () => {
    const coffee = makeCoffee({ id: 'c1', roast_date: '2026-05-01' });
    const data = computeAnalysisData(
      [makeShot({ coffee_id: 'c1', timestamp: '2026-05-05T00:00:00.000Z' })],
      [coffee]
    );
    expect(computeTrendline(data)).toEqual([]);
  });

  it('fits a least-squares line through the points', () => {
    const coffee = makeCoffee({ id: 'c1', roast_date: '2026-05-01' });
    // Construct points with a clean linear relationship: extraction grows
    // by ~0.x per day. ages 0,5,10 with extraction 1, 2, 3.
    const shots = [
      makeShot({ coffee_id: 'c1', timestamp: '2026-05-01T00:00:00.000Z', duration: 36, yield_grams: 36 }), // age 0, ext 1
      makeShot({ coffee_id: 'c1', timestamp: '2026-05-06T00:00:00.000Z', duration: 72, yield_grams: 36 }), // age 5, ext 2
      makeShot({ coffee_id: 'c1', timestamp: '2026-05-11T00:00:00.000Z', duration: 108, yield_grams: 36 }), // age 10, ext 3
    ];
    const data = computeAnalysisData(shots, [coffee]);
    const trend = computeTrendline(data);

    expect(trend).toHaveLength(2);
    expect(trend[0]).toEqual({ coffeeAge: 0, trend: 1 });
    expect(trend[1]).toEqual({ coffeeAge: 10, trend: 3 });
  });

  it('returns endpoints at the min and max coffee age', () => {
    const coffee = makeCoffee({ id: 'c1', roast_date: '2026-05-01' });
    const data = computeAnalysisData(
      [
        makeShot({ coffee_id: 'c1', timestamp: '2026-05-04T00:00:00.000Z' }), // age 3
        makeShot({ coffee_id: 'c1', timestamp: '2026-05-09T00:00:00.000Z' }), // age 8
      ],
      [coffee]
    );
    const trend = computeTrendline(data);
    expect(trend[0].coffeeAge).toBe(3);
    expect(trend[1].coffeeAge).toBe(8);
  });
});
