import { describe, it, expect, beforeEach, vi } from 'vitest';

vi.mock('idb-keyval');
vi.mock('./supabase');

import {
  addPendingOperation,
  getPendingOperations,
  clearPendingOperations,
  syncPendingOperations,
  cacheData,
  getCachedData,
  isOnline,
} from './offline';
import { __resetStore } from 'idb-keyval';
import { queueResult, resetSupabaseMock, supabaseMock } from './supabase';

function setOnline(value: boolean) {
  Object.defineProperty(navigator, 'onLine', { value, configurable: true });
}

beforeEach(() => {
  __resetStore();
  resetSupabaseMock();
  setOnline(true);
});

describe('isOnline', () => {
  it('reflects navigator.onLine', async () => {
    setOnline(true);
    expect(await isOnline()).toBe(true);
    setOnline(false);
    expect(await isOnline()).toBe(false);
  });
});

describe('pending operations queue', () => {
  it('starts empty', async () => {
    expect(await getPendingOperations()).toEqual([]);
  });

  it('appends operations with a generated id and timestamp', async () => {
    await addPendingOperation({ type: 'insert', table: 'coffees', data: { id: 'c1' } });

    const pending = await getPendingOperations();
    expect(pending).toHaveLength(1);
    expect(pending[0]).toMatchObject({ type: 'insert', table: 'coffees', data: { id: 'c1' } });
    expect(typeof pending[0].id).toBe('string');
    expect(typeof pending[0].timestamp).toBe('number');
  });

  it('clears the queue', async () => {
    await addPendingOperation({ type: 'delete', table: 'shots', data: { id: 's1' } });
    await clearPendingOperations();
    expect(await getPendingOperations()).toEqual([]);
  });
});

describe('cacheData / getCachedData', () => {
  it('round-trips cached values', async () => {
    await cacheData('coffees_user-1', [{ id: 'c1' }]);
    expect(await getCachedData('coffees_user-1')).toEqual([{ id: 'c1' }]);
  });

  it('returns undefined for unknown keys', async () => {
    expect(await getCachedData('nope')).toBeUndefined();
  });
});

describe('syncPendingOperations', () => {
  it('does nothing while offline', async () => {
    setOnline(false);
    await addPendingOperation({ type: 'insert', table: 'coffees', data: { id: 'c1' } });

    await syncPendingOperations();

    // still queued, supabase never touched
    expect(await getPendingOperations()).toHaveLength(1);
    expect(supabaseMock.from).not.toHaveBeenCalled();
  });

  it('returns early when there is nothing to sync', async () => {
    const onProgress = vi.fn();
    await syncPendingOperations(onProgress);
    expect(onProgress).not.toHaveBeenCalled();
  });

  it('flushes inserts/updates/deletes in timestamp order and clears the queue', async () => {
    await addPendingOperation({ type: 'insert', table: 'coffees', data: { id: 'c1' } });
    await addPendingOperation({ type: 'update', table: 'shots', data: { id: 's1', dose: 18 } });
    await addPendingOperation({ type: 'delete', table: 'shots', data: { id: 's2' } });

    queueResult({ error: null }, { error: null }, { error: null });

    const onProgress = vi.fn();
    await syncPendingOperations(onProgress);

    expect(supabaseMock.builder.upsert).toHaveBeenCalledWith({ id: 'c1' });
    expect(supabaseMock.builder.update).toHaveBeenCalledWith({ dose: 18 });
    expect(supabaseMock.builder.delete).toHaveBeenCalled();
    expect(await getPendingOperations()).toEqual([]);
    expect(onProgress).toHaveBeenLastCalledWith('Synchronisierung abgeschlossen.');
  });

  it('keeps operations that fail to sync', async () => {
    await addPendingOperation({ type: 'insert', table: 'coffees', data: { id: 'c1' } });
    await addPendingOperation({ type: 'insert', table: 'coffees', data: { id: 'c2' } });

    // first upsert fails, second succeeds
    queueResult({ error: { message: 'boom' } }, { error: null });

    const onProgress = vi.fn();
    await syncPendingOperations(onProgress);

    const remaining = await getPendingOperations();
    expect(remaining).toHaveLength(1);
    expect(remaining[0].data).toEqual({ id: 'c1' });
    expect(onProgress).toHaveBeenLastCalledWith(
      '1 Änderungen konnten nicht synchronisiert werden.'
    );
  });
});
