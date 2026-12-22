/**
 * A live line let go and asked for again in the same breath comes back (2026-12-19). Six of the site's lines have a fixed name,
 * and an effect that runs again lets its line go and asks for the same name at once. It was feared that Supabase then hands back
 * the line still leaving, which never joins again and says nothing. The installed library does not: `removeChannel` takes the
 * line off the client's list before it returns (a channel that is leaving cannot push, so its leave counts as done at once), and
 * the same name makes a new one. This holds that, through a library update too.
 *
 * What would throw is a second line of the same name while the first is still open; nothing opens one of these twice at once (the
 * bell, the profiles, who is about and the messages each share one line a page, the catalogue's is opened once a page, and the
 * arcade is either the desktop's window or the phone's page).
 *
 * The site's repositories and Supabase's library are the real ones. The far end is pretended, as slow to answer as the real one:
 * a join and a leave are answered later, and a name joined twice closes the first. Run: node Temp/check-live-lines.cjs [--plants]
 */
const assert = require('node:assert/strict');
const { createClient } = require('@supabase/supabase-js');
const { siteCode, plantAsked, everyPlant } = require('./site-code.cjs');

const BELL = 'lib/notifications/supabase-notifications-repository';
const PLANTS = {
  'the library hands back a line that is still leaving': { late: true },
  'the site keeps the line it let go': { file: BELL, from: '  void client.removeChannel(channel);\n  channel = null;\n  channelUserId = null;', to: '  void client.removeChannel(channel);' },
};
everyPlant(__filename, PLANTS);
const plant = plantAsked(PLANTS);

const LAG = 15;
const later = globalThis.setTimeout;
// Who is about gathers its changes for three seconds before it reads, and the messages wait GROUPS_PROBE_AFTER_MS for a read
// of the conversations before they open their line (nothing reads any here): cut short, so nothing is waited for.
const cutShort = new Set([3000]);
globalThis.setTimeout = (run, ms, ...more) => later(run, cutShort.has(ms) ? LAG : ms, ...more);
// Real seconds, not naps counted: a nap of 5 ms takes 5 on Linux and up to 16 on Windows, so 600 of them outlasted the
// messages' four seconds on SERVER and not on GitHub's computers (2026-12-22).
const until = async (right, what) => {
  for (const end = Date.now() + 5000; Date.now() < end; ) {
    if (right()) return;
    await new Promise((done) => later(done, 5));
  }
  assert.fail(what);
};

/** Supabase's server, as far as a line is concerned. */
const server = { asked: [], lines: new Map(), say: null };
class Socket {
  readyState = 0;
  bufferedAmount = 0;
  constructor() {
    server.say = (parts) => this.readyState === 1 && this.onmessage?.({ data: JSON.stringify(parts) });
    later(() => {
      this.readyState = 1;
      this.onopen?.({});
    }, LAG);
  }
  send(raw) {
    const [joined, ref, topic, event, payload] = JSON.parse(raw);
    if (event === 'phx_join') server.asked.push(topic);
    later(() => {
      if (event === 'phx_join') {
        const was = server.lines.get(topic);
        if (was) server.say([was.joined, was.joined, topic, 'phx_close', {}]);
        const changes = (payload.config?.postgres_changes ?? []).map((each, at) => ({ ...each, id: Number(ref) * 100 + at }));
        server.lines.set(topic, { joined, changes });
        server.say([joined, ref, topic, 'phx_reply', { status: 'ok', response: { postgres_changes: changes } }]);
        return;
      }
      if (event === 'phx_leave' && server.lines.get(topic)?.joined === joined) server.lines.delete(topic);
      server.say([joined, ref, topic, 'phx_reply', { status: 'ok', response: {} }]);
      if (event === 'phx_leave') server.say([joined, joined, topic, 'phx_close', {}]);
    }, LAG);
  }
  close() {
    this.readyState = 3;
    later(() => this.onclose?.({ code: 1000 }), LAG);
  }
}
const linesOn = (table) => [...server.lines.entries()].filter(([, line]) => line.changes.some((each) => each.table === table));
/** Somebody writes a row. */
function write(table) {
  for (const [topic, line] of linesOn(table)) {
    const ids = line.changes.filter((each) => each.table === table).map((each) => each.id);
    server.say([null, null, topic, 'postgres_changes', { ids, data: { schema: 'public', table, type: 'INSERT', commit_timestamp: '', columns: [{ name: 'id', type: 'text' }], record: { id: 'me' }, errors: null } }]);
  }
}

const PROFILE = { id: 'me', display_name: 'ME', name_colour: null, bio: '', show_tags: true, show_profile_comments: true, show_avatar_comments: true, show_song_comments: true, current_version_id: null, current_song_version_id: null };
const db = createClient('http://stand-in.test', 'stand-in-key', {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  realtime: { transport: Socket },
  global: { fetch: async (url) => new Response(JSON.stringify(String(url).includes('/profiles') ? [PROFILE] : []), { status: 200, headers: { 'content-type': 'application/json' } }) },
});
db.auth.getSession = async () => ({ data: { session: { user: { id: 'me' }, access_token: 'x' } }, error: null });
if (plant?.late) {
  const letGo = db.removeChannel.bind(db);
  db.removeChannel = (line) => new Promise((done) => later(() => done(letGo(line)), LAG));
}

const load = siteCode({ plant: plant?.file ? plant : null, standIns: { 'lib/supabase/client': { getSupabaseBrowserClient: () => db } } });
const { GROUPS_PROBE_AFTER_MS } = load('lib/comms/supabase-comms-repository');
assert.ok(GROUPS_PROBE_AFTER_MS > 0, 'the messages say how long they wait before they open their line');
cutShort.add(GROUPS_PROBE_AFTER_MS);
const profiles = () => load('lib/profile/supabase-profile-repository').getSupabaseProfileRepository();
const LINES = {
  'game invitations': { table: 'game_invites', open: (heard) => load('lib/games/supabase-games-repository').getSupabaseGamesRepository().subscribe('me', heard) },
  'the bell': { table: 'forum_notifications', open: (heard) => load(BELL).getSupabaseNotificationsRepository().subscribe('me', heard) },
  profiles: { table: 'profiles', open: (heard) => profiles().subscribe(heard) },
  'who is about': { table: 'profile_presence', open: (heard) => profiles().subscribePresence(heard) },
  messages: { table: 'comms_messages', open: (heard) => load('lib/comms/supabase-comms-repository').getSupabaseCommsRepository().subscribe(heard) },
  'the media catalogue': { table: 'media_items', open: (heard) => load('lib/media/supabase-media-repository').getSupabaseMediaRepository().subscribe(heard) },
};

(async () => {
  for (const [name, { table, open }] of Object.entries(LINES)) {
    for (const moment of ['joined', 'still joining']) {
      const first = [];
      const second = [];
      const askedBefore = server.asked.length;
      const stop = open((heard) => first.push(heard));
      if (moment === 'joined') await until(() => linesOn(table).length === 1, `${name}: the line joins`);
      else await until(() => db.getChannels().length === 1, `${name}: the line is asked for`);

      // An effect run again: the line let go, and the same one asked for in the same breath.
      stop();
      const stopAgain = open((heard) => second.push(heard));
      await until(() => server.asked.length >= askedBefore + 2 && linesOn(table).length === 1 && db.getChannels().some((line) => line.state === 'joined'), `${name}, let go while ${moment}: it joins again`);
      write(table);
      await until(() => second.length > 0, `${name}, let go while ${moment}: a change is heard on the line asked for again`);
      assert.equal(first.length, 0, `${name}: and no longer by the one let go`);
      stopAgain();
      await until(() => linesOn(table).length === 0 && db.getChannels().length === 0, `${name}: let go for good, it is gone`);
    }
    console.log(`  ok    ${name}`);
  }
  console.log(`ok - ${Object.keys(LINES).length} live lines come back when they are let go and asked for again at once`);
  process.exit(0);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
