-- How it is today: the cause. (room-link.sh)
select t.ok('today: the secret is made and long', (char_length(t.secret(1)) = 64)::text, 'true');
select t.ok('today: nobody signed in', t.link(0, t.secret(1)), 'refused 42501');
select t.ok('today: a guest is stopped at the gate', t.link(11, t.secret(1)), 'refused 42501');
select t.ok('today: an account comes in', t.link(3, t.secret(1)), t.id(101)::text);
