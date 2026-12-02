/**
 * An open room recovers by itself after the database has been away (R1201-29; Luke, 2026-12-01: "autoplay has not appeared after a
 * youtube video finished and on the pc im getting a "the stream could not be updated error"", then "Works now" only after a reload).
 *
 * Steps (above the fold, because `run-checks.cjs` only reads the first 20 lines for these):
 *   npx tsc app/lib/watch/rejoin.ts app/lib/watch/write-again.ts app/lib/watch/supabase-watch-repository.ts --rootDir app --outDir Temp/watch-rejoin-out --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop
 *
 * What it holds, against the compiled modules and a pretend Supabase client (nothing reaches a database):
 *   1. keepJoined: a line the database drops (CHANNEL_ERROR) is joined again after 2 s, a fresh sign-in first; then 4 s; SUBSCRIBED
 *      resets the waits; once let go, nothing more.
 *   2. The room's line (subscribeRoom): dropped (TIMED_OUT), it is joined again and the rejoin reads the room again (`refresh`).
 *   3. The WATCHING line: dropped, it is joined again, while signed in; signed out, a pending wait joins nothing.
 *   4. writeAgain: a write that fails twice lands on the third try (2 s, 4 s, 8 s apart); it stops when no longer wanted, and on NOT ALLOWED.
 *
 *   node Temp/check-watch-rejoin.cjs [--mutant norejoin|nowatching|onceonly]     (each mutant must fail)
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const MUTANTS = {
  // The room's line is never joined again (as before R1201-29).
  norejoin: ['lib/watch/rejoin.js', 'if (!isDropped(status) || retry !== null)', 'if (true)'],
  // The WATCHING line is never joined again.
  nowatching: ['lib/watch/supabase-watch-repository.js', 'if (!(0, rejoin_1.isDropped)(status) || watchingRetryFor === channel)', 'if (true)'],
  // A lost write is tried only once.
  onceonly: ['lib/watch/write-again.js', 'setTimeout(attempt, wait);', 'done(false);'],
};
const mutant = process.argv.includes('--mutant') ? process.argv[process.argv.indexOf('--mutant') + 1] : null;
assert.ok(mutant === null || mutant in MUTANTS, `no mutant ${mutant}`);

// The mutant's copy stays under Temp/, so the compiled modules still find the site's node_modules.
let OUT = path.join(__dirname, 'watch-rejoin-out');
if (mutant !== null) {
  const copy = path.join(__dirname, `watch-rejoin-mutant-${mutant}`);
  fs.rmSync(copy, { recursive: true, force: true });
  fs.cpSync(OUT, copy, { recursive: true });
  const [file, from, to] = MUTANTS[mutant];
  const text = fs.readFileSync(path.join(copy, file), 'utf8');
  assert.ok(text.includes(from), `mutant ${mutant}: ${from} not found in ${file}`);
  fs.writeFileSync(path.join(copy, file), text.replace(from, to));
  OUT = copy;
  process.on('exit', () => fs.rmSync(copy, { recursive: true, force: true }));
}

// A quick clock: every wait runs at once-ish, and what was asked for is written down.
const realTimeout = setTimeout;
let asked = [];
global.setTimeout = (fn, ms = 0, ...rest) => {
  asked.push(ms);
  return realTimeout(fn, Math.min(ms, 5), ...rest);
};
const settle = () => new Promise((done) => realTimeout(done, 120));

/** A pretend Supabase client: its lines say what the test tells them to. */
function pretendClient() {
  const made = [];
  const calls = [];
  let authListener = null;
  const client = {
    made,
    calls,
    channel(topic) {
      const line = {
        topic: `realtime:${topic}`,
        heard: null,
        removed: false,
        on() {
          return line;
        },
        subscribe(callback) {
          line.heard = callback;
          return line;
        },
        presenceState: () => ({}),
        track: async () => 'ok',
        untrack: async () => 'ok',
        say(status) {
          line.heard?.(status);
        },
      };
      made.push(line);
      return line;
    },
    removeChannel(line) {
      line.removed = true;
      calls.push('remove');
      // A line let go says CLOSED, as the real client's does.
      realTimeout(() => line.heard?.('CLOSED'), 1);
      return Promise.resolve('ok');
    },
    getChannels: () => [],
    auth: {
      getSession: async () => {
        calls.push('getSession');
        return { data: { session: {} } };
      },
      onAuthStateChange(listener) {
        authListener = listener;
        return { data: { subscription: { unsubscribe() {} } } };
      },
      signIn: (session) => authListener?.('SIGNED_IN', session),
    },
    realtime: {
      setAuth: async () => {
        calls.push('setAuth');
      },
    },
  };
  return client;
}

let passed = 0;
const ok = (value, what) => {
  assert.ok(value, what);
  passed += 1;
  console.log(`  ok  ${what}`);
};

(async () => {
  const rejoin = require(path.join(OUT, 'lib/watch/rejoin.js'));
  const { writeAgain } = require(path.join(OUT, 'lib/watch/write-again.js'));
  const { NOT_ALLOWED } = require(path.join(OUT, 'lib/watch/rules.js'));

  console.log('1. keepJoined');
  {
    const client = pretendClient();
    const statuses = [];
    asked = [];
    const stop = rejoin.keepJoined(client, () => client.channel('one'), (status) => statuses.push(status));
    ok(client.made.length === 1, 'one line joined');
    client.made[0].say('CHANNEL_ERROR');
    await settle();
    ok(client.made.length === 2, `dropped, a new line is joined (${client.made.length} lines)`);
    ok(asked.includes(2000), `after 2 s (${asked.join(', ')})`);
    ok(client.calls.indexOf('getSession') < client.calls.indexOf('setAuth') && client.calls.indexOf('setAuth') < client.calls.indexOf('remove'), `a fresh sign-in first, then the old line let go (${client.calls.join(', ')})`);
    asked = [];
    client.made[1].say('TIMED_OUT');
    await settle();
    ok(client.made.length === 3 && asked.includes(4000), `dropped again: joined again after 4 s (${asked.join(', ')})`);
    client.made[2].say('SUBSCRIBED');
    asked = [];
    client.made[2].say('CLOSED');
    await settle();
    ok(client.made.length === 4 && asked.includes(2000), `SUBSCRIBED puts the wait back to 2 s (${asked.join(', ')})`);
    ok(statuses.join(', ') === 'CHANNEL_ERROR, TIMED_OUT, SUBSCRIBED, CLOSED', `each current line's statuses are heard, and no let-go line's CLOSED (${statuses.join(', ')})`);
    stop();
    await settle();
    client.made[3].say('CHANNEL_ERROR');
    await settle();
    ok(client.made.length === 4 && client.made[3].removed, 'let go: the line is removed, and its drop joins nothing');
  }

  // The repository reads its client from the site's modules: those answer the pretend one.
  const client = pretendClient();
  const clientModule = path.join(OUT, 'lib/supabase/client.js');
  require.cache[require.resolve(clientModule)] = { id: clientModule, filename: clientModule, loaded: true, exports: { getSupabaseBrowserClient: () => client, supabaseAuthStorageKey: () => 'pretend-auth' } };
  const repository = require(path.join(OUT, 'lib/watch/supabase-watch-repository.js')).getSupabaseWatchRepository();

  console.log('2. the room\'s line');
  {
    const changes = [];
    const before = client.made.length;
    const stop = repository.subscribeRoom('room-1', (change) => changes.push(change.kind));
    const first = client.made[before];
    ok(first !== undefined && /watch-db:room-1/.test(first.topic), `the room's line is joined (${first?.topic})`);
    first.say('SUBSCRIBED');
    ok(changes.filter((kind) => kind === 'refresh').length === 1, 'joined: the room is read');
    first.say('TIMED_OUT');
    await settle();
    const second = client.made[before + 1];
    ok(second !== undefined && /watch-db:room-1/.test(second.topic) && first.removed, 'dropped: a new line for the room is joined, the old one let go');
    second.say('SUBSCRIBED');
    ok(changes.filter((kind) => kind === 'refresh').length === 2, 'the rejoin reads the room again (what was missed while away)');
    stop();
    await settle();
    ok(second.removed, 'closed: the line is let go');
  }

  console.log('3. the WATCHING line');
  {
    const before = client.made.length;
    const stop = repository.subscribeWatching(() => undefined);
    client.auth.signIn({ user: { id: 'u' } });
    await settle();
    const first = client.made.slice(before).find((line) => line.topic === 'realtime:site-watching');
    ok(first !== undefined, 'signed in: the WATCHING line is joined');
    first.say('SUBSCRIBED');
    first.say('CHANNEL_ERROR');
    await settle();
    const lines = client.made.slice(before).filter((line) => line.topic === 'realtime:site-watching');
    ok(lines.length === 2 && first.removed, `dropped: joined again (${lines.length} lines)`);
    lines[1].say('CHANNEL_ERROR');
    client.auth.signIn(null);
    await settle();
    ok(client.made.slice(before).filter((line) => line.topic === 'realtime:site-watching').length === 2, 'signed out while waiting: nothing is joined');
    stop();
  }

  console.log('4. writeAgain');
  {
    let tries = 0;
    asked = [];
    const landed = await writeAgain(async () => {
      tries += 1;
      if (tries < 3) throw new Error('THE STREAM COULD NOT BE UPDATED.');
    }, () => true);
    ok(landed === true && tries === 3, `failed twice, landed on the third try (${tries} tries)`);
    ok([2000, 4000, 8000].every((ms) => asked.includes(ms)), `2 s, 4 s and 8 s apart (${asked.join(', ')})`);
    let wanted = true;
    tries = 0;
    const stopped = await writeAgain(async () => {
      tries += 1;
      wanted = false;
      throw new Error('THE STREAM COULD NOT BE UPDATED.');
    }, () => wanted);
    ok(stopped === false && tries === 1, 'no longer wanted (the room moved on): it stops');
    tries = 0;
    const refused = await writeAgain(async () => {
      tries += 1;
      throw new Error(NOT_ALLOWED);
    }, () => true);
    ok(refused === false && tries === 1, 'NOT ALLOWED (the room ended, or its host changed): not tried again');
  }

  console.log(`\n${passed} passed`);
  process.exit(0);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
