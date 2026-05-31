// Shared test fixtures for building Coffee / Shot objects.
import type { Coffee, Shot } from '../types';

let seq = 0;
const nextId = (prefix: string) => `${prefix}-${++seq}`;

export function makeCoffee(overrides: Partial<Coffee> = {}): Coffee {
  return {
    id: nextId('coffee'),
    user_id: 'user-1',
    roastery: 'The Barn',
    name: 'Ethiopia Guji',
    roast_date: '2026-05-01',
    variety: 'Heirloom',
    created_at: '2026-05-01T08:00:00.000Z',
    updated_at: '2026-05-01T08:00:00.000Z',
    ...overrides,
  };
}

export function makeShot(overrides: Partial<Shot> = {}): Shot {
  return {
    id: nextId('shot'),
    user_id: 'user-1',
    coffee_id: 'coffee-1',
    timestamp: '2026-05-10T08:00:00.000Z',
    grind_size: 8.5,
    dose: 18,
    duration: 28,
    yield_grams: 36,
    brew_ratio: 2,
    created_at: '2026-05-10T08:00:00.000Z',
    updated_at: '2026-05-10T08:00:00.000Z',
    ...overrides,
  };
}
