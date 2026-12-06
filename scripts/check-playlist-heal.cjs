/*
 * HEAL A PLAYLIST (card R1205-22; Luke, 2026-12-05, to "a GONE mark and a FIND ANOTHER key that reruns the import's
 * best-3 match. Build it?": "Build it (Recommended)"). Offline: YouTube's oEmbed is a fake here.
 *   npx tsc app/lib/playlists/alive.ts app/lib/playlists/match-route.ts app/lib/playlists/import-draft.ts --outDir Temp/out-playlist-heal --rootDir app --module commonjs --target es2022 --lib es2022,dom --skipLibCheck --esModuleInterop --moduleResolution node --resolveJsonModule
 *
 * - one video asked: 200 HERE; 404 and 401 GONE; a 429, a 5xx, a timeout or a thrown fetch UNKNOWN (never gone); a
 *   malformed id asks nothing
 * - the ask: YouTube's oEmbed host only, the watch address of the id and nothing else; no cookie, no authorization, no
 *   credentials; a redirect off the host is never followed (UNKNOWN), one on it is
 * - the route ({ alive: [...] }): signed out refused; at most 50 ids; a malformed id refused; answers in order; the
 *   member's sign-in and anything else in the ask never reach YouTube; the rate limit holds
 * - the draft: FIND ANOTHER marks only the sections that offered a gone video, drops it, looks for them again (waiting),
 *   keeps the list's order and the other sections as they were, says how many in its note; a gone video is never
 *   offered again when the matches come; the mark survives the browser keeping the draft; a playlist's video ids
 * - CHECK SONGS runs only on the press (no effect asks), and the window hands FIND ANOTHER's gone list to the draft
 */
const { readFileSync } = require('node:fs');
const { join } = require('node:path');

const ROOT = join(__dirname, '..');
const OUT = join(ROOT, 'Temp', 'out-playlist-heal', 'lib', 'playlists');
const alive = require(join(OUT, 'alive.js'));
const routeLib = require(join(OUT, 'match-route.js'));
const draftLib = require(join(OUT, 'import-draft.js'));

let passed = 0;
const fail = (message) => {
  console.log(`FAIL ${message}`);
  process.exit(1);
};
const ok = (condition, message) => {
  if (!condition) fail(message);
  passed += 1;
};
const same = (actual, expected, message) => ok(JSON.stringify(actual) === JSON.stringify(expected), `${message}: got ${JSON.stringify(actual)}, wanted ${JSON.stringify(expected)}`);

const HERE = 'aaaaaaaaaaa';
const GONE = 'bbbbbbbbbbb';
const PRIVATE = 'ccccccccccc';
const BUSY = 'ddddddddddd';
const BROKEN = 'eeeeeeeeeee';
const THROWS = 'fffffffffff';
const AWAY = 'ggggggggggg';
const HOP = 'hhhhhhhhhhh';

/** A fake YouTube oEmbed that writes down every request. */
function fakeYouTube() {
  const asked = [];
  const json = (body, status = 200, headers = {}) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...headers } });
  const fetchImpl = async (url, init = {}) => {
    asked.push({ url, init });
    const u = new URL(url);
    if (u.hostname !== 'www.youtube.com') return json({ title: 'NOT YOUTUBE' });
    const watch = new URL(u.searchParams.get('url') ?? 'https://x/');
    const id = watch.searchParams.get('v');
    if (id === HERE) return json({ title: 'Here' });
    if (id === GONE) return new Response('Not Found', { status: 404 });
    if (id === PRIVATE) return new Response('Unauthorized', { status: 401 });
    if (id === BUSY) return new Response('Too Many', { status: 429 });
    if (id === BROKEN) return new Response('oops', { status: 503 });
    if (id === THROWS) throw new Error('network down');
    if (id === AWAY) return new Response('', { status: 302, headers: { Location: 'https://evil.example/steal?v=1' } });
    if (id === HOP && !u.searchParams.has('hopped')) return new Response('', { status: 302, headers: { Location: `${url}&hopped=1` } });
    if (id === HOP) return json({ title: 'Hopped' });
    return json({ title: 'Other' });
  };
  return { asked, fetchImpl };
}

async function main() {
  // ---- one video
  {
    const yt = fakeYouTube();
    same(await alive.videoAlive(HERE, yt.fetchImpl), 'here', 'a 200 is HERE');
    same(await alive.videoAlive(GONE, yt.fetchImpl), 'gone', 'a 404 (removed, no such video) is GONE');
    same(await alive.videoAlive(PRIVATE, yt.fetchImpl), 'gone', 'a 401 (private, or not playable outside YouTube) is GONE');
    same(await alive.videoAlive(BUSY, yt.fetchImpl), 'unknown', 'a 429 is UNKNOWN, never gone');
    same(await alive.videoAlive(BROKEN, yt.fetchImpl), 'unknown', 'a 5xx is UNKNOWN, never gone');
    same(await alive.videoAlive(THROWS, yt.fetchImpl), 'unknown', 'a network failure is UNKNOWN, never gone');
    const before = yt.asked.length;
    same(await alive.videoAlive('not-an-id', yt.fetchImpl), 'unknown', 'a malformed id is UNKNOWN');
    same(yt.asked.length, before, '... and asks nothing');

    // ---- the ask carries the id and nothing else
    const first = yt.asked[0];
    const u = new URL(first.url);
    same(u.origin, 'https://www.youtube.com', "the ask goes to YouTube's oEmbed host");
    same(u.pathname, '/oembed', '... its oEmbed address');
    same([...u.searchParams.keys()].sort(), ['format', 'url'], '... with the format and the video only');
    same(u.searchParams.get('url'), `https://www.youtube.com/watch?v=${HERE}`, '... the video as its watch address');
    same(first.init.credentials, 'omit', 'no credentials');
    const headerNames = Object.keys(first.init.headers ?? {}).map((name) => name.toLowerCase());
    ok(!headerNames.includes('cookie') && !headerNames.includes('authorization'), `no cookie and no authorization: ${headerNames.join(', ')}`);
    same(first.init.redirect, 'manual', 'redirects are followed by hand (the allow-list holds)');

    // ---- redirects
    const hops = fakeYouTube();
    same(await alive.videoAlive(AWAY, hops.fetchImpl), 'unknown', 'a redirect off YouTube is not followed: UNKNOWN');
    ok(hops.asked.every((one) => new URL(one.url).hostname === 'www.youtube.com'), `nothing was asked off YouTube: ${hops.asked.map((one) => one.url).join(' ')}`);
    same(await alive.videoAlive(HOP, hops.fetchImpl), 'here', 'a redirect on the oEmbed host is followed');
  }

  // ---- the route
  {
    const env = { NODE_ENV: 'test' };
    const roomy = () => ({ allow: () => true });
    const yt = fakeYouTube();
    const deps = (extra = {}) => ({ env, aliveFetch: yt.fetchImpl, limits: { account: roomy(), server: roomy() }, ...extra });
    const ask = (body, headers = { 'x-debaser-mock-user': 'test-a', Authorization: 'Bearer member-secret-token' }) =>
      new Request('http://localhost/api/playlists/match', { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });

    same((await routeLib.matchSongs(ask({ alive: [HERE] }, {}), deps())).status, 401, 'signed out: refused');
    same(yt.asked.length, 0, '... and YouTube was asked nothing');
    const answer = await routeLib.matchSongs(ask({ alive: [HERE, GONE, BUSY, PRIVATE], name: 'MY SECRET LIST', userId: 'test-a' }), deps());
    same(answer.status, 200, 'an ask is answered');
    same((await answer.json()).alive, ['here', 'gone', 'unknown', 'gone'], '... in order: HERE, GONE, UNKNOWN, GONE');
    const sent = JSON.stringify(yt.asked.map((one) => [one.url, one.init.headers, one.init.body ?? null]));
    ok(!/member-secret-token|test-a|MY SECRET LIST|x-debaser/i.test(sent), `nothing of the member's reaches YouTube: ${sent.slice(0, 300)}`);
    same(yt.asked.length, 4, 'one ask a video');
    same(alive.MAX_ALIVE, 50, 'at most 50 an ask');
    same((await routeLib.matchSongs(ask({ alive: Array.from({ length: 51 }, () => HERE) }), deps())).status, 400, '51 ids: refused');
    same((await routeLib.matchSongs(ask({ alive: [HERE, 'https://evil.example/x'] }), deps())).status, 400, 'a malformed id: refused');
    same((await routeLib.matchSongs(ask({ alive: [] }), deps())).status, 400, 'no ids: refused');
    // A body that is not an object (a bare number, word or true) is a bad ask, not a crash (the review's point 1).
    for (const odd of [5, 'alive', true]) {
      let status = 'threw';
      try {
        status = (await routeLib.matchSongs(ask(odd), deps())).status;
      } catch {}
      same(status, 400, `a body of ${JSON.stringify(odd)}: refused, not a crash`);
    }
    const fifty = await routeLib.matchSongs(ask({ alive: Array.from({ length: 50 }, () => HERE) }), deps());
    same((await fifty.json()).alive.length, 50, '50 ids: answered');
    let calls = 0;
    same((await routeLib.matchSongs(ask({ alive: [HERE] }), deps({ limits: { account: { allow: () => (calls += 1) < 1 }, server: roomy() } }))).status, 429, 'the rate limit holds');
  }

  // ---- the draft
  {
    const link = (id, title) => ({ url: `https://www.youtube.com/watch?v=${id}`, kind: 'youtube', title });
    const playlist = {
      id: 'pl-1',
      ownerId: 'user-1',
      name: 'HARBOUR',
      createdAt: '2026-12-01T00:00:00.000Z',
      items: [
        { trackId: `youtube:${HERE}`, addedAt: '2026-12-01T00:00:00.000Z', link: link(HERE, 'Early Light'), from: { title: 'Early Light', artist: 'Tide' } },
        { trackId: `youtube:${GONE}`, addedAt: '2026-12-01T00:00:00.000Z', link: link(GONE, 'Pier Song'), from: { title: 'Pier Song', artist: 'Gull' } },
        { trackId: `youtube:${PRIVATE}`, addedAt: '2026-12-01T00:00:00.000Z', link: link(PRIVATE, 'Fog Horn'), from: { title: 'Fog Horn', artist: 'Buoy' } },
        { trackId: `youtube:${HERE}`, addedAt: '2026-12-01T00:00:00.000Z', link: link(HERE, 'Early Light again') },
      ],
    };
    same(draftLib.playlistVideoIds(playlist), [HERE, GONE, PRIVATE], "a playlist's videos, each once, in order");
    const plain = draftLib.draftFromPlaylist(playlist);
    ok(plain.sections.every((one) => one.gone === undefined && one.state === 'matched'), 'without FIND ANOTHER nothing is marked');
    const healed = draftLib.draftFromPlaylist(playlist, [GONE, PRIVATE]);
    same(healed.sections.map((one) => one.song.title), plain.sections.map((one) => one.song.title), 'the list keeps its order');
    same(healed.sections.map((one) => one.gone ?? null), [null, [GONE], [PRIVATE], null], 'only the songs that offered a gone video are marked GONE');
    same(healed.sections.map((one) => one.state), ['matched', 'waiting', 'waiting', 'matched'], '... and only they are looked for again');
    ok(healed.sections.every((one) => !one.matches.some((m) => m.id === GONE || m.id === PRIVATE)), 'the gone videos are no longer offered');
    same(healed.sections[1].picked, null, '... nor picked');
    same(healed.sections[0], { ...plain.sections[0], key: healed.sections[0].key }, 'a section with nothing gone is as it was');
    ok(/^2 SONGS WERE GONE FROM YOUTUBE/.test(healed.note ?? ''), `the note says how many: ${healed.note}`);
    same(draftLib.markGone(plain, ['zzzzzzzzzzz']), plain, 'nothing gone: the draft unchanged');
    ok(draftLib.offersAny(plain, [GONE]) && !draftLib.offersAny(healed, [GONE]), 'once marked, nothing offers a gone video (FIND ANOTHER runs once)');

    // The matcher's answer: the gone video again, and two others.
    const m = (id, score) => ({ id, title: `t${id}`, channel: 'c', score, official: false, reasons: [] });
    const answered = draftLib.withMatches(healed, healed.sections[1].key, [m(GONE, 99), m('jjjjjjjjjjj', 90), m('kkkkkkkkkkk', 80)]);
    same(answered.sections[1].matches.map((one) => one.id), ['jjjjjjjjjjj', 'kkkkkkkkkkk'], 'a gone video is never offered again by the matcher');
    same(answered.sections[1].picked, 'jjjjjjjjjjj', '... the best other is picked');
    same(answered.sections[1].state, 'matched', '... and the section is matched');
    same(answered.sections[1].gone, [GONE], '... still marked GONE');

    const kept = draftLib.readDraft(JSON.parse(JSON.stringify(answered)), 'user-1');
    same(kept.sections[1].gone, [GONE], 'the GONE mark survives the browser keeping the draft');
    const tampered = JSON.parse(JSON.stringify(answered));
    tampered.sections[1].gone = ['<script>', GONE];
    same(draftLib.readDraft(tampered, 'user-1').sections[1].gone, [GONE], '... and only video ids are read back');
    const items = draftLib.playlistItems(answered, '2026-12-06T00:00:00.000Z');
    same(items.map((one) => one.trackId), [`youtube:${HERE}`, 'youtube:jjjjjjjjjjj'], 'SAVE writes the new version in its place (the song still waiting is not lost: it stays in the draft)');
  }

  // ---- the press, and the window
  {
    const profile = readFileSync(join(ROOT, 'app/components/ProfilePlaylists.tsx'), 'utf8');
    const calls = [...profile.matchAll(/askAlive\(/g)].length;
    same(calls, 1, 'CHECK SONGS asks in one place');
    ok(/async function check\(\) \{\s*setFound\(\{ ids, answer: null \}\);\s*const answer = await askAlive\(/.test(profile), '... inside the press');
    ok(/onClick=\{\(\) => void check\(\)\}/.test(profile), '... and the press is the only way in');
    // Each effect's body, up to its dependency list, never asks.
    ok(![...profile.matchAll(/useEffect\(([^]*?)\}(?:, \[[^\]]*\])?\);/g)].some((m) => /askAlive/.test(m[1])), 'no effect asks');
    ok(/openImport\(list\.id, now\.gone\)/.test(profile), 'FIND ANOTHER opens the playlist with its gone videos');
    const windowFile = readFileSync(join(ROOT, 'app/components/PlaylistImportWindow.tsx'), 'utf8');
    ok((windowFile.match(/draftFromPlaylist\(reopening, gone\)/g) ?? []).length === 2, 'the window hands the gone videos to a new draft (opened, or replacing another import)');
    ok(/offersAny\(draft, gone\)\) setDraft\(markGone\(draft, gone\)\)/.test(windowFile), '... and to a draft of the same playlist already open');
    const section = readFileSync(join(ROOT, 'app/components/PlaylistImportSection.tsx'), 'utf8');
    ok(/section\.gone !== undefined && section\.gone\.length > 0/.test(section) && /data-import-gone/.test(section), 'a marked section says GONE');
  }

  console.log(`ok: ${passed} assertions (HEAL A PLAYLIST: CHECK SONGS, GONE, FIND ANOTHER)`);
}

main().catch((error) => fail(error.stack ?? String(error)));
