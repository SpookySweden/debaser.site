/*
 * LEAGUEBOT RESTYLE, push 6c (SPEC-leaguebot-restyle.md; the rules: SPEC-leaguebot-builds.md "The Deadlock-inspired
 * restyle", 1-13): LIVE and its champion panel, drawn from the recorded live game.
 *   npx tsc app/components/LeagueLive.tsx app/components/LeagueChampion.tsx app/components/LeagueItemCard.tsx --rootDir app --outDir Temp/leaguebot-restyle-6c-out --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop --resolveJsonModule --strictNullChecks
 *   node Temp/check-leaguebot-restyle-6c.cjs
 *
 * - LIVE's team tables: each champion cell wears a thin edge in its champion's family (Riot's rating), the family said
 *   for screen readers; ON THIS CHAMPION names WIN beside its percent and the games apart (rule 10)
 * - the champion panel: its head wears the champion's family edge and says LEANS TO ... in words
 * - a labelled row of item cards (the piece LIVE's CORE, THEIR BUILD's ITEMS and USUAL use; their wiring needs the async
 *   guide and games, so the drive's step 7 proves it): each a card with its cost, stat lines in
 *   their family ink, an edge, and its quiet line
 * - a family ink is never a fill, and no broken numbers
 */
const fs = require('node:fs');
const path = require('node:path');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

const el = React.createElement;
const OUT = path.join(__dirname, 'leaguebot-restyle-6c-out');
const root = path.join(__dirname, '..');
function stub(file, exports) {
  try {
    const resolved = require.resolve(file);
    require.cache[resolved] = { id: resolved, filename: resolved, loaded: true, exports: { __esModule: true, ...exports } };
  } catch {
    // not compiled in: nothing reaches it here
  }
}
stub(path.join(OUT, 'lib/supabase/client.js'), { getSupabaseBrowserClient: () => null, isSupabaseConfigured: false });

const Live = require(path.join(OUT, 'components/LeagueLive.js'));
const LeagueChampion = require(path.join(OUT, 'components/LeagueChampion.js')).default;
const { ItemCardRow } = require(path.join(OUT, 'components/LeagueItemCard.js'));

const game = JSON.parse(fs.readFileSync(path.join(root, 'app/lib/leaguebot/fixtures/live-game.json'), 'utf8'));
const guide = JSON.parse(fs.readFileSync(path.join(root, 'app/lib/leaguebot/fixtures/matchup-guide.json'), 'utf8'));
const text = (markup) => markup.replace(/<!--.*?-->/g, '').replace(/<[^>]+>/g, ' ').replace(/&#x27;|&apos;/g, "'").replace(/\s+/g, ' ');

// Riot's data, cut down: the game's champions (the first of each team leans to magic), the guide's items.
const champions = new Map();
const magic = new Set([game.players[0].championId, game.players[5].championId]);
for (const p of game.players) champions.set(p.championId, { name: `Champ${p.championId}`, alias: 'X', icon: 'https://ddragon.leagueoflegends.com/x.png', leansAp: magic.has(p.championId) });
const items = new Map();
for (const id of [...guide.core, ...(guide.boots ? [guide.boots] : []), ...guide.starter]) items.set(id, { name: `Item ${id}`, icon: 'https://ddragon.leagueoflegends.com/i.png', completed: true, boots: false, consumable: false, gold: 3100, from: [], stats: { ad: 55, armorPenPct: 30 }, shop: true });
const data = { patch: '16.22.1', champions, items, spells: new Map(), runes: new Map(), runePaths: [] };

const failures = [];
function check(ok, label) {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}`);
  if (!ok) failures.push(label);
}

// LIVE's tables.
const allies = game.players.filter((p) => p.team === 100);
const team = renderToStaticMarkup(el(Live.Team, { title: 'YOUR TEAM', id: 'lb-allies', players: allies, me: allies[0], data, picked: null, onPick: () => {} }));
const cells = [...team.matchAll(/<th scope="row" class="([^"]*)" data-champion-family="(\w+)">([\s\S]*?)<\/th>/g)].map((m) => ({ cls: m[1], family: m[2], inner: m[3] }));
check(cells.length === allies.length && cells[0].family === 'magic' && cells.slice(1).every((c) => c.family === 'attack'), `LIVE: every champion cell in its family (${cells.map((c) => c.family).join(', ')})`);
check(cells.length === allies.length && cells.every((c) => /border-l-thick/.test(c.cls) && c.cls.includes(c.family === 'magic' ? 'border-queue-next-ink' : 'border-queue-played-ink')), 'LIVE: each wears a thin edge in its family ink');
check(cells.length === allies.length && cells.every((c) => new RegExp(`sr-only">LEANS TO ${c.family.toUpperCase()}`).test(c.inner)), 'LIVE: the family is said in words for screen readers');
// Follow-up R1206-01 (Luke 2026-12-06, "a for leaguebot magic / attack"): a quiet word beside each champion's name.
check(
  cells.length === allies.length &&
    cells.every((c) => new RegExp(`</button><span aria-hidden="true" data-champion-word="true" class="[^"]*text-label[^"]*text-ink-quiet[^"]*">${c.family.toUpperCase()}</span>`).test(c.inner)),
  'LIVE follow-up: each champion carries the quiet word (label size, quiet ink) matching its edge, after the name, for the eye only',
);
const records = allies.filter((p) => p.championGames > 0).map((p) => `${Math.round(((p.championWins ?? 0) / p.championGames) * 100)}% WIN · ${p.championGames} GAMES`);
check(records.length > 0 && records.every((r) => text(team).includes(r)), `LIVE: ON THIS CHAMPION names WIN and the games apart (${records[0]})`);

// The champion panel's head.
const panel = renderToStaticMarkup(el(LeagueChampion, { picked: game.players[5], me: allies[0], game, region: 'EUW', data }));
check(/data-champion-head[^>]*data-champion-family="magic"/.test(panel) && /data-champion-head="true"/.test(panel) && /class="[^"]*border-queue-next-ink[^"]*" data-champion-head/.test(panel), "the champion panel: its head wears the champion's family edge");
check(/LEANS TO MAGIC \(RIOT'S RATING\)/.test(text(panel)), 'the champion panel: the family in words');

// A row of item cards (CORE; THEIR BUILD's ITEMS and USUAL).
const core = [...guide.core, ...(guide.boots ? [guide.boots] : [])];
const row = renderToStaticMarkup(el(ItemCardRow, { label: 'CORE', items: core.map((id, at) => ({ id, note: at === 0 ? 'IN 3 OF 5 GAMES' : undefined })), data }));
const cards = [...row.matchAll(/<li[^>]*data-item-card="(\d+)"[^>]*>([\s\S]*?)<\/li>/g)];
check(/data-item-card-row="CORE"/.test(row) && /w-16 shrink-0[^>]*>CORE</.test(row), 'a card row keeps the icon rows\' label column');
check(cards.length === core.length && cards.every((c) => /3,100 GOLD/.test(text(c[2])) && /text-queue-played-ink/.test(c[2]) && /border-queue-played-ink/.test(c[0])), `each of the ${cards.length} cards: its cost, stat lines in their ink, its family edge`);
check(/data-item-note[^>]*>IN 3 OF 5 GAMES</.test(cards[0]?.[2] ?? '') && !/data-item-note/.test(cards[1]?.[2] ?? ''), 'a card carries its quiet line only when given one');

// Floors.
const all = team + panel + row;
check(!/bg-queue-(played|next|now)-ink|bg-accent-ink/.test(all), 'a family ink is never a fill');
check(!/NaN|undefined|Infinity/.test(text(all)), 'no broken numbers');

if (failures.length) {
  console.error(`\n${failures.length} failed: ${failures.join(' ; ')}`);
  process.exit(1);
}
console.log('\nall restyle 6c checks pass');
