// Pure analysis helpers for the extraction chart. Extracted from
// AnalysisPage so the maths can be regression-tested without rendering.
import type { Shot, Coffee } from '../types';

export interface AnalysisDataPoint {
  /** Age of the coffee (in whole days) at the time the shot was pulled. */
  coffeeAge: number;
  /** Extraction value = duration / yield, rounded to two decimals. */
  extractionValue: number;
  shot: Shot;
}

export interface TrendPoint {
  coffeeAge: number;
  trend: number;
}

/**
 * Build the chart data points for the given shots.
 *
 * - Optionally filtered to a single coffee.
 * - Each shot is matched to its coffee (embedded relation first, then the
 *   provided coffee list). Shots without a known coffee are dropped.
 * - Points with a negative coffee age (shot dated before the roast date)
 *   are dropped.
 */
export function computeAnalysisData(
  shots: Shot[],
  coffees: Coffee[],
  filterCoffeeId = ''
): AnalysisDataPoint[] {
  const filtered = filterCoffeeId
    ? shots.filter((s) => s.coffee_id === filterCoffeeId)
    : shots;

  return filtered
    .map((shot) => {
      const coffee = shot.coffee || coffees.find((c) => c.id === shot.coffee_id);
      if (!coffee) return null;

      const shotDate = new Date(shot.timestamp);
      const roastDate = new Date(coffee.roast_date);
      const coffeeAge = Math.floor(
        (shotDate.getTime() - roastDate.getTime()) / (1000 * 60 * 60 * 24)
      );
      const extractionValue =
        Math.round((shot.duration / shot.yield_grams) * 100) / 100;

      return { coffeeAge, extractionValue, shot } as AnalysisDataPoint;
    })
    .filter((d): d is AnalysisDataPoint => d !== null && d.coffeeAge >= 0);
}

/**
 * Least-squares trendline across the data points, returned as the two
 * endpoints (min/max coffee age) so it can be drawn as a single line.
 * Returns an empty array when there are fewer than two points.
 */
export function computeTrendline(data: AnalysisDataPoint[]): TrendPoint[] {
  if (data.length < 2) return [];

  const n = data.length;
  const sumX = data.reduce((s, d) => s + d.coffeeAge, 0);
  const sumY = data.reduce((s, d) => s + d.extractionValue, 0);
  const sumXY = data.reduce((s, d) => s + d.coffeeAge * d.extractionValue, 0);
  const sumX2 = data.reduce((s, d) => s + d.coffeeAge * d.coffeeAge, 0);

  const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
  const intercept = (sumY - slope * sumX) / n;

  const minX = Math.min(...data.map((d) => d.coffeeAge));
  const maxX = Math.max(...data.map((d) => d.coffeeAge));

  return [
    { coffeeAge: minX, trend: Math.round((slope * minX + intercept) * 100) / 100 },
    { coffeeAge: maxX, trend: Math.round((slope * maxX + intercept) * 100) / 100 },
  ];
}
