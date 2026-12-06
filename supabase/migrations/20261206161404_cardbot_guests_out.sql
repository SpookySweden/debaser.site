-- CARDBOT (card R1206-03): card_decks and card_matches get the "guests stay out" read rule every other table has
-- (20261106194444_guests_in_streams.sql; the same gap push_subscriptions had, 20261205095504_phone_pings_guests_out.sql).
-- 20261206113618_cardbot.sql left it out, and Temp/check-guests.cjs asks for it. A guest (a visitor let into a room without
-- an account) now cannot read anyone's saved decks or finished matches, their own included; members read only their own,
-- as before. Nothing else changes: no table, row, column or other rule is touched.
-- Re-runnable: dropped and made again by name.
drop policy if exists "guests stay out" on public.card_decks;
create policy "guests stay out" on public.card_decks as restrictive for select to authenticated using (not (select public.is_guest()));

drop policy if exists "guests stay out" on public.card_matches;
create policy "guests stay out" on public.card_matches as restrictive for select to authenticated using (not (select public.is_guest()));
