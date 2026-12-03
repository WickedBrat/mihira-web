-- Public read access to the two content tables the app reads directly with the publishable key:
--   spiritual_quotes  Daily Arth quote (mobile/features/daily/useDailyArth.ts)
--   aksha_calendar    Daily calendar and sacred-day reminders (useCalendarEvents.ts, sacredDayReminders.ts)
--
-- Both tables were made by hand in the old project (aksha) together with these policies, which no
-- migration recorded. In the mihira project they have row-level security on and no policy, so the app
-- reads zero rows. Read-only; nothing here grants writes. Guarded so it applies where a table is missing
-- (the test stand-in has no aksha_calendar).

do $public_read$
begin
  if to_regclass('public.spiritual_quotes') is not null then
    alter table public.spiritual_quotes enable row level security;
    drop policy if exists "Enable read access for all users" on public.spiritual_quotes;
    create policy "Enable read access for all users" on public.spiritual_quotes for select using (true);
    grant select on public.spiritual_quotes to anon, authenticated;
  end if;

  if to_regclass('public.aksha_calendar') is not null then
    alter table public.aksha_calendar enable row level security;
    drop policy if exists "allow_public_read" on public.aksha_calendar;
    create policy "allow_public_read" on public.aksha_calendar for select using (true);
    grant select on public.aksha_calendar to anon, authenticated;
  end if;
end
$public_read$;
