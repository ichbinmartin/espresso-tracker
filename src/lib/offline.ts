import { get, set } from 'idb-keyval';
import { supabase } from './supabase';

const PENDING_KEY = 'pending_operations';

interface PendingOperation {
  id: string;
  type: 'insert' | 'update' | 'delete';
  table: 'coffees' | 'shots';
  data: Record<string, unknown>;
  timestamp: number;
}

export async function isOnline(): Promise<boolean> {
  return navigator.onLine;
}

export async function addPendingOperation(op: Omit<PendingOperation, 'id' | 'timestamp'>) {
  const pending = (await get<PendingOperation[]>(PENDING_KEY)) || [];
  pending.push({
    ...op,
    id: crypto.randomUUID(),
    timestamp: Date.now(),
  });
  await set(PENDING_KEY, pending);
}

export async function getPendingOperations(): Promise<PendingOperation[]> {
  return (await get<PendingOperation[]>(PENDING_KEY)) || [];
}

export async function clearPendingOperations() {
  await set(PENDING_KEY, []);
}

export async function syncPendingOperations(onProgress?: (msg: string) => void): Promise<void> {
  if (!navigator.onLine) return;

  const pending = await getPendingOperations();
  if (pending.length === 0) return;

  onProgress?.(`Synchronisiere ${pending.length} Änderungen...`);

  const sorted = [...pending].sort((a, b) => a.timestamp - b.timestamp);
  const failed: PendingOperation[] = [];

  for (const op of sorted) {
    try {
      if (op.type === 'insert') {
        const { error } = await supabase.from(op.table).upsert(op.data as any);
        if (error) throw error;
      } else if (op.type === 'update') {
        const { id: dataId, ...rest } = op.data as any;
        const { error } = await supabase.from(op.table).update(rest).eq('id', dataId);
        if (error) throw error;
      } else if (op.type === 'delete') {
        const { error } = await supabase.from(op.table).delete().eq('id', op.data.id as string);
        if (error) throw error;
      }
    } catch (e) {
      failed.push(op);
    }
  }

  await set(PENDING_KEY, failed);
  if (failed.length > 0) {
    onProgress?.(`${failed.length} Änderungen konnten nicht synchronisiert werden.`);
  } else {
    onProgress?.('Synchronisierung abgeschlossen.');
  }
}

// Local cache for offline reads
export async function cacheData(key: string, data: unknown) {
  await set(`cache_${key}`, data);
}

export async function getCachedData<T>(key: string): Promise<T | undefined> {
  return get<T>(`cache_${key}`);
}
