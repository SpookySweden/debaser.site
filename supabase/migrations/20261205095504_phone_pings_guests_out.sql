-- PING THIS PHONE (R1130-71): push_subscriptions gets the "guests stay out" read rule every other table has
-- (20261106194444_guests_in_streams.sql). A guest could never read a row anyway (push_subscribe refuses guests and a member
-- reads only their own phones); this says so the way the rest of the site does, and Temp/check-guests.cjs asks for it.
-- Re-runnable: dropped and made again by name. Nothing else changes.
drop policy if exists "guests stay out" on public.push_subscriptions;
create policy "guests stay out" on public.push_subscriptions as restrictive for select to authenticated using (not (select public.is_guest()));
