// Manual mock for `src/lib/supabase`, used automatically by Vitest when a test
// calls `vi.mock('../lib/supabase')` (or the relative equivalent).
//
// The query builder is chainable and *thenable*: every chain method returns the
// same builder, and awaiting it (or calling `.single()`) resolves the next
// queued result. Tests stage results with `queueResult(...)` in the order the
// code under test will consume them.
import { vi } from 'vitest';

type QueryResult = Record<string, unknown>;

const resultQueue: QueryResult[] = [];

function nextResult(): QueryResult {
  return resultQueue.length ? (resultQueue.shift() as QueryResult) : { data: null, error: null };
}

/** Stage the result(s) the next terminal query/queries will resolve to. */
export function queueResult(...results: QueryResult[]): void {
  resultQueue.push(...results);
}

const chainMethods = [
  'select',
  'insert',
  'update',
  'delete',
  'upsert',
  'eq',
  'neq',
  'order',
  'match',
  'limit',
] as const;

type Builder = {
  [K in (typeof chainMethods)[number]]: ReturnType<typeof vi.fn>;
} & {
  single: ReturnType<typeof vi.fn>;
  then: (onFulfilled: (v: QueryResult) => unknown, onRejected?: (e: unknown) => unknown) => Promise<unknown>;
};

const builder = {} as Builder;
for (const method of chainMethods) {
  builder[method] = vi.fn(() => builder);
}
builder.single = vi.fn(() => Promise.resolve(nextResult()));
builder.then = (onFulfilled, onRejected) =>
  Promise.resolve(nextResult()).then(onFulfilled, onRejected);

const from = vi.fn(() => builder);

// --- Auth -----------------------------------------------------------------
const subscription = { unsubscribe: vi.fn() };

const auth = {
  getSession: vi.fn(() => Promise.resolve({ data: { session: null }, error: null })),
  onAuthStateChange: vi.fn(() => ({ data: { subscription } })),
  signUp: vi.fn(() => Promise.resolve({ data: { user: null, session: null }, error: null })),
  signInWithPassword: vi.fn(() =>
    Promise.resolve({ data: { user: null, session: null }, error: null })
  ),
  signOut: vi.fn(() => Promise.resolve({ error: null })),
  resetPasswordForEmail: vi.fn(() => Promise.resolve({ data: {}, error: null })),
  updateUser: vi.fn(() => Promise.resolve({ data: { user: null }, error: null })),
};

export const supabase = { from, auth };

// Expose the builder + subscription so tests can make assertions on calls.
export const supabaseMock = { from, builder, auth, subscription };

/** Reset all spies and clear the staged result queue between tests. */
export function resetSupabaseMock(): void {
  resultQueue.length = 0;
  from.mockClear();
  for (const method of chainMethods) builder[method].mockClear();
  builder.single.mockClear();
  subscription.unsubscribe.mockClear();

  auth.getSession.mockReset();
  auth.getSession.mockResolvedValue({ data: { session: null }, error: null } as any);
  auth.onAuthStateChange.mockReset();
  auth.onAuthStateChange.mockReturnValue({ data: { subscription } } as any);
  auth.signUp.mockReset();
  auth.signUp.mockResolvedValue({ data: { user: null, session: null }, error: null } as any);
  auth.signInWithPassword.mockReset();
  auth.signInWithPassword.mockResolvedValue({
    data: { user: null, session: null },
    error: null,
  } as any);
  auth.signOut.mockReset();
  auth.signOut.mockResolvedValue({ error: null } as any);
  auth.resetPasswordForEmail.mockReset();
  auth.resetPasswordForEmail.mockResolvedValue({ data: {}, error: null } as any);
  auth.updateUser.mockReset();
  auth.updateUser.mockResolvedValue({ data: { user: null }, error: null } as any);
}
