/**
 * Fetches `first_name` / `last_name` / `wat_iam` for the authenticated user
 * from the main club site's `public.profiles` table (same Supabase project,
 * different app - the API has no local profile store; see `auth.ts`).
 *
 * The gateway requires an `apikey` even though RLS is what actually scopes
 * the read (`id = auth.uid() OR is_exec_or_admin(...)`), so we forward the
 * caller's own token alongside the shared publishable key.
 *
 * Results (including "no profile row yet") are cached in-memory per user so
 * this doesn't add a PostgREST round trip to every request. One instance per
 * Fastify process (same scaling caveat as EventHub/EditingPresenceStore).
 */
const TTL_MS = 5 * 60 * 1000;
const NEGATIVE_TTL_MS = 30 * 1000;
const SWEEP_INTERVAL_MS = 60 * 1000;
/** Ids per `id=in.(...)` request; keeps the URL well under gateway limits. */
const BATCH_SIZE = 100;

export interface ProfileFields {
  firstName: string | null;
  lastName: string | null;
  watIam: string | null;
}

const EMPTY_PROFILE: ProfileFields = { firstName: null, lastName: null, watIam: null };

interface ProfileRow {
  id?: string;
  first_name: string | null;
  last_name: string | null;
  wat_iam: string | null;
}

interface Entry {
  value: ProfileFields;
  expiresAt: number;
}

export class ProfileCache {
  private readonly entries = new Map<string, Entry>();
  private readonly sweepTimer: ReturnType<typeof setInterval>;

  constructor(
    private readonly supabaseUrl: string,
    private readonly publishableKey: string,
    private readonly log: { warn: (obj: unknown, msg?: string) => void }
  ) {
    this.sweepTimer = setInterval(() => this.sweep(), SWEEP_INTERVAL_MS);
    this.sweepTimer.unref?.();
  }

  async get(userId: string, token: string): Promise<ProfileFields> {
    const cached = this.entries.get(userId);
    if (cached && cached.expiresAt > Date.now()) return cached.value;

    const value = await this.fetchProfile(userId, token);
    return value;
  }

  /**
   * Profiles for many users in batched PostgREST requests (cache hits skipped).
   * Only admins can read other users' rows (RLS `is_exec_or_admin`), so call
   * this with a staff token. Ids missing from the result are left out of the
   * map and NOT negative-cached: under RLS a missing row may just be hidden
   * from this caller, and caching it would blank that user's own `get()`.
   */
  async getMany(userIds: string[], token: string): Promise<Map<string, ProfileFields>> {
    const result = new Map<string, ProfileFields>();
    const misses: string[] = [];
    const now = Date.now();
    for (const id of new Set(userIds)) {
      const cached = this.entries.get(id);
      if (cached && cached.expiresAt > now) result.set(id, cached.value);
      else misses.push(id);
    }
    if (misses.length === 0) return result;

    if (!this.isConfigured()) return result;

    const chunks: string[][] = [];
    for (let i = 0; i < misses.length; i += BATCH_SIZE) {
      chunks.push(misses.slice(i, i + BATCH_SIZE));
    }
    await Promise.all(chunks.map((ids) => this.fetchBatch(ids, token, result)));
    return result;
  }

  private async fetchBatch(
    ids: string[],
    token: string,
    into: Map<string, ProfileFields>
  ): Promise<void> {
    try {
      const res = await fetch(
        this.profilesUrl("id,first_name,last_name,wat_iam", `in.(${ids.join(",")})`),
        {
          headers: this.headers(token),
        }
      );
      if (!res.ok) {
        this.log.warn(
          { status: res.status, count: ids.length },
          "profileCache: batch profiles fetch failed"
        );
        return;
      }
      const rows = (await res.json()) as ProfileRow[];
      const expiresAt = Date.now() + TTL_MS;
      for (const row of rows) {
        if (!row.id) continue;
        const value = ProfileCache.rowToFields(row);
        this.entries.set(row.id, { value, expiresAt });
        into.set(row.id, value);
      }
    } catch (err) {
      this.log.warn(
        { err: (err as Error).message, count: ids.length },
        "profileCache: batch profiles fetch threw"
      );
    }
  }

  private isConfigured(): boolean {
    if (this.supabaseUrl && this.publishableKey) return true;
    this.log.warn(
      "profileCache: SUPABASE_URL/SUPABASE_PUBLISHABLE_KEY not configured, returning empty profile"
    );
    return false;
  }

  private profilesUrl(select: string, idFilter: string): URL {
    const url = new URL("/rest/v1/profiles", this.supabaseUrl);
    url.searchParams.set("select", select);
    url.searchParams.set("id", idFilter);
    return url;
  }

  private headers(token: string): Record<string, string> {
    return { apikey: this.publishableKey, Authorization: `Bearer ${token}` };
  }

  private static rowToFields(row: ProfileRow): ProfileFields {
    return { firstName: row.first_name, lastName: row.last_name, watIam: row.wat_iam };
  }

  private async fetchProfile(userId: string, token: string): Promise<ProfileFields> {
    if (!this.isConfigured()) return EMPTY_PROFILE;

    try {
      const res = await fetch(
        this.profilesUrl("first_name,last_name,wat_iam", `eq.${userId}`),
        {
          headers: { ...this.headers(token), Accept: "application/vnd.pgrst.object+json" },
        }
      );

      // 406 = PGRST116 (no row matched .single()); a real "no profile yet".
      if (res.status === 406) {
        this.entries.set(userId, { value: EMPTY_PROFILE, expiresAt: Date.now() + TTL_MS });
        return EMPTY_PROFILE;
      }

      if (!res.ok) {
        this.log.warn(
          { status: res.status, userId },
          "profileCache: profiles fetch failed, returning empty profile"
        );
        this.entries.set(userId, {
          value: EMPTY_PROFILE,
          expiresAt: Date.now() + NEGATIVE_TTL_MS,
        });
        return EMPTY_PROFILE;
      }

      const row = (await res.json()) as ProfileRow;
      const value = ProfileCache.rowToFields(row);
      this.entries.set(userId, { value, expiresAt: Date.now() + TTL_MS });
      return value;
    } catch (err) {
      this.log.warn(
        { err: (err as Error).message, userId },
        "profileCache: profiles fetch threw, returning empty profile"
      );
      this.entries.set(userId, {
        value: EMPTY_PROFILE,
        expiresAt: Date.now() + NEGATIVE_TTL_MS,
      });
      return EMPTY_PROFILE;
    }
  }

  private sweep() {
    const now = Date.now();
    for (const [userId, entry] of this.entries) {
      if (entry.expiresAt <= now) this.entries.delete(userId);
    }
  }

  dispose() {
    clearInterval(this.sweepTimer);
  }
}
