-- Asked after supabase/pending/room_link_for_guests.sql has run. Everybody is made up; person 1 and 2 each have a room, 11 to 16 are guests.
select t.ok('nobody signed in is still nobody', t.link(0, t.secret(1)), 'refused 42501');
select t.ok('a guest gives a name', t.ask(11, '/rpc/guest_set_name', $q$select public.guest_set_name('Moth')$q$), 'named');
select t.ok('before the link, the guest sees no private room', t.ask(11, '/watch_rooms', 'select count(*)::text from public.watch_rooms', 'GET'), '0');
select t.ok('the guest opens the link', t.link(11, t.secret(1)), t.id(101)::text);
select t.ok('and again', t.link(11, t.secret(1)), t.id(101)::text);
select t.ok('the guest is in the room under their name', t.ask(1, '/watch_members', format('select label from public.watch_members where room_id = %L and user_id = %L', t.id(101), t.id(11)), 'GET'), 'Moth [GUEST]');
select t.ok('the guest reads what is said there', t.ask(11, '/watch_messages', $q$select string_agg(body, ',') from public.watch_messages$q$, 'GET'), 'HELLO IN ONE');
select t.ok('the guest says something there', t.ask(11, '/watch_messages', format($q$insert into public.watch_messages (room_id, author_id, author_label, body) values (%L, %L, 'x', 'HI') returning body$q$, t.id(101), t.id(11))), 'HI');
select t.ok('an account comes in as before', t.link(4, t.secret(1)), t.id(101)::text);

-- That one room and nothing else.
select t.ok('the guest sees that one room', t.ask(11, '/watch_rooms', $q$select string_agg(id::text, ',') from public.watch_rooms$q$, 'GET'), t.id(101)::text);
select t.ok('not who is in the other', t.ask(11, '/watch_members', format($q$select count(*)::text from public.watch_members where room_id = %L$q$, t.id(102)), 'GET'), '0');
select t.ok('and cannot speak in it', t.ask(11, '/watch_messages', format($q$insert into public.watch_messages (room_id, author_id, author_label, body) values (%L, %L, 'x', 'HI') returning body$q$, t.id(102), t.id(11))), 'refused 42501');
select t.ok('nor walk in by its address', t.ask(11, '/rpc/watch_join', format('select public.watch_join(%L)', t.id(102))), 'refused');
select t.ok('its door says it is no room', t.ask(11, '/rpc/watch_room_door', format('select found::text from public.watch_room_door(%L)', t.id(102))), 'false');
select t.ok('the list of private rooms names none', t.ask(11, '/rpc/watch_private_rooms', $q$select coalesce(string_agg(r::text, ','), 'none') from public.watch_private_rooms() r where r::text ~ '[0-9a-f]{8}-'$q$), 'none');
select t.ok('the guest reads no secret', t.ask(11, '/watch_rooms', 'select count(*)::text from public.watch_room_links', 'GET'), 'refused 42501');
select t.ok('nor does an account', t.ask(3, '/watch_room_links', 'select count(*)::text from public.watch_room_links', 'GET'), 'refused 42501');
select t.ok('nor ask for one', t.ask(11, '/rpc/watch_own_link', 'select public.watch_own_link(false)'), 'refused 42501');
select t.ok('no row the guest can read holds it', t.ask(11, '/watch_rooms', format($q$select ((select count(*) from public.watch_rooms r where r::text like '%%' || %L || '%%') + (select count(*) from public.watch_members m where m::text like '%%' || %L || '%%'))::text$q$, t.secret(1), t.secret(1)), 'GET'), '0');
select t.ok('the rest of the site stays shut to a guest', t.ask(11, '/profiles', 'select count(*)::text from public.profiles', 'GET'), 'refused 42501');
select t.ok('the count of tries too', t.ask(3, '/watch_link_tries', 'select count(*)::text from public.watch_link_tries', 'GET'), 'refused 42501');

-- A wrong link, and guessing.
select t.ok('a wrong link', t.link(12, repeat('f', 64)), null);
select t.ok('half of a right one', t.link(12, left(t.secret(1), 32)), null);
select t.ok('no link', t.link(12, null), null);
select t.ok('after two wrong ones the right one still opens', t.link(12, t.secret(1)), t.id(101)::text);
select t.ok('ten guesses', (select count(t.link(13, md5(n::text) || md5(n::text)))::text from generate_series(1, 10) n), '0');
select t.ok('then even the right one is shut', t.link(13, t.secret(1)), null);
select t.ok('for that one person only', t.link(14, t.secret(2)), t.id(102)::text);
update public.watch_link_tries set locked_until = now() - interval '1 second' where user_id = t.id(13);
select t.ok('ten minutes on, one more wrong one', t.link(13, repeat('a', 64)), null);
select t.ok('does not shut it again at once', t.link(13, t.secret(1)), t.id(101)::text);
select t.ok('ten guesses by an account', (select count(t.link(5, md5(n::text) || md5(n::text)))::text from generate_series(1, 10) n), '0');
select t.ok('shut for it too', t.link(5, t.secret(1)), null);

-- The host puts somebody out, and a new link shuts the old one.
select t.ok('a guest cannot put somebody out', t.ask(12, '/rpc/watch_remove_member', format('select public.watch_remove_member(%L, %L)::text', t.id(101), t.id(11))), 'refused 42501');
select t.ok('the host puts the guest out', t.ask(1, '/rpc/watch_remove_member', format('select public.watch_remove_member(%L, %L)::text', t.id(101), t.id(11))), '');
select t.ok('the link does not let them back', t.link(11, t.secret(1)), null);
select t.ok('they read nothing there now', t.ask(11, '/watch_messages', 'select count(*)::text from public.watch_messages', 'GET'), '0');
update public.profiles set banned_at = now() where id = t.id(15);
select t.ok('a banned guest', t.link(15, t.secret(1)), null);
insert into public.blocks (blocker, blocked) values (t.id(1), t.id(6));
select t.ok('somebody the host has blocked', t.link(6, t.secret(1)), null);
select t.ok('the host makes a new link', (t.ask(1, '/rpc/watch_own_link', 'select public.watch_own_link(true)') <> t.secret(1))::text, 'true');
select t.ok('the old one is ended', t.link(16, t.secret(1)), null);
