import { describe, it, expect, beforeEach, vi } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';

vi.mock('../lib/supabase');
vi.mock('idb-keyval');

import { useShots } from './useShots';
import { queueResult, resetSupabaseMock, supabaseMock } from '../lib/supabase';
import { __resetStore } from 'idb-keyval';
import { makeShot } from '../test/fixtures';

function setOnline(value: boolean) {
  Object.defineProperty(navigator, 'onLine', { value, configurable: true });
}

const validForm = {
  coffee_id: 'c1',
  timestamp: '2026-05-20T08:00:00.000Z',
  grind_size: 8.5,
  dose: 18,
  duration: 28,
  yield_grams: 36,
};

beforeEach(() => {
  resetSupabaseMock();
  __resetStore();
  setOnline(true);
});

describe('useShots', () => {
  it('fetches shots with the embedded coffee relation', async () => {
    const shots = [makeShot({ id: 's1' })];
    queueResult({ data: shots, error: null });

    const { result } = renderHook(() => useShots('user-1'));

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.shots).toEqual(shots);
    expect(supabaseMock.from).toHaveBeenCalledWith('shots');
    expect(supabaseMock.builder.select).toHaveBeenCalledWith('*, coffee:coffees(*)');
  });

  it('adds a shot online, computing the brew ratio', async () => {
    queueResult({ data: [], error: null }); // initial fetch
    const { result } = renderHook(() => useShots('user-1'));
    await waitFor(() => expect(result.current.loading).toBe(false));

    const saved = makeShot({ id: 'new', brew_ratio: 2 });
    queueResult({ data: saved, error: null }); // insert().select().single()

    let returned;
    await act(async () => {
      returned = await result.current.addShot(validForm);
    });

    expect(returned).toEqual(saved);
    expect(result.current.shots[0]).toEqual(saved);

    const insertArg = supabaseMock.builder.insert.mock.calls[0][0];
    expect(insertArg.brew_ratio).toBe(2); // 36 / 18
    expect(insertArg.coffee_id).toBe('c1');
  });

  it('queues an add when offline and stores the brew ratio locally', async () => {
    setOnline(false);
    const { result } = renderHook(() => useShots('user-1'));
    await waitFor(() => expect(result.current.loading).toBe(false));

    let returned;
    await act(async () => {
      returned = await result.current.addShot({ ...validForm, yield_grams: 45 });
    });

    expect(supabaseMock.builder.insert).not.toHaveBeenCalled();
    expect(result.current.shots).toHaveLength(1);
    // 45 / 18 = 2.5
    expect(returned).toMatchObject({ brew_ratio: 2.5 });
  });

  it('rejects add when not logged in', async () => {
    const { result } = renderHook(() => useShots(undefined));
    await expect(result.current.addShot(validForm)).rejects.toThrow('Nicht eingeloggt');
  });

  it('updates a shot and refetches', async () => {
    const existing = makeShot({ id: 's1', dose: 18 });
    queueResult({ data: [existing], error: null }); // initial fetch
    const { result } = renderHook(() => useShots('user-1'));
    await waitFor(() => expect(result.current.shots).toHaveLength(1));

    const refetched = makeShot({ id: 's1', dose: 20, brew_ratio: 1.8 });
    queueResult({ error: null }, { data: [refetched], error: null }); // update().eq(), then refetch

    await act(async () => {
      await result.current.updateShot('s1', { ...validForm, dose: 20, yield_grams: 36 });
    });

    expect(supabaseMock.builder.update).toHaveBeenCalled();
    expect(result.current.shots).toEqual([refetched]);
  });

  it('deletes a shot online', async () => {
    const existing = makeShot({ id: 's1' });
    queueResult({ data: [existing], error: null }); // initial fetch
    const { result } = renderHook(() => useShots('user-1'));
    await waitFor(() => expect(result.current.shots).toHaveLength(1));

    queueResult({ error: null }); // delete().eq()
    await act(async () => {
      await result.current.deleteShot('s1');
    });

    expect(result.current.shots).toHaveLength(0);
    expect(supabaseMock.builder.delete).toHaveBeenCalled();
  });

  it('throws when supabase returns an error on add', async () => {
    queueResult({ data: [], error: null }); // initial fetch
    const { result } = renderHook(() => useShots('user-1'));
    await waitFor(() => expect(result.current.loading).toBe(false));

    queueResult({ data: null, error: { message: 'insert failed' } });

    await expect(result.current.addShot(validForm)).rejects.toMatchObject({
      message: 'insert failed',
    });
  });
});
