-- Watch Later gets the house's "guests stay out" read rule (Luke's OK, 2026-12-19: "d13 you heave the permission", to
-- FOR-LUKE D13's plain-English description), in the shape every other table has. 20261217161318_history_import.sql gave
-- watch_later one restrictive rule by that name for reads and writes together ("for all"). It already kept stream-room
-- guests from reading or changing anything here, but Temp/check-guests.cjs counts only a read rule by that name ("for
-- select"). So the one rule becomes two: the read rule every other table has, and a rule of its own name that keeps guests
-- from adding, changing or deleting. No row is touched, and what anyone can see or do is the same before and after.
--
-- Re-runnable: each policy is dropped and recreated by name. The write rule is made first, so on a first run reads and
-- writes each stay under a guest rule at every step.

drop policy if exists "guests write nothing" on public.watch_later;
create policy "guests write nothing" on public.watch_later as restrictive for all to authenticated
  using (not (select public.is_guest())) with check (not (select public.is_guest()));

drop policy if exists "guests stay out" on public.watch_later;
create policy "guests stay out" on public.watch_later as restrictive for select to authenticated using (not (select public.is_guest()));

-- No sibling table needs it: user_visits and user_site_rules already carry the read rule (history_import.sql:85-86, :92-93),
-- and live, no other table outside the 8 room tables lacks it. supabase/schema.sql needs no edit: it doesn't copy these
-- rules (schema.sql:2097-2100).
