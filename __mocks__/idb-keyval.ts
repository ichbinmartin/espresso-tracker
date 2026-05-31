// In-memory manual mock for `idb-keyval`, used by `vi.mock('idb-keyval')`.
// Mirrors the small subset of the API the app relies on.
const store = new Map<string, unknown>();

export async function get<T>(key: string): Promise<T | undefined> {
  return store.get(key) as T | undefined;
}

export async function set(key: string, value: unknown): Promise<void> {
  store.set(key, value);
}

export async function del(key: string): Promise<void> {
  store.delete(key);
}

/** Test helper – wipe the in-memory store between tests. */
export function __resetStore(): void {
  store.clear();
}
