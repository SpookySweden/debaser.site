/*
 * LEAGUEBOT on screen (SPEC-leaguebot.md, Luke 2026-11-17): every tab's component drawn from recorded, renamed answers.
 * (The arithmetic is check-leaguebot.cjs and check-leaguebot-game.cjs; the Riot ID table is check-leaguebot-live.cjs.)
 *   npx tsc app/components/LeagueBot.tsx app/components/LeagueStats.tsx app/components/LeagueLive.tsx app/components/LeagueReview.tsx app/components/LeagueChart.tsx app/components/LeagueAdvice.tsx app/components/LeagueIcon.tsx --rootDir app --outDir Temp/leaguebot-render-out --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop --resolveJsonModule --strictNullChecks
 *   node Temp/check-leaguebot-render.cjs
 *
 * - the window first draws the Riot ID field, the server list (every server) and LOOK UP, and Riot's notice, no player yet
 * - STATS draws advice, the overview, form (twenty W/L marks), LATELY, LP over time, champions, lanes and opponents, every
 *   number labelled with its sample; champion names come from Riot's data (a stand-in before it loads, never a guess)
 * - step 3 (SPEC-leaguebot-timescale.md): STATS leads with one headline and four big numbers, each with its sample and its
 *   comparison in words, then chunks that are real buttons; only ADVICE starts open, one OPEN ALL key, nothing NEW on a
 *   first sight, and LATELY leaves the four top numbers to the top with a key to them (pressing, memory and NEW marks are
 *   proved in the browser: scripts/drive-leaguebot-time.cjs)
 * - LIVE first draws "not in a game" with CHECK NOW (it asks once mounted, never during a server render)
 * - REVIEW draws the twenty newest games with W/L, KDA, CS; an OP.GG game list says REVIEW needs U.GG
 * - the chart draws only lines, in the ink and accent tokens, with a table of the same numbers for screen readers
 * - an advice line wears its mark and its words; a missing icon keeps its square
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

const el = React.createElement;
const OUT = path.join(__dirname, 'leaguebot-render-out');
const root = path.join(__dirname, '..');

function stub(file, exports) {
  const resolved = require.resolve(file);
  require.cache[resolved] = { id: resolved, filename: resolved, loaded: true, exports: { __esModule: true, ...exports } };
}
stub(path.join(OUT, 'components/AuthProvider.js'), { useAuth: () => ({ status: 'anonymous', user: null }) });
stub(path.join(OUT, 'lib/supabase/client.js'), { getSupabaseBrowserClient: () => null, isSupabaseConfigured: false });

const LeagueBot = require('./leaguebot-render-out/components/LeagueBot.js').default;
const LeagueStats = require('./leaguebot-render-out/components/LeagueStats.js').default;
const LeagueLive = require('./leaguebot-render-out/components/LeagueLive.js').default;
const LeagueReview = require('./leaguebot-render-out/components/LeagueReview.js').default;
const LeagueChart = require('./leaguebot-render-out/components/LeagueChart.js').default;
const LeagueAdvice = require('./leaguebot-render-out/components/LeagueAdvice.js').default;
const LeagueIcon = require('./leaguebot-render-out/components/LeagueIcon.js').default;

const fixtures = path.join(root, 'app/lib/leaguebot/fixtures');
const matches = JSON.parse(fs.readFileSync(path.join(fixtures, 'player-matches.json'), 'utf8'));
const html = (node) => renderToStaticMarkup(node);
const text = (markup) => markup.replace(/<!--.*?-->/g, '').replace(/<[^>]+>/g, ' ').replace(/&#x27;|&apos;/g, "'").replace(/\s+/g, ' ');
const ME = { name: 'MOCK PLAYER', tag: 'EUW' };
const profile = { riotId: ME, region: 'EUW', level: 619, iconId: 6621, ranks: [{ queue: 'SOLO', tier: 'GRANDMASTER', division: 1, lp: 1837, wins: 1149, losses: 1084, hotStreak: true }], lpFrom: 'OP.GG', lpHistory: [{ at: '2026-11-06T15:11:38.000Z', tier: 'MASTER', division: 1, lp: 1260 }, { at: '2026-11-12T21:41:42.000Z', tier: 'MASTER', division: 1, lp: 1455 }], pastSeasons: [{ season: 31, tier: 'MASTER', division: 1, lp: 471 }] };
const data = { patch: '16.22.1', champions: new Map([[103, { name: 'Ahri', alias: 'Ahri', icon: 'https://ddragon.leagueoflegends.com/cdn/16.22.1/img/champion/Ahri.png' }]]), items: new Map(), spells: new Map(), runes: new Map() };

// The window, first draw.
const first = html(el(LeagueBot));
assert.match(first, /data-leaguebot-id/);
assert.equal((first.match(/<option /g) ?? []).length, 17, 'every server');
assert.match(text(first), /LOOK UP/);
assert.match(text(first), /isn't endorsed by Riot Games/);
assert.ok(!/data-leaguebot-player/.test(first), 'no player until one is looked up');
assert.match(text(first), /FIND A PLAYER/, 'the form says what it is, not the window title again');
for (const tab of ['STATS', 'LIVE', 'REVIEW']) assert.match(text(first), new RegExp(`\[ ${tab} \]`), `a first visit is told what ${tab} gives`);

// STATS.
const stats = html(el(LeagueStats, { profile, matches, matchesSource: 'U.GG', data }));
const statsText = text(stats);
for (const title of ['ADVICE', 'OVERVIEW', 'FORM', 'LATELY', 'LP OVER TIME', 'PAST SEASONS', 'CHAMPIONS', 'LANES', 'HARDEST LANE OPPONENTS']) assert.ok(statsText.includes(title), `STATS draws ${title}`);
assert.match(statsText, /LAST \d+ RANKED SOLO GAMES, FROM U\.GG/, 'numbers say their sample and source');
assert.equal((stats.match(/>W<|>L</g) ?? []).length, 20, 'twenty W/L marks');
assert.ok(statsText.includes('Ahri'), "names from Riot's data");
assert.match(statsText, /CHAMPION \d+/, 'a champion not in the data shows a plain stand-in');
assert.ok(!/NaN|undefined|Infinity/.test(statsText), 'no broken numbers');
// Step 3 (SPEC-leaguebot-timescale.md): the headline and four numbers first, then chunks; only ADVICE starts open.
const firstChunk = stats.indexOf('data-chunk="');
assert.ok(stats.indexOf('data-headline="stats"') > -1 && stats.indexOf('data-headline="stats"') < firstChunk, 'the headline comes before every chunk');
assert.ok(stats.indexOf('data-figures="lb-stats-numbers"') < firstChunk, 'the numbers come before every chunk');
assert.match(text(stats), /Last 20 games: \d+ won, \d+ lost; better than the \d+ before in [0-4] of 4 numbers\./, 'the headline says the sample and the comparison in words');
const chunkCount = (stats.match(/data-chunk="stats:/g) ?? []).length;
assert.ok(chunkCount >= 8, 'every section is a chunk');
assert.match(stats, /id="lb-stats-advice-key" aria-expanded="true"/, 'ADVICE starts open');
assert.equal((stats.match(/aria-expanded="true"/g) ?? []).length, 1, 'only ADVICE starts open');
assert.equal((stats.match(/aria-expanded="false"/g) ?? []).length, chunkCount - 1, 'every other chunk starts closed');
assert.equal((stats.match(/-body" hidden=""/g) ?? []).length, chunkCount - 1, "a closed chunk's body is hidden");
assert.match(stats, /<button type="button"[^>]*data-chunk-all="stats"[^>]*>\[ OPEN ALL \]<\/button>/, 'one OPEN ALL key');
const figureCount = (stats.match(/data-figure="true"/g) ?? []).length;
assert.equal(figureCount, 4, 'four big numbers');
assert.equal((stats.match(/data-figure-sample/g) ?? []).length, figureCount, 'every big number carries its sample');
assert.equal((stats.match(/data-figure-versus/g) ?? []).length, figureCount, 'and its comparison');
assert.match(text(stats), /(THAN|AS) THE \d+ GAMES BEFORE/, 'the comparison names what it is set against');
assert.ok(!/data-chunk-new/.test(stats), 'nothing is NEW on a first sight');
const latelyHtml = stats.slice(stats.indexOf('data-chunk="stats:lately"'), stats.indexOf('data-chunk="', stats.indexOf('data-chunk="stats:lately"') + 1));
const latelyTable = latelyHtml.slice(latelyHtml.indexOf('<tbody'), latelyHtml.indexOf('</tbody>'));
assert.ok(latelyTable.length > 0 && /Gold/.test(text(latelyTable)), 'LATELY keeps its own rows');
assert.ok(!/Win rate|KDA|CS a minute|Deaths a game/.test(text(latelyTable)), 'LATELY leaves the four top numbers to the top');
assert.match(text(latelyHtml), /AT THE TOP/, 'and keeps a key to them');
assert.match(text(html(el(LeagueStats, { profile: null, matches: [], matchesSource: 'U.GG', data: null }))), /NO RANKED SOLO GAMES/);
// LP OVER TIME (2026-11-17): it stays for any profile, says who kept its points, and says why when there are too few.
assert.match(statsText, /RANKED SOLO, LAST \d+ DAYS?, A POINT A DAY, FROM OP\.GG/, 'the caption says who kept the points and how far back');
const emptyLp = text(html(el(LeagueStats, { profile: { ...profile, lpHistory: [], lpFrom: null }, matches, matchesSource: 'U.GG', data })));
assert.ok(emptyLp.includes('LP OVER TIME'), 'the section stays with no points');
assert.match(emptyLp, /No LP history for this player yet/, 'and says why');
// MATCHUP NOTEBOOK (SPEC-leaguebot-20.md, feature 13): the last chunk of STATS, closed to begin with, the notebook inside.
const statsChunks = (stats.match(/data-chunk="stats:[a-z-]+"/g) ?? []).map((chunk) => chunk.slice('data-chunk="stats:'.length, -1));
assert.equal(statsChunks[statsChunks.length - 1], 'notebook', 'the notebook is the last chunk: nothing above it moves down');
assert.equal(statsChunks.filter((chunk) => chunk === 'notebook').length, 1, 'one notebook');
const notebookHtml = stats.slice(stats.indexOf('data-chunk="stats:notebook"'));
assert.match(notebookHtml, /id="lb-stats-notebook-key" aria-expanded="false"/, 'it starts closed');
assert.match(text(notebookHtml), /MATCHUP NOTEBOOK/);
assert.match(text(notebookHtml), /your own notes, kept in this browser only/i, 'the key says where the notes are kept');
assert.equal((notebookHtml.match(/data-notebook="true"/g) ?? []).length, 1, 'the notebook itself is inside');
assert.match(text(notebookHtml), /PICK A CHAMPION AHRI/, "the list of champions to write about comes from Riot's data");
// COMPARE WITH ANOTHER PLAYER (feature 16): offered only when the window says who is looked at and on which server; the
// chunk just before the notebook, closed; a box and a key inside, and no table before a press.
assert.ok(!statsChunks.includes('duo'), 'no player named, nothing to compare with');
const withDuo = html(el(LeagueStats, { profile, matches, matchesSource: 'U.GG', data, id: ME, region: 'EUW' }));
const duoChunks = (withDuo.match(/data-chunk="stats:[a-z-]+"/g) ?? []).map((chunk) => chunk.slice('data-chunk="stats:'.length, -1));
assert.deepEqual(duoChunks.slice(-2), ['duo', 'notebook'], 'COMPARE sits just before the notebook, which stays last');
assert.deepEqual(duoChunks.filter((chunk) => chunk !== 'duo'), statsChunks, 'no other chunk is added, lost or moved');
const duoHtml = withDuo.slice(withDuo.indexOf('data-chunk="stats:duo"'), withDuo.indexOf('data-chunk="stats:notebook"'));
assert.match(duoHtml, /id="lb-stats-duo-key" aria-expanded="false"/, 'it starts closed');
assert.match(text(duoHtml), /COMPARE WITH ANOTHER PLAYER/);
assert.match(text(duoHtml), /their games are asked for when you press COMPARE, and kept nowhere/i, 'the key says when the games are asked for');
assert.equal((duoHtml.match(/data-duo-id="true"/g) ?? []).length, 1, 'one box for the other Riot ID');
assert.equal((duoHtml.match(/data-duo-compare="true"/g) ?? []).length, 1, 'one COMPARE key');
assert.ok(!/<table|data-two-players/.test(duoHtml), 'no table before a press');

// LIVE, first draw.
const live = text(html(el(LeagueLive, { id: ME, region: 'EUW', data })));
assert.match(live, /NOT IN A GAME RIGHT NOW/);
assert.match(live, /CHECK NOW/);
assert.match(live, /not in champ select/);

// REVIEW, the list.
const review = html(el(LeagueReview, { id: ME, region: 'EUW', matches, matchesSource: 'U.GG', data }));
assert.equal((review.match(/<li /g) ?? []).length, 20, 'the twenty newest games');
assert.match(text(review), /RECENT GAMES/);
assert.ok(!/NaN|undefined/.test(text(review)));
assert.match(text(html(el(LeagueReview, { id: ME, region: 'EUW', matches, matchesSource: 'OP.GG', data }))), /no minute-by-minute detail/);

// The chart.
const chart = html(el(LeagueChart, { series: [{ label: 'LP', points: [{ x: 0, y: 1 }, { x: 1, y: 3 }], tone: 'ink' }], label: 'LP over time', yText: String, xText: String }));
assert.match(chart, /<polyline/);
assert.ok(!/<(path|circle|rect|text|image)[\s>]/.test(chart), 'lines only');
assert.match(chart, /class="sr-only"><table>/, 'a table of the same numbers for screen readers, inside a hidden box (a table ignores sr-only)');
assert.match(chart, /<svg[^>]*aria-hidden="true"/, 'the drawing is not read twice');
assert.equal(html(el(LeagueChart, { series: [{ label: 'LP', points: [{ x: 0, y: 1 }], tone: 'ink' }], label: 'x', yText: String, xText: String })), '', 'one point draws nothing');

// Advice and icons.
const advice = html(el(LeagueAdvice, { lines: [{ key: 'a', mark: '!', text: 'Down: 50% in your last 20 games.', weight: 1 }], empty: 'NOTHING' }));
assert.match(text(advice), /Problem: Down/, 'the mark is said as a word');
assert.match(advice, /<span aria-hidden="true"[^>]*>!<\/span>/, 'the mark itself is not read');
assert.match(advice, /text-prose/, 'advice reads at the prose size');
assert.match(text(advice), /Down: 50%/);
assert.match(text(html(el(LeagueAdvice, { lines: [], empty: 'NOTHING STANDS OUT' }))), /NOTHING STANDS OUT/);
assert.match(html(el(LeagueIcon, { src: null, name: 'Ahri' })), /role="img"[^>]*|aria-label="Ahri"/, 'a missing icon keeps its square, named');
assert.match(html(el(LeagueIcon, { src: 'https://x/a.png', name: 'Ahri', decorative: true })), /alt=""/, 'an icon with its name beside it is not read twice');

console.log('check-leaguebot-render: ok');
