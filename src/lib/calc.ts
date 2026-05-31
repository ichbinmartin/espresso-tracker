// Pure calculation helpers shared across the app.
// Kept free of React / Supabase so they can be unit-tested in isolation.

/**
 * Stored brew ratio (yield / dose), rounded to two decimals.
 * Returns 0 when either value is missing or zero – matching how shots
 * are persisted in the database.
 */
export function computeBrewRatio(
  yieldGrams: number | null | undefined,
  dose: number | null | undefined
): number {
  if (!yieldGrams || !dose) return 0;
  return Math.round((yieldGrams / dose) * 100) / 100;
}

/**
 * Brew ratio formatted for display, e.g. "2.00". Returns the placeholder
 * "–" when it cannot be computed yet.
 */
export function formatBrewRatio(
  yieldGrams: number | null | undefined,
  dose: number | null | undefined
): string {
  if (!yieldGrams || !dose) return '–';
  return (yieldGrams / dose).toFixed(2);
}
