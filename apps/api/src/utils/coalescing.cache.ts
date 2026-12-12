/**
 * In-memory cache that also coalesces concurrent loads: while a key is being
 * loaded, every caller shares the same promise, so a burst of identical
 * requests costs one load instead of one each. A failed load isn't cached,
 * so the next caller retries.
 *
 * One instance per Fastify process (same scaling caveat as EventHub).
 */
interface Entry<V> {
  promise: Promise<V>;
  /** Epoch ms after which the entry is stale. Infinity while loading. */
  expiresAt: number;
}

export class CoalescingCache<V> {
  private readonly entries = new Map<string, Entry<V>>();

  get(key: string, loader: () => Promise<V>, ttlMs: number): Promise<V> {
    const existing = this.entries.get(key);
    if (existing && existing.expiresAt > Date.now()) return existing.promise;

    const entry: Entry<V> = { promise: loader(), expiresAt: Infinity };
    this.entries.set(key, entry);
    entry.promise.then(
      () => {
        // Only touch the entry if it wasn't invalidated or replaced meanwhile.
        if (this.entries.get(key) === entry) entry.expiresAt = Date.now() + ttlMs;
      },
      () => {
        if (this.entries.get(key) === entry) this.entries.delete(key);
      }
    );
    return entry.promise;
  }

  invalidate(key: string): void {
    this.entries.delete(key);
  }
}
