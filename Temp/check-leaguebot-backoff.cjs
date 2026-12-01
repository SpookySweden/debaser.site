/*
 * LEAGUEBOT backs off a source that says "slow down" (R1201-28), offline, with a clock the check drives and sources that
 * are fakes: nothing here asks the network.
 *   npx tsc app/lib/leaguebot/backoff.ts app/lib/leaguebot/cache.ts app/lib/leaguebot/pick-source.ts app/lib/leaguebot/sources/ugg.ts app/lib/leaguebot/sources/opgg-mcp.ts app/lib/leaguebot/sources/live.ts app/lib/leaguebot/sources/top-players.ts --rootDir app --outDir Temp/leaguebot-backoff-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --resolveJsonModule
 *   node Temp/check-leaguebot-backoff.cjs
 *
 * A. the wait: 2 minutes after a 429 or 403, then 4, 8, 16 and 30 at most while the source keeps refusing; several
 *    refusals at once count as one; one good answer clears it; a source left alone for a long while starts at 2 again
 * B. asking through it: while a source waits it is NOT asked (the fake counts its calls) and the ask fails at once; any
 *    other failure (a timeout, a 500, "not found") starts no wait; one source waiting leaves the other alone; a good
 *    answer to an ask sent before the refusal clears nothing
 * C. the real readers go through it: U.GG's, OP.GG's app server's and OP.GG's site's (both of its asks) each stop
 *    asking after a 429
 * D. what a person gets while U.GG waits: the games from OP.GG with today's line, and U.GG is not touched
 * E. the raised figures (60 look-ups a minute for a visitor, a refresh a minute for a Riot ID, 18 champions an hour for
 *    the top players' games) and the words a person sees when one is hit
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

process.on('uncaughtException', (error) => {
  console.error(`AssertionError: ${String(error && error.message).split('\n')[0]}`);
  process.exit(1);
});
process.on('unhandledRejection', (error) => {
  console.error(`AssertionError: ${String(error && error.message).split('\n')[0]}`);
  process.exit(1);
});

const out = path.join(__dirname, 'leaguebot-backoff-out', 'lib', 'leaguebot');
const B = require(path.join(out, 'backoff.js'));
const C = require(path.join(out, 'cache.js'));
const { readPlayer } = require(path.join(out, 'pick-source.js'));
const ugg = require(path.join(out, 'sources/ugg.js'));
const opgg = require(path.join(out, 'sources/opgg-mcp.js'));
const live = require(path.join(out, 'sources/live.js'));
const TP = require(path.join(out, 'sources/top-players.js'));

const root = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const MIN = 60_000;
const refusal = (status) => Object.assign(new Error(`HTTP ${status}`), { name: 'SafeFetchError', status });

(async () => {
  // --- A. the wait ---
  {
    let now = 1_000_000;
    const backoff = B.createBackoff(() => now);
    assert.equal(backoff.waiting('u.gg'), null, 'nothing waits to begin with');
    backoff.refused('u.gg', 429);
    assert.deepEqual(backoff.waiting('u.gg'), { untilMs: now + 2 * MIN, status: 429 }, 'the first wait is 2 minutes');
    assert.equal(backoff.waiting('mcp-api.op.gg'), null, 'the other source is untouched');
    // Five asks were in the air when it began refusing: still one wait of 2 minutes.
    for (let i = 0; i < 5; i += 1) backoff.refused('u.gg', 429);
    assert.equal(backoff.waiting('u.gg').untilMs, now + 2 * MIN, 'refusals during a wait do not double it');
    now += 2 * MIN - 1;
    assert.ok(backoff.waiting('u.gg'), 'one millisecond short of 2 minutes it still waits');
    now += 1;
    assert.equal(backoff.waiting('u.gg'), null, 'at 2 minutes it may be asked again');
    const waits = [];
    for (let i = 0; i < 6; i += 1) {
      backoff.refused('u.gg', 403);
      const { untilMs, status } = backoff.waiting('u.gg');
      assert.equal(status, 403);
      waits.push((untilMs - now) / MIN);
      now = untilMs;
    }
    assert.deepEqual(waits, [4, 8, 16, 30, 30, 30], 'each refusal after a wait doubles it, 30 minutes at most');
    backoff.answered('u.gg');
    backoff.refused('u.gg', 429);
    assert.equal(backoff.waiting('u.gg').untilMs - now, 2 * MIN, 'a good answer clears it: the next refusal waits 2 minutes');
    // Left alone for longer than the longest wait after its wait ended: the next refusal starts at 2 minutes again.
    now += 2 * MIN;
    backoff.refused('u.gg', 429);
    assert.equal(backoff.waiting('u.gg').untilMs - now, 4 * MIN);
    now += 4 * MIN + 30 * MIN + 1;
    backoff.refused('u.gg', 429);
    assert.equal(backoff.waiting('u.gg').untilMs - now, 2 * MIN, 'a long quiet spell starts the waits again');
    assert.equal(B.BACKOFF_FIRST_MS, 2 * MIN);
    assert.equal(B.BACKOFF_MOST_MS, 30 * MIN);
  }

  // --- B. asking through it ---
  {
    let now = 0;
    const backoff = B.createBackoff(() => now);
    let asked = 0;
    const source = (result) => async () => {
      asked += 1;
      if (result instanceof Error) throw result;
      return result;
    };
    assert.equal(await B.askSource('u.gg', source('games'), backoff), 'games');
    await assert.rejects(B.askSource('u.gg', source(refusal(429)), backoff), (error) => error.status === 429, 'the refusal itself is passed on');
    assert.equal(asked, 2);
    const waiting = await B.askSource('u.gg', source('games'), backoff).catch((error) => error);
    assert.equal(asked, 2, 'while it waits the source is NOT asked');
    assert.equal(waiting.name, 'SourceWaiting');
    assert.equal(waiting.message, 'waiting after HTTP 429');
    assert.equal(waiting.status, undefined, 'nothing was asked, so it carries no HTTP status of its own');
    assert.equal(waiting.untilMs, 2 * MIN);
    assert.equal(await B.askSource('mcp-api.op.gg', source('profile'), backoff), 'profile', 'the other source answers meanwhile');
    now = 2 * MIN;
    assert.equal(await B.askSource('u.gg', source('games'), backoff), 'games', 'after the wait it is asked again');
    assert.equal(asked, 4);
    // That good answer cleared the doubling: the next refusal waits 2 minutes, not 4.
    await assert.rejects(B.askSource('u.gg', source(refusal(429)), backoff));
    assert.equal(backoff.waiting('u.gg').untilMs - now, 2 * MIN, 'a good answer through an ask clears the wait');
    now += 2 * MIN;
    assert.equal(await B.askSource('u.gg', source('games'), backoff), 'games');
    // Failures that are not "slow down" start no wait.
    for (const error of [refusal(500), refusal(404), new Error('timed out'), new Error('not found')]) {
      await assert.rejects(B.askSource('u.gg', source(error), backoff));
      assert.equal(backoff.waiting('u.gg'), null, `${error.message} starts no wait`);
    }
    await assert.rejects(B.askSource('u.gg', source(refusal(403)), backoff));
    assert.ok(backoff.waiting('u.gg'), '403 starts one');

    // An ask sent BEFORE the source began refusing often still comes back good (that is what a limit just tripping
    // looks like): its good answer must not clear the wait the refusal started, nor the doubling.
    let t = 0;
    const tripping = B.createBackoff(() => t);
    let release = null;
    const slow = B.askSource('u.gg', () => new Promise((resolve) => (release = resolve)), tripping);
    await assert.rejects(B.askSource('u.gg', source(refusal(429)), tripping));
    release('games');
    assert.equal(await slow, 'games', 'the slow ask still gets its own answer');
    assert.deepEqual(tripping.waiting('u.gg'), { untilMs: 2 * MIN, status: 429 }, 'a good answer to an ask sent before the refusal does not clear the wait');
    t = 2 * MIN;
    await assert.rejects(B.askSource('u.gg', source(refusal(429)), tripping));
    assert.equal(tripping.waiting('u.gg').untilMs - t, 4 * MIN, 'and the wait still doubles after it');
  }

  // --- C. the real readers go through it ---
  {
    const counting = (status) => {
      const fake = async () => {
        fake.calls += 1;
        return new Response('slow down', { status });
      };
      fake.calls = 0;
      return fake;
    };
    const EUW = { id: 'EUW', ugg: 'euw1', opgg: 'euw' };
    const ME = { name: 'Me', tag: 'EUW' };

    let backoff = B.createBackoff(() => 0);
    let fake = counting(429);
    await assert.rejects(ugg.uggQuery('query{ x }', {}, fake, backoff), (error) => error.status === 429);
    const second = await ugg.uggQuery('query{ x }', {}, fake, backoff).catch((error) => error);
    assert.equal(second.name, 'SourceWaiting', 'U.GG: the second ask is not made');
    assert.equal(fake.calls, 1, 'U.GG was asked once');
    assert.ok(backoff.waiting(ugg.UGG_HOST) && !backoff.waiting(opgg.OPGG_MCP_HOST), 'only U.GG waits');

    backoff = B.createBackoff(() => 0);
    fake = counting(403);
    await assert.rejects(opgg.opggTool('lol_list_champions', {}, fake, backoff), (error) => error.status === 403);
    await assert.rejects(opgg.opggTool('lol_list_champions', {}, fake, backoff), (error) => error.name === 'SourceWaiting');
    assert.equal(fake.calls, 1, "OP.GG's app server was asked once");
    assert.ok(backoff.waiting(opgg.OPGG_MCP_HOST) && !backoff.waiting(ugg.UGG_HOST));

    backoff = B.createBackoff(() => 0);
    fake = counting(429);
    await assert.rejects(live.opggLive(ME, EUW, fake, 0, backoff), (error) => error.status === 429);
    await assert.rejects(live.opggLive(ME, EUW, fake, 0, backoff), (error) => error.name === 'SourceWaiting');
    assert.equal(fake.calls, 1, "OP.GG's site was asked once");

    // OP.GG's site is asked twice for a live game (who this is, then their game). "Not in a game" (404) starts no wait;
    // a refusal of the SECOND ask starts one, and then neither ask is made.
    backoff = B.createBackoff(() => 0);
    let gameStatus = 404;
    const asks = [];
    const site = async (url) => {
      const game = String(url).includes('/spectates/');
      asks.push(game ? 'game' : 'who');
      if (game) return new Response('no', { status: gameStatus });
      return new Response(JSON.stringify({ data: [{ summoner_id: 'made-up-id-0001' }] }), { status: 200, headers: { 'content-type': 'application/json' } });
    };
    assert.equal(await live.opggLive(ME, EUW, site, 0, backoff), null, 'not in a game');
    assert.equal(backoff.waiting(live.OPGG_SITE_HOST), null, '"not in a game" starts no wait');
    gameStatus = 429;
    await assert.rejects(live.opggLive(ME, EUW, site, 0, backoff), (error) => error.status === 429);
    assert.deepEqual(asks, ['who', 'game', 'who', 'game']);
    await assert.rejects(live.opggLive(ME, EUW, site, 0, backoff), (error) => error.name === 'SourceWaiting');
    assert.equal(asks.length, 4, "after the second ask is refused, OP.GG's site is not asked at all");

    // A good answer after the wait clears it, through the real reader.
    let now = 0;
    backoff = B.createBackoff(() => now);
    let status = 429;
    let calls = 0;
    const turning = async () => {
      calls += 1;
      return status === 200 ? new Response(JSON.stringify({ data: { ok: true } }), { status: 200, headers: { 'content-type': 'application/json' } }) : new Response('no', { status });
    };
    await assert.rejects(ugg.uggQuery('query{ x }', {}, turning, backoff));
    now = 2 * MIN;
    status = 200;
    assert.deepEqual(await ugg.uggQuery('query{ x }', {}, turning, backoff), { ok: true });
    assert.equal(backoff.waiting(ugg.UGG_HOST), null);
    assert.equal(calls, 2);
  }

  // --- D. what a person gets while U.GG waits ---
  {
    const backoff = B.createBackoff(() => 0);
    backoff.refused('u.gg', 429);
    let uggAsked = 0;
    const game = (i) => ({ id: `g${i}`, at: 1000 - i, durationSec: 1800, win: true, championId: 1, lane: 'MID', kills: 1, deaths: 1, assists: 1, cs: 100, gold: 5000, damage: 1000, vision: 10, killParticipation: 50, items: [], spells: [], keystone: null, version: '', players: [] });
    const twenty = Array.from({ length: 20 }, (_, i) => game(i));
    const ME = { name: 'Me', tag: 'EUW' };
    const EUW = { id: 'EUW', ugg: 'euw1', opgg: 'euw' };
    const profile = { riotId: ME, region: 'EUW', level: 1, iconId: null, ranks: [], lpHistory: [], lpFrom: null, pastSeasons: [] };
    const throughBackoff = () => B.askSource('u.gg', async () => { uggAsked += 1; return []; }, backoff);
    const served = await readPlayer(ME, EUW, { opggProfile: async () => profile, uggRanks: async () => ({ ranks: [], pastSeasons: [] }), uggMatches: throughBackoff, opggMatches: async () => twenty });
    assert.equal(uggAsked, 0, 'U.GG is not touched while it waits');
    assert.equal(served.matchesSource, 'OP.GG');
    assert.equal(served.matches.length, 20);
    assert.equal(served.uggTrouble, 'waiting after HTTP 429', 'the server keeps why, for its log');
    assert.deepEqual(served.notes, ["Only your last 20 games: U.GG isn't answering LEAGUEBOT's server right now."], "today's line, unchanged");
  }

  // --- E. the raised figures, and the words when one is hit ---
  {
    assert.equal(C.LOOKUPS_PER_MINUTE, 60, 'a visitor: 60 fresh look-ups a minute');
    assert.equal(C.REFRESH_EVERY_MS, MIN, 'a Riot ID: one refresh a minute');
    assert.equal(TP.TOP_PLAYER_CHAMPIONS_PER_HOUR, 18, "top players' games: 18 champions an hour");
    assert.equal(C.MAX_ENTRIES, 800, 'kept answers');
    let now = 0;
    const keeper = C.createKeeper(() => now);
    for (let i = 0; i < 60; i += 1) assert.ok(keeper.allow('v'), `look-up ${i + 1} of 60 is allowed`);
    assert.equal(keeper.allow('v'), false, 'the 61st in a minute is refused');
    assert.ok(keeper.mayRefresh('p'));
    now += MIN - 1;
    assert.equal(keeper.mayRefresh('p'), false, 'a second refresh inside the minute is refused');
    now += 1;
    assert.ok(keeper.mayRefresh('p'), 'a minute later it is allowed');
    // The keeper never holds more than its ceiling, and what it drops is the oldest.
    for (let i = 0; i < 805; i += 1) await keeper.get(`k${i}`, 10 * MIN, async () => i);
    assert.ok(keeper.has('k804') && keeper.has('k5'), 'the newest 800 are kept');
    assert.ok(!keeper.has('k4'), 'the oldest go first');
    const ceiling = TP.createCeiling(TP.TOP_PLAYER_CHAMPIONS_PER_HOUR, () => now);
    for (let i = 0; i < 18; i += 1) assert.ok(ceiling.take());
    assert.equal(ceiling.take(), false, 'the 19th champion in the hour is refused');
    assert.equal(TP.WHY_CEILING, "LEAGUEBOT reads top players' games for 18 champions an hour across the whole site, and that's used up. Try again later.");
    // The refresh's own line names its wait in words: it must say the wait the constant holds.
    const perRefresh = C.REFRESH_EVERY_MS === MIN ? 'a minute' : `${C.REFRESH_EVERY_MS / MIN} minutes`;
    assert.ok(read('app/api/leaguebot/player/route.ts').includes(`'Refreshed less than ${perRefresh} ago: showing that answer.'`), `the refresh line says "${perRefresh}"`);
    // And the two keys in the window that ask again say the same wait (they said "two minutes" until R1201-28).
    const perKey = C.REFRESH_EVERY_MS === MIN ? 'ONCE A MINUTE' : `ONCE EVERY ${C.REFRESH_EVERY_MS / MIN} MINUTES`;
    const windowFile = read('app/components/LeagueBot.tsx');
    assert.equal(windowFile.split(`'THE SITE ASKS AFRESH AT MOST ${perKey} FOR ONE PLAYER.'`).length - 1, 2, `both ask-again keys say "${perKey}"`);
    assert.ok(!windowFile.includes('TWO MINUTES'), 'no key still says the old wait');
    for (const route of ['champion', 'live', 'match', 'matchup', 'player', 'top-players']) {
      assert.ok(read(`app/api/leaguebot/${route}/route.ts`).includes("'Too many look-ups in a minute. Wait a moment and try again.'"), `${route}: the words at the limit keep their shape`);
    }
  }

  console.log('backoff: the waits, asking through them, the real readers, what a person gets and the raised figures all hold');
})();
