# Pending migrations (not deployed)

Files here are finished, tested migrations that must NOT run yet. Nothing in this folder is applied
by the Supabase CLI. To ship one, move it into `supabase/migrations/`, renaming it to a timestamp
after the latest migration there.

## lock_user_details_plan_and_counts.sql (Phase 4, F1 last step)

Makes `subscription_plan`, `subscription_status`, `subscription_source`, `subscription_updated_at`,
`ask_count`, `muhurat_count`, `period_start` and `period_end` in `user_details` writable by the
server only. Any app build from before Phase 2 still writes these columns, so its writes will
fail once this ships (usage counting and the Plus mirror in those builds will error).

Ship it only once the Phase 2 app version is required (force-update or enough adoption).
Tested by `npm run test:db` in `core/` (`db-tests/pendingColumnLock.db.ts`), which applies it on top
of all migrations and removes it again.
