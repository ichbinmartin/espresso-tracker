import { describe, it, expect, beforeEach, vi } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';

vi.mock('../lib/supabase');
vi.mock('idb-keyval');

import { useCoffees } from './useCoffees';
import { queueResult, resetSupabaseMock, supabaseMock } from '../lib/supabase';
import { __resetStore } from 'idb-keyval';
import { makeCoffee } from '../test/fixtures';

function setOnline(value: boolean) {
  Object.defineProperty(navigator, 'onLine', { value, configurable: true });
}

beforeEach(() => {
  resetSupabaseMock();
  __resetStore();
  setOnline(true);
});

describe('useCoffees', () => {
  it('does not fetch without a user id', async () => {
    const { result } = renderHook(() => useCoffees(undefined));
    await waitFor(() => expect(result.current.coffees).toEqual([]));
    expect(supabaseMock.from).not.toHaveBeenCalled();
  });

  it('fetches coffees for the user when online', async () => {
    const coffees = [makeCoffee({ id: 'c1' }), makeCoffee({ id: 'c2' })];
    queueResult({ data: coffees, error: null });

    const { result } = renderHook(() => useCoffees('user-1'));

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.coffees).toEqual(coffees);
    expect(supabaseMock.from).toHaveBeenCalledWith('coffees');
    expect(supabaseMock.builder.eq).toHaveBeenCalledWith('user_id', 'user-1');
  });

  it('falls back to cached coffees when offline', async () => {
    const cached = [makeCoffee({ id: 'cached' })];
    // Seed the cache via an initial online fetch.
    queueResult({ data: cached, error: null });
    const { result, rerender } = renderHook(({ id }) => useCoffees(id), {
      initialProps: { id: 'user-1' },
    });
    await waitFor(() => expect(result.current.coffees).toEqual(cached));

    setOnline(false);
    await act(async () => {
      await result.current.fetchCoffees();
    });
    rerender({ id: 'user-1' });

    expect(result.current.coffees).toEqual(cached);
  });

  it('adds a coffee online and prepends it to the list', async () => {
    queueResult({ data: [], error: null }); // initial fetch
    const { result } = renderHook(() => useCoffees('user-1'));
    await waitFor(() => expect(result.current.loading).toBe(false));

    const saved = makeCoffee({ id: 'new', roastery: 'Bonanza' });
    queueResult({ data: saved, error: null }); // insert().select().single()

    let returned;
    await act(async () => {
      returned = await result.current.addCoffee({
        roastery: 'Bonanza',
        name: 'Brazil',
        roast_date: '2026-05-20',
        variety: '',
      });
    });

    expect(returned).toEqual(saved);
    expect(result.current.coffees[0]).toEqual(saved);
    expect(supabaseMock.builder.insert).toHaveBeenCalled();
  });

  it('queues an add when offline', async () => {
    setOnline(false);
    const { result } = renderHook(() => useCoffees('user-1'));
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.addCoffee({
        roastery: 'Local',
        name: 'Offline Bean',
        roast_date: '2026-05-20',
        variety: 'Bourbon',
      });
    });

    expect(result.current.coffees).toHaveLength(1);
    expect(result.current.coffees[0].name).toBe('Offline Bean');
    // No insert call while offline.
    expect(supabaseMock.builder.insert).not.toHaveBeenCalled();
  });

  it('rejects add when not logged in', async () => {
    const { result } = renderHook(() => useCoffees(undefined));
    await waitFor(() => expect(result.current.loading).toBe(true));

    await expect(
      result.current.addCoffee({ roastery: 'x', name: 'y', roast_date: '2026-05-20', variety: '' })
    ).rejects.toThrow('Nicht eingeloggt');
  });

  it('updates a coffee in place', async () => {
    const existing = makeCoffee({ id: 'c1', roastery: 'Old' });
    queueResult({ data: [existing], error: null }); // initial fetch
    const { result } = renderHook(() => useCoffees('user-1'));
    await waitFor(() => expect(result.current.coffees).toHaveLength(1));

    queueResult({ error: null }); // update().eq()
    await act(async () => {
      await result.current.updateCoffee('c1', {
        roastery: 'New',
        name: 'Renamed',
        roast_date: '2026-05-21',
        variety: '',
      });
    });

    expect(result.current.coffees[0].roastery).toBe('New');
    expect(result.current.coffees[0].name).toBe('Renamed');
  });

  it('blocks deletion when shots are still linked', async () => {
    const existing = makeCoffee({ id: 'c1' });
    queueResult({ data: [existing], error: null }); // initial fetch
    const { result } = renderHook(() => useCoffees('user-1'));
    await waitFor(() => expect(result.current.coffees).toHaveLength(1));

    queueResult({ count: 2 }); // linked-shots count query

    await expect(result.current.deleteCoffee('c1')).rejects.toThrow(
      /nicht gelöscht werden/
    );
    expect(result.current.coffees).toHaveLength(1);
  });

  it('deletes a coffee with no linked shots', async () => {
    const existing = makeCoffee({ id: 'c1' });
    queueResult({ data: [existing], error: null }); // initial fetch
    const { result } = renderHook(() => useCoffees('user-1'));
    await waitFor(() => expect(result.current.coffees).toHaveLength(1));

    queueResult({ count: 0 }, { error: null }); // count query, then delete

    await act(async () => {
      await result.current.deleteCoffee('c1');
    });

    expect(result.current.coffees).toHaveLength(0);
  });
});
