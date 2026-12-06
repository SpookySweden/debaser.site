/*
 * LEAGUEBOT RESTYLE, push 6a (SPEC-leaguebot-restyle.md; the rules: SPEC-leaguebot-builds.md "The Deadlock-inspired
 * restyle", 1-13): STATS, REVIEW and IMPROVE drawn from recorded, renamed answers, in the stat display.
 *   npx tsc app/components/LeagueStats.tsx app/components/LeagueReview.tsx app/components/LeagueDamageSplit.tsx app/components/LeagueBests.tsx app/components/LeagueNumber.tsx app/lib/leaguebot/display/champion-family.ts --rootDir app --outDir Temp/leaguebot-restyle-out --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop --resolveJsonModule --strictNullChecks
 *   node Temp/check-leaguebot-restyle.cjs
 *
 * - the big numbers (STATS, REVIEW; LIVE shares the box): the change (+0.4 ▲ BETTER) sits in the value's own line,
 *   what it is set against under it
 * - STATS LATELY: the CHANGE column gives the signed difference with its arrow and word, or SAME
 * - a champion's thin edge in its family (MAGIC when Riot's rating leans to magic, else ATTACK): STATS CHAMPIONS rows and
 *   REVIEW's game header; the word is said for screen readers
 * - REVIEW YOUR BUILD: START, FINISHED ITEMS (item cards in buy order, each with its minute, cost and stat lines in their
 *   family ink and a family edge) and the parts bought on the way as small icons
 * - big numbers compact with the full one on pointing: REVIEW scoreboard damage
 * - the damage split's PHYSICAL and MAGIC numbers in the ATTACK and MAGIC inks, each beside its word
 * - IMPROVE's records: hairlines between rows and tabular numbers
 * - a family ink is never a fill (no bg-queue-*), and no broken numbers
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

const el = React.createElement;
const OUT = path.join(__dirname, 'leaguebot-restyle-out');
const root = path.join(__dirname, '..');
function stub(file, exports) {
  const resolved = require.resolve(file);
  require.cache[resolved] = { id: resolved, filename: resolved, loaded: true, exports: { __esModule: true, ...exports } };
}
try {
  stub(path.join(OUT, 'lib/supabase/client.js'), { getSupabaseBrowserClient: () => null, isSupabaseConfigured: false });
} catch {
  // not compiled in: nothing reaches Supabase here
}

const LeagueStats = require('./leaguebot-restyle-out/components/LeagueStats.js').default;
const Review = require('./leaguebot-restyle-out/components/LeagueReview.js');
const Split = require('./leaguebot-restyle-out/components/LeagueDamageSplit.js');
const Bests = require('./leaguebot-restyle-out/components/LeagueBests.js').default;
const { championFamily } = require('./leaguebot-restyle-out/lib/leaguebot/display/champion-family.js');

const fixtures = path.join(root, 'app/lib/leaguebot/fixtures');
const matches = JSON.parse(fs.readFileSync(path.join(fixtures, 'player-matches.json'), 'utf8'));
const review = JSON.parse(fs.readFileSync(path.join(fixtures, 'match-review-whole.json'), 'utf8'));
const html = (node) => renderToStaticMarkup(node);
const text = (markup) => markup.replace(/<!--.*?-->/g, '').replace(/<[^>]+>/g, ' ').replace(/&#x27;|&apos;/g, "'").replace(/\s+/g, ' ');
const ME = { name: review.me.name, tag: review.me.tag };
const profile = { riotId: ME, region: 'EUW', level: 619, iconId: 6621, ranks: [], lpFrom: 'OP.GG', lpHistory: [], pastSeasons: [] };

// Riot's data, cut down: every champion in the games (Ahri leans to magic), and each item bought in the recorded game;
// ids of 3000 and up are finished items with stand-in stats, the rest parts.
const champions = new Map();
for (const m of matches) champions.set(m.championId, { name: m.championId === 103 ? 'Ahri' : `Champ${m.championId}`, alias: 'X', icon: 'https://ddragon.leagueoflegends.com/x.png', leansAp: m.championId === 103 });
for (const p of review.players) if (!champions.has(p.championId)) champions.set(p.championId, { name: `Champ${p.championId}`, alias: 'X', icon: 'https://ddragon.leagueoflegends.com/x.png', leansAp: false });
champions.set(review.me.championId, { name: 'Mine', alias: 'X', icon: 'https://ddragon.leagueoflegends.com/x.png', leansAp: true });
const items = new Map();
for (const b of review.buys) {
  const finished = b.itemId >= 3000 && b.itemId < 7000;
  items.set(b.itemId, { name: `Item ${b.itemId}`, icon: 'https://ddragon.leagueoflegends.com/i.png', completed: finished, boots: false, consumable: b.itemId >= 2000 && b.itemId < 3000, gold: finished ? 3000 : 400, from: [], stats: finished ? { ap: 80, haste: 15 } : { ap: 20 }, shop: true });
}
const data = { patch: '16.22.1', champions, items, spells: new Map(), runes: new Map(), runePaths: [] };

const failures = [];
function check(ok, label) {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}`);
  if (!ok) failures.push(label);
}
const figuresOf = (markup) => [...markup.matchAll(/<div[^>]*data-figure="true"[^>]*>([\s\S]*?)<\/div>/g)].map((m) => m[1]);

// The family of a champion.
check(championFamily({ leansAp: true }) === 'magic' && championFamily({ leansAp: false }) === 'attack' && championFamily(undefined) === null, 'a champion leaning to magic is MAGIC, any other ATTACK, an unknown one none');

// STATS.
const stats = html(el(LeagueStats, { profile, matches, matchesSource: 'U.GG', data }));
const statFigures = figuresOf(stats);
check(statFigures.length === 4, `STATS: four big numbers (${statFigures.length})`);
check(
  statFigures.every((f) => /<dd[^>]*data-figure-value[^>]*>[^]*?data-figure-change[^]*?<\/dd>/.test(f)),
  'STATS: each big number carries its change in its own line (data-figure-change inside data-figure-value)',
);
check(statFigures.every((f) => /data-figure-change[^>]*>[^<]*(▲ BETTER|▼ WORSE|= SAME)/.test(f) || !/data-figure-change/.test(f)), 'STATS: the change is a sign and a word');
const latelyHtml = stats.slice(stats.indexOf('data-chunk="stats:lately"'), stats.indexOf('data-chunk="', stats.indexOf('data-chunk="stats:lately"') + 1));
const changes = [...latelyHtml.matchAll(/data-lately-change="true"[^>]*>([\s\S]*?)<\/td>/g)].map((m) => m[1].replace(/<!--.*?-->/g, '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim());
check(/data-lately-change="true"[^>]*>[^<]*<span aria-hidden="true">[▲▼]<\/span>/.test(latelyHtml), 'STATS LATELY: the arrow is for the eye only');
check(changes.length >= 3 && changes.every((c) => /^([+−-]\d[\d.,]*%? (▲ BETTER|▼ WORSE)|SAME)$/.test(c)), `STATS LATELY: every CHANGE is signed with its arrow and word (${changes.join(' | ')})`);
const champRows = stats.slice(stats.indexOf('data-chunk="stats:champions"'), stats.indexOf('data-chunk="stats:lanes"'));
check(/data-champion-family="magic"[^>]*class="[^"]*border-queue-next-ink/.test(champRows) || /class="[^"]*border-queue-next-ink[^"]*"[^>]*data-champion-family="magic"/.test(champRows), 'STATS CHAMPIONS: Ahri wears the MAGIC edge');
check(/data-champion-family="attack"/.test(champRows), 'STATS CHAMPIONS: a champion leaning to attack wears the ATTACK edge');
check(/sr-only[^>]*>[^<]*MAGIC/.test(champRows), 'STATS CHAMPIONS: the family is said in words for screen readers, not by colour alone');
// Follow-up R1206-01 (Luke 2026-12-06, "a for leaguebot magic / attack"): a quiet MAGIC or ATTACK word beside each name.
const champCells = [...champRows.matchAll(/<th scope="row" class="[^"]*" data-champion-family="(\w+)">([\s\S]*?)<\/th>/g)].map((m) => ({ family: m[1], inner: m[2] }));
check(
  champCells.length >= 2 && champCells.some((c) => c.family === 'magic') && champCells.some((c) => c.family === 'attack'),
  `STATS CHAMPIONS follow-up: both families are in the rows (${champCells.map((c) => c.family).join(', ')})`,
);
check(
  champCells.every((c) => new RegExp(`<span aria-hidden="true" data-champion-word="true" class="[^"]*text-label[^"]*text-ink-quiet[^"]*">${c.family.toUpperCase()}</span>`).test(c.inner)),
  'STATS CHAMPIONS follow-up: every row carries the quiet word (label size, quiet ink) matching its edge, for the eye only',
);
check(
  champCells.every((c) => c.inner.indexOf('data-champion-word') > c.inner.indexOf('class="truncate"') && c.inner.indexOf('class="truncate"') > -1),
  'STATS CHAMPIONS follow-up: the word comes after the name',
);

// REVIEW, an opened game.
const detail = html(el(Review.ReviewDetail, { review, data, usualOf: () => null, who: 'x', id: ME, matches, region: 'EUW', startedAt: 0 }));
check(/data-review-head[^>]*data-champion-family="magic"|data-champion-family="magic"[^>]*data-review-head/.test(detail), "REVIEW: the game's header wears its champion's family");
const revFigures = figuresOf(detail);
check(revFigures.length === 4 && revFigures.every((f) => /data-figure-value/.test(f)), `REVIEW: four big numbers, each with its value line (${revFigures.length})`);
const build = detail.slice(detail.indexOf('data-chunk="review:build"'), detail.indexOf('data-chunk="review:timeline"'));
check(/data-phase="START"/.test(build) && /data-phase="FINISHED ITEMS"/.test(build), 'REVIEW YOUR BUILD: START and FINISHED ITEMS phases');
const finished = build.slice(build.indexOf('data-phase="FINISHED ITEMS"'));
const cards = [...finished.matchAll(/<li[^>]*data-item-card="(\d+)"[^>]*>([\s\S]*?)<\/li>/g)];
const finishedBuys = review.buys.filter((b) => b.itemId >= 3000 && b.itemId < 7000).length;
check(cards.length === finishedBuys && cards.length > 0, `REVIEW YOUR BUILD: one item card per finished item bought (${cards.length} of ${finishedBuys})`);
check(cards.every((c) => /data-item-when[^>]*>\d+:\d\d/.test(c[2])), 'REVIEW YOUR BUILD: each card says the minute it was bought');
check(cards.every((c) => /3,000 GOLD/.test(text(c[2])) && /text-queue-next-ink/.test(c[2]) && /border-queue-next-ink/.test(c[0])), 'REVIEW YOUR BUILD: each card has its cost, its stat lines in the family ink and a family edge');
check(/data-phase="PARTS ON THE WAY"/.test(build) && !/data-item-card/.test(build.slice(build.indexOf('data-phase="PARTS ON THE WAY"'))), 'REVIEW YOUR BUILD: parts bought on the way stay small icons');
const scoreboard = detail.slice(detail.indexOf('id="lb-review-allies"'));
const damages = [...scoreboard.matchAll(/<span[^>]*title="([\d,]+) damage"[^>]*data-damage="true"[^>]*><span aria-hidden="true">([^<]+)<\/span><span class="sr-only">([\d,]+) damage<\/span>/g)];
check(damages.length >= 5 && damages.every(([, full, short, said]) => said === full && /^\d+(\.\d)?K$|^\d{1,3}$/.test(short) && Math.abs(Number(full.replace(/,/g, '')) / 1000 - parseFloat(short)) < 0.1), `REVIEW scoreboard: damage compact, the full number on pointing and to a screen reader (${damages.slice(0, 3).map((d) => `${d[2]}=${d[1]}`).join(', ')})`);
check(/data-champion-legend[^>]*>[^]*LEANS TO MAGIC[^]*LEANS TO ATTACK/.test(champRows), 'STATS CHAMPIONS: the edge is said in visible words under the table');

// The damage split.
const side = html(el(Split.SideSplit, { who: 'YOU', side: { total: 23456, physical: 4000, magic: 18000, true: 1456, turrets: 0, objectives: 0, taken: 0, mitigated: 0 } }));
check(/text-queue-played-ink[^>]*>[^<]*4,000<\/span> PHYSICAL/.test(side) && /text-queue-next-ink[^>]*>[^<]*18,000<\/span> MAGIC/.test(side), 'DAMAGE SPLIT: PHYSICAL in the ATTACK ink and MAGIC in the MAGIC ink, each beside its word');

// Follow-up R1206-01 (Luke 2026-12-06, "a for leaguebot damage split"): the bar's fills are plain and neutral; the family
// colour stays only on the numbers beside it (rule 2).
const barAt = side.indexOf('<div class="flex h-5');
const bar = side.slice(barAt, side.indexOf('<p', barAt));
const barParts = [...bar.matchAll(/<span class="([^"]*)" style="width:[^"]*">/g)].map((m) => m[1]);
check(barParts.length === 3 && barParts.every((c) => /\bbg-ink\/15\b/.test(c) && /\btext-ink\b/.test(c)), `DAMAGE SPLIT bar: every part is the plain neutral fill with the plain ink (${barParts.length} parts)`);
check(!/bg-(sun|ena|queue-|accent-ink)/.test(bar) && !/text-queue-|text-accent-ink/.test(bar), 'DAMAGE SPLIT bar: no family or old colour in the bar');
check(/PHYSICAL \d+%/.test(text(bar)) && /MAGIC \d+%/.test(text(bar)), 'DAMAGE SPLIT bar: the words and percents stay written in the parts');

// IMPROVE's records.
const bests = html(el(Bests, { games: matches, nameOf: (id) => champions.get(id)?.name ?? String(id), now: new Date(matches.reduce((a, m) => Math.max(a, m.at), 0) + 1000) }));
const rows = [...bests.matchAll(/<tr[^>]*data-best="[^"]+"[^>]*>/g)].map((m) => m[0]);
check(rows.length > 0 && rows.every((r) => /rule-pixel/.test(r)), `IMPROVE records: a hairline between rows (${rows.length})`);

// Floors.
const all = stats + detail + side + bests;
check(!/bg-queue-(played|next|now)-ink|bg-accent-ink/.test(all), 'a family ink is never a fill');
check(!/NaN|undefined|Infinity/.test(text(all)), 'no broken numbers');

if (failures.length) {
  console.error(`\n${failures.length} failed: ${failures.join(' ; ')}`);
  process.exit(1);
}
console.log('\nall restyle 6a checks pass');
