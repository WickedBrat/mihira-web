// In-memory stand-in for the parts of SupabaseClient the server uses (tables user_queries,
// usage_counters, subscription_records, revenuecat_events, user_muhurat_results, and the consume_usage / release_usage /
// apply_subscription_event functions). For route tests; the real SQL is tested by `npm run test:db`.

type Row = Record<string, unknown>;

export interface FakeSupabaseOptions {
  /** Delay every call by this many ms (to simulate a slow database). */
  delayMs?: number;
  /** Make every call fail with this error. */
  failWith?: { message: string };
  /** Existing Supabase users (for apply_subscription_event). */
  users?: string[];
}

export function createFakeSupabase(options: FakeSupabaseOptions = {}) {
  const tables: Record<string, Row[]> = {
    user_queries: [],
    usage_counters: [],
    subscription_records: [],
    revenuecat_events: [],
    user_muhurat_results: [],
  };
  const users = new Set(options.users ?? []);

  const settle = <T>(value: T): Promise<T> =>
    new Promise((resolve) => setTimeout(() => resolve(value), options.delayMs ?? 0));
  const result = (data: unknown) => settle(options.failWith ? { data: null, error: options.failWith } : { data, error: null });

  function from(table: string) {
    const rows = tables[table];
    if (!rows) throw new Error(`fake supabase: unknown table ${table}`);
    const key = table === 'revenuecat_events' ? 'id' : 'user_id';
    return {
      select() {
        return {
          eq(column: string, value: unknown) {
            const matching = () => rows.filter((r) => r[column] === value);
            return {
              maybeSingle: () => result(matching()[0] ?? null),
              order(orderColumn: string, opts: { ascending?: boolean } = {}) {
                const sorted = () =>
                  [...matching()].sort((a, b) => {
                    const cmp = String(a[orderColumn]).localeCompare(String(b[orderColumn]));
                    return opts.ascending === false ? -cmp : cmp;
                  });
                return { limit: (n: number) => result(sorted().slice(0, n)) };
              },
            };
          },
        };
      },
      insert(row: Row) {
        if (!options.failWith) rows.push({ created_at: new Date().toISOString(), ...row });
        return result(null);
      },
      upsert(row: Row, opts: { ignoreDuplicates?: boolean } = {}) {
        if (!options.failWith) {
          const index = rows.findIndex((r) => r[key] === row[key]);
          if (index === -1) rows.push(row);
          else if (!opts.ignoreDuplicates) rows[index] = { ...rows[index], ...row };
        }
        return result(null);
      },
    };
  }

  function rpc(fn: string, args: Row) {
    if (options.failWith) return result(null);
    const now = args.p_now ? new Date(args.p_now as string) : new Date();
    const counters = tables.usage_counters;

    if (fn === 'consume_usage') {
      let row = counters.find((r) => r.user_id === args.p_user_id);
      if (!row) {
        row = { user_id: args.p_user_id, period_start: now.toISOString(), ask_count: 0, muhurat_count: 0 };
        counters.push(row);
      }
      const start = new Date(row.period_start as string);
      if (now.getTime() >= start.getTime() + 30 * 86400000) {
        Object.assign(row, { period_start: now.toISOString(), ask_count: 0, muhurat_count: 0 });
      }
      const column = `${args.p_feature}_count`;
      const used = row[column] as number;
      const periodEnd = new Date(new Date(row.period_start as string).getTime() + 30 * 86400000).toISOString();
      if (used >= (args.p_limit as number)) {
        return result([{ allowed: false, used, period_start: row.period_start, period_end: periodEnd }]);
      }
      row[column] = used + 1;
      return result([{ allowed: true, used: used + 1, period_start: row.period_start, period_end: periodEnd }]);
    }

    if (fn === 'release_usage') {
      const row = counters.find((r) => r.user_id === args.p_user_id);
      const column = `${args.p_feature}_count`;
      if (row) row[column] = Math.max((row[column] as number) - 1, 0);
      return result(null);
    }

    if (fn === 'apply_subscription_event') {
      if (!users.has(args.p_user_id as string)) return result('unknown_user');
      const records = tables.subscription_records;
      const existing = records.find((r) => r.user_id === args.p_user_id);
      const ts = args.p_event_timestamp_ms as number;
      if (existing && existing.last_event_timestamp_ms != null && (existing.last_event_timestamp_ms as number) >= ts) {
        return result('stale');
      }
      const next = {
        user_id: args.p_user_id,
        is_plus: args.p_is_plus,
        expires_at: args.p_expires_at,
        source: 'webhook',
        last_event_timestamp_ms: ts,
      };
      if (existing) Object.assign(existing, next);
      else records.push(next);
      return result('applied');
    }

    throw new Error(`fake supabase: unknown rpc ${fn}`);
  }

  return { client: { from, rpc } as never, tables, users };
}
