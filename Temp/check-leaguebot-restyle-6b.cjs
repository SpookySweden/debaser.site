/*
 * LEAGUEBOT RESTYLE, push 6b (SPEC-leaguebot-restyle.md; the rules: SPEC-leaguebot-builds.md "The Deadlock-inspired
 * restyle", 1-13): TIME and BUILD in the stat display, offline, against a small made-up shop in Data Dragon's shape.
 *   npx tsc app/components/LeagueBuild.tsx app/components/LeagueTime.tsx app/components/LeagueItemCard.tsx app/lib/leaguebot/static-data.ts app/lib/leaguebot/display/panel-family.ts --rootDir app --outDir Temp/leaguebot-restyle-6b-out --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop --resolveJsonModule --strictNullChecks
 *   node Temp/check-leaguebot-restyle-6b.cjs
 *
 * - the stat panel (TIME's STATS and BUILD's planner): each number in its family's ink, beside its word
 * - TIME's big numbers: the change since a pinned minute sits in the value's own line, with its arrow (none for K / D)
 * - an item card can carry one quiet line (TIME's ITEMS: in how many games, + NEW)
 * - BUILD's planner places and FIND AN ITEM results: a thin edge in the item's main family; an empty place a clear edge of
 *   the same width, so adding an item moves nothing; the gold quiet beside the name
 * - BUILD's SIDE BY SIDE: hairlines, A and B in the stat's ink, the change still a sign and a word
 * - BUILD's WORTH: hairlines, each amount in its family's ink
 * - a family ink is never a fill, and no broken numbers
 */
const path = require('node:path');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

const el = React.createElement;
const OUT = path.join(__dirname, 'leaguebot-restyle-6b-out');
function stub(file, exports) {
  try {
    const resolved = require.resolve(file);
    require.cache[resolved] = { id: resolved, filename: resolved, loaded: true, exports: { __esModule: true, ...exports } };
  } catch {
    // not compiled in: nothing reaches it here
  }
}
stub(path.join(OUT, 'lib/supabase/client.js'), { getSupabaseBrowserClient: () => null, isSupabaseConfigured: false });

const LeagueBuild = require(path.join(OUT, 'components/LeagueBuild.js')).default;
const Time = require(path.join(OUT, 'components/LeagueTime.js'));
const LeagueItemCard = require(path.join(OUT, 'components/LeagueItemCard.js')).default;
const { buildStaticData } = require(path.join(OUT, 'lib/leaguebot/static-data.js'));
const { panelFamily } = require(path.join(OUT, 'lib/leaguebot/display/panel-family.js'));

// The made-up shop (the same shape check-leaguebot-20-build uses).
const stats = (...lines) => `<mainText><stats>${lines.map(([n, word]) => `<attention>${n}</attention> ${word}`).join('<br>')}</stats><br><passive>Something</passive> it does.</mainText>`;
const item = (name, total, lines, over = {}) => ({ name, description: stats(...lines), image: { full: `${name}.png` }, gold: { total, purchasable: true }, tags: [], maps: { 11: true, 12: true }, ...over });
const ITEMS = {
  1001: item('Boots', 300, [[25, 'Move Speed']], { tags: ['Boots'], into: ['3006'] }),
  1028: item('Ruby Crystal', 400, [[150, 'Health']], { into: ['3000'] }),
  1036: item('Long Sword', 350, [[10, 'Attack Damage']], { into: ['1038'] }),
  1038: item('B. F. Sword', 1300, [[40, 'Attack Damage']], { into: ['3000'] }),
  1042: item('Dagger', 250, [['10%', 'Attack Speed']], { into: ['3006'] }),
  1052: item('Amplifying Tome', 400, [[20, 'Ability Power']], { into: ['3001'] }),
  3000: item('Big Blade', 3000, [[60, 'Attack Damage'], [300, 'Health'], [18, 'Lethality']], { from: ['1038', '1028'] }),
  3001: item('Wand', 2600, [[80, 'Ability Power'], [20, 'Ability Haste']], { from: ['1052'] }),
  3006: item('Greaves', 1100, [['25%', 'Attack Speed'], [45, 'Move Speed']], { tags: ['Boots'], from: ['1001', '1042'] }),
};
const CHAMPION = { data: { Testa: { key: '1', id: 'Testa', name: 'Testa', image: { full: 'Testa.png' }, partype: 'Mana', stats: { hp: 600, hpperlevel: 100, mp: 400, mpperlevel: 25, movespeed: 330, armor: 20, armorperlevel: 4, spellblock: 30, spellblockperlevel: 2, attackdamage: 50, attackdamageperlevel: 3, attackspeed: 0.6, attackspeedperlevel: 2 } } } };
const data = buildStaticData('16.23.1', CHAMPION, { data: ITEMS }, { data: {} }, []);
const text = (markup) => markup.replace(/<!--.*?-->/g, '').replace(/<[^>]+>/g, ' ').replace(/&#x27;|&apos;/g, "'").replace(/\s+/g, ' ');

const failures = [];
function check(ok, label) {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}`);
  if (!ok) failures.push(label);
}
const INK = { attack: 'text-queue-played-ink', magic: 'text-queue-next-ink', defence: 'text-queue-now-ink', utility: 'text-accent-ink' };
const EDGE = { attack: 'border-queue-played-ink', magic: 'border-queue-next-ink', defence: 'border-queue-now-ink', utility: 'border-accent-ink' };
const panelCells = (markup) => [...markup.matchAll(/<dd class="([^"]*)" data-panel-family="(\w+)"/g)].map((m) => ({ cls: m[1], family: m[2] }));

check(panelFamily('ad') === 'attack' && panelFamily('ap') === 'magic' && panelFamily('hp') === 'defence' && panelFamily('haste') === 'utility' && panelFamily('nonsense') === null, 'the panel keys in their families');

// --- TIME ---
const pair = (me, them) => ({ me, them });
const moment = (minute, gold) => ({ minute, going: 5, total: 5, level: pair(minute / 2, minute / 2), gold: pair(gold, gold - 300), cs: pair(minute * 7, minute * 6), kills: 1.4, deaths: 0.8, items: [{ id: 3000, games: 4 }], next: null, skills: ['Q', 'W', 'E'] });
const big = renderToStaticMarkup(el(Time.BigNumbers, { moment: moment(20, 7400), pinned: moment(10, 3600), usual: null }));
const valueLines = [...big.matchAll(/<dd class="flex[^"]*">([\s\S]*?)<\/dd>/g)].map((m) => m[1]);
check(valueLines.length === 4 && valueLines.every((v) => /data-time-change/.test(v)), `TIME big numbers: each change in its value's own line (${valueLines.length})`);
const changes = [...big.matchAll(/data-time-change="true">([\s\S]*?)<\/span><\/span><\/dd>/g)].map((m) => text(m[1]).trim());
check(changes.length === 4 && /^\+3,800 ▲ SINCE 10$/.test(changes[1]) && changes.every((c) => /SINCE 10$/.test(c)) && !/[▲▼]/.test(changes[3]), `TIME big numbers: the change has its arrow and SINCE, K / D none (${changes.join(' | ')})`);
check(/data-time-change="true">[^<]*<span aria-hidden="true">(\u00a0|&nbsp;)[▲▼]<\/span>/.test(big), 'TIME big numbers: the arrow is for the eye only, kept to its number');
const statsChunk = renderToStaticMarkup(el(Time.StatsChunk, { moment: moment(20, 7400), open: true, onFlip: () => {}, data, champion: 1, minute: 20, games: 5, pages: [], runes: { page: null, on: false, steps: {} }, onRunes: () => {} }));
const timeCells = panelCells(statsChunk);
check(timeCells.length >= 8 && timeCells.every((c) => c.cls.includes(INK[c.family])), `TIME STATS: ${timeCells.length} numbers, each in its family's ink`);
const card = renderToStaticMarkup(el('ul', null, el(LeagueItemCard, { id: 3000, data, note: 'IN 4 OF 5 GAMES' })));
check(/data-item-note[^>]*>IN 4 OF 5 GAMES</.test(card) && /border-queue-played-ink/.test(card), 'an item card carries its quiet line (in how many games) and its family edge');

// --- BUILD ---
const shelf = () => {
  const held = new Map();
  return { held, getItem: (key) => (held.has(key) ? held.get(key) : null), setItem: (key, value) => held.set(key, value) };
};
const game = { id: 'g1', version: '16_23', at: 1, durationSec: 1800, win: true, championId: 1, lane: 'MID', kills: 1, deaths: 1, assists: 1, cs: 100, gold: 9000, damage: 9000, vision: 10, killParticipation: 50, items: [3000, 3006], spells: [4, 14], runes: [], primaryStyle: null, subStyle: null, team: 100, players: [] };
const held = shelf();
held.held.set('debaser.leaguebot.build.draft.v1', JSON.stringify({ name: 'POKE', championId: 1, level: 18, items: [3000, 3001] }));
held.held.set('debaser.leaguebot.builds.v1', JSON.stringify([{ name: 'Tank', championId: 1, level: 18, items: [1028] }]));
globalThis.window = { localStorage: held };
let kept;
try {
  kept = renderToStaticMarkup(el(LeagueBuild, { who: 'euw:MOCK#TEST', id: { gameName: 'MOCK', tagLine: 'TEST' }, region: 'euw', matches: [game], data }));
} finally {
  delete globalThis.window;
}
const full = [...kept.matchAll(/<li class="([^"]*)" data-build-slot="full" data-build-item="(\d+)"/g)].map((m) => ({ cls: m[1], id: m[2] }));
check(full.length === 2 && full[0].cls.includes(`border-l-thick`) && full[0].cls.includes(EDGE.attack) && full[1].cls.includes(EDGE.magic), `PLANNER: each place wears its item's family edge (${full.map((f) => f.id).join(', ')})`);
const empty = [...kept.matchAll(/<li class="([^"]*)" data-build-slot="empty"/g)].map((m) => m[1]);
check(empty.length === 4 && empty.every((c) => /border-l-thick/.test(c) && /border-transparent/.test(c)), 'PLANNER: an empty place has a clear edge of the same width');
check(/BIG BLADE <span class="tabular-nums text-ink-quiet">· 3,000<\/span>/.test(kept), "PLANNER: the item's gold quiet and tabular beside its name");
const buildCells = panelCells(kept.slice(kept.indexOf('data-build-panel')));
check(buildCells.length >= 8 && buildCells.every((c) => c.cls.includes(INK[c.family])) && new Set(buildCells.map((c) => c.family)).size === 4, `PLANNER panel: ${buildCells.length} numbers in their family inks, all four families`);
const results = [...kept.matchAll(/<li class="([^"]*)" data-build-result="(\d+)"/g)].map((m) => m[1]);
check(results.length > 0 && results.every((c) => /border-l-thick/.test(c)), `FIND AN ITEM: every result has an edge (${results.length})`);
const versus = [...kept.matchAll(/<tr class="([^"]*)" data-build-versus-row="(\w+)">([\s\S]*?)<\/tr>/g)];
check(versus.length > 0 && versus.every((r) => r[1].includes('rule-pixel')), `SIDE BY SIDE: a hairline between rows (${versus.length})`);
const adRow = versus.find((r) => r[2] === 'ad');
check(!!adRow && (adRow[3].match(new RegExp(INK.attack, 'g')) || []).length === 2 && /▼ \d+ LESS|▲ \d+ MORE|= SAME/.test(text(adRow[3])), 'SIDE BY SIDE: A and B in the stat\'s ink, the change a sign and a word');
const worth = [...kept.matchAll(/<li class="([^"]*)" data-build-worth-part="(\w+)">([\s\S]*?)<\/li>/g)];
check(worth.length >= 2 && worth.every((w) => w[1].includes('rule-pixel') && /font-strong text-queue-(played|now|next)-ink|font-strong text-accent-ink/.test(w[3])), `WORTH: hairlines, each amount in its family ink (${worth.length})`);

// Floors.
const all = big + statsChunk + card + kept;
check(!/bg-queue-(played|next|now)-ink|bg-accent-ink/.test(all), 'a family ink is never a fill');
check(!/NaN|undefined|Infinity/.test(text(all)), 'no broken numbers');

if (failures.length) {
  console.error(`\n${failures.length} failed`);
  process.exit(1);
}
console.log('\nall restyle 6b checks pass');
