/*
 * LEAGUEBOT's WHAT CHANGED and PATCH NOTES (SPEC-leaguebot-builds.md, push 2), offline: a hand-made page in the shape of
 * Riot's notes page (its context paragraphs are placeholder words, so none of Riot's prose is kept here), small hand-made
 * Data Dragon entries for two versions, and the two recorded Ahri builds.
 *   npx tsc app/lib/leaguebot/builds/patch-notes.ts app/lib/leaguebot/builds/ugg-overview.ts --rootDir app --outDir Temp/leaguebot-notes-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --resolveJsonModule
 *   node Temp/check-leaguebot-notes.cjs
 *
 * A. the page: the article body found inside Next's page data; tags out, entities decoded; Riot's address per patch
 * B. only the Summoner's Rift sections are read (an ARAM line is not), each block placed on its champion, item or rune by
 *    name (Vel'Koz written with an entity still meets Data Dragon's "Vel'Koz"); a name nothing matches is kept, not lost
 * C. a line: stat, old, new; the new value is the bold part only (a sentence after it is not kept); a line with no arrow
 *    keeps its bold label and nothing else
 * D. the direction from the numbers: more damage a buff, a shorter cooldown a buff, a higher cost a nerf, mixed or no
 *    numbers CHANGED, a cooldown REFUND higher a buff
 * E. the files: a change Riot wrote up for the same ability, item or rune is not shown twice; others stay as NOT IN THE
 *    NOTES; only Summoner's Rift items; Riot's page missing leaves the files' changes and says so
 * F. a card's slice: the champion, the build's items and keystone; touched or not; the mock fixture has the file's shape
 * G. THE BUILD SHIFTED on the two recorded Ahri builds, and on a changed core and keystone
 * H. no prose: the placeholder paragraph's words are in no field of the notes
 */
const assert = require('node:assert/strict');
const path = require('node:path');

process.on('uncaughtException', (error) => {
  console.error(`AssertionError: ${String(error && error.message).split('\n')[0]}`);
  process.exit(1);
});

const out = path.join(__dirname, 'leaguebot-notes-out', 'lib/leaguebot');
const n = require(path.join(out, 'builds/patch-notes.js'));
const o = require(path.join(out, 'builds/ugg-overview.js'));
const fixtures = path.join(__dirname, '..', 'app/lib/leaguebot/fixtures/builds');
const ahriNow = o.buildOf(require(path.join(fixtures, 'ahri-16_23.json')), 'MID', 'emerald_plus');
const ahriBefore = o.buildOf(require(path.join(fixtures, 'ahri-16_22.json')), 'MID', 'emerald_plus');
const mockNotes = require(path.join(fixtures, 'notes-16_23.json'));

let passed = 0;
const ok = (what) => {
  passed += 1;
  console.log(`ok - ${what}`);
};

const PROSE = 'Placeholder words standing where Riot explains its reasons';
const block = (name, inner) => `<div class="patch-change-block white-stone accent-before"><div><h3 class="change-title" id="patch-x"><a href="#">${name}</a></h3><blockquote class="blockquote context"><p>${PROSE}.</p></blockquote><hr class="divider">${inner}</div></div>`;
const li = (stat, before, after, tail = '') => `<li><strong>${stat}</strong>: ${before} ⇒ <strong>${after}</strong>${tail}</li>`;
const BODY = [
  '<h2>Patch Highlights</h2><p>news</p>',
  '<h2>Champions</h2>',
  block('Ahri', `<h4 class="change-detail-title ability-title"><img src="x">Q - Orb of Deception</h4><ul>${li('Magic Damage', '40 / 65 / 90 (+45% AP)', '45 / 70 / 95 (+45% AP)', `. ${PROSE} again.`)}${li('Cooldown', '8', '7')}</ul><h4 class="change-detail-title">Base Stats</h4><ul>${li('Base Health', '590', '600')}</ul><h4 class="change-detail-title ability-title">R - Spirit Rush</h4><ul><li><strong>New Effect</strong>: ${PROSE} in a reworked line.</li></ul>`),
  block('Vel&#x27;Koz', `<h4 class="change-detail-title ability-title">W - Void Rift</h4><ul>${li('Mana Cost', '50', '60')}${li('Damage', '30 / 60', '25 / 70')}</ul>`),
  '<h2>Items</h2>',
  block('Lich Bane', `<h4 class="change-detail-title">Spellblade</h4><ul>${li('Cost', '2900', '3000')}</ul>`),
  block('An Item Nobody Sells', `<ul>${li('Cost', '100', '90')}</ul>`),
  '<h2>Runes</h2>',
  block('Electrocute', `<ul>${li('Cooldown Refund', '10%', '15%')}</ul>`),
  '<h2>Summoner Spells</h2>',
  block('Flash', `<ul>${li('Cooldown', '300', '290')}</ul>`),
  '<h2>ARAM: Mayhem</h2>',
  block('Ahri', `<ul>${li('Damage Dealt', '100%', '90%')}</ul>`),
].join('');
const PAGE = `<html><body>x<script id="__NEXT_DATA__" type="application/json">${JSON.stringify({ props: { pageProps: { page: { blades: [{}, {}, { richText: { body: BODY } }] } } } })}</script></body></html>`;

const champ = (key, name, armor, spells, passive = 'Gains 3 stacks') => ({ key: String(key), name, stats: { hp: 590, armor }, spells, passive: { name: 'P', description: passive } });
const spell = (name, cooldownBurn, tooltip) => ({ name, cooldownBurn, costBurn: '60', rangeBurn: '880', tooltip });
const CHAMPS_BEFORE = {
  Ahri: champ(103, 'Ahri', 21, [spell('Orb of Deception', '8', 'Deals {{ e1 }} damage over 40 units'), spell('Fox-Fire', '9', 'x'), spell('Charm', '12', 'x'), spell('Spirit Rush', '130', 'x')]),
  Velkoz: champ(161, "Vel'Koz", 22, [spell('Plasma Fission', '7', 'x'), spell('Void Rift', '19', 'x'), spell('Tectonic Disruption', '16', 'x'), spell('Ray', '120', 'x')]),
  Annie: champ(1, 'Annie', 19, [spell('Disintegrate', '4', 'x'), spell('Incinerate', '8', 'x'), spell('Molten Shield', '14', 'x'), spell('Summon: Tibbers', '120', 'x')], 'Stuns after 4 spells'),
};
const CHAMPS_NOW = {
  Ahri: champ(103, 'Ahri', 22, [spell('Orb of Deception', '7', 'Deals {{ e1 }} damage over 45 units'), spell('Fox-Fire', '9', 'x'), spell('Charm', '12', 'x'), spell('Spirit Rush', '130', 'x')]),
  Velkoz: champ(161, "Vel'Koz", 22, [spell('Plasma Fission', '7', 'x'), spell('Void Rift', '19', 'x'), spell('Tectonic Disruption', '16', 'x'), spell('Ray', '120', 'x')]),
  Annie: champ(1, 'Annie', 19, [spell('Disintegrate', '4', 'x'), spell('Incinerate', '8', 'x'), spell('Molten Shield', '13', 'x'), spell('Summon: Tibbers', '120', 'x')], 'Stuns after 3 spells'),
};
const item = (name, total, ap, description, rift = true) => ({ name, gold: { total }, stats: { FlatMagicDamageMod: ap }, description, maps: { 11: rift, 12: true } });
const ITEMS_BEFORE = { 3100: item('Lich Bane', 2900, 100, 'Spellblade 75% AP'), 3157: item("Zhonya's Hourglass", 3250, 105, 'Stasis 2.5 seconds 120 cooldown'), 223100: item('Lich Bane', 2900, 100, 'Arena copy'), 9999: item('Not On The Rift', 500, 10, 'x', false) };
const ITEMS_NOW = { 3100: item('Lich Bane', 3000, 100, 'Spellblade 80% AP'), 3157: item("Zhonya's Hourglass", 3250, 105, 'Stasis 2.5 seconds 110 cooldown'), 223100: item('Lich Bane', 3100, 100, 'Arena copy changed'), 9999: item('Not On The Rift', 400, 10, 'x', false) };
const runes = (electro, conq) => [{ id: 8100, slots: [{ runes: [{ id: 8112, name: 'Electrocute', longDesc: electro }] }] }, { id: 8000, slots: [{ runes: [{ id: 8010, name: 'Conqueror', longDesc: conq }] }] }];

const notesOf = (page) =>
  n.buildNotes({ ugg: '16_23', riot: '26.23', read: '2026-12-05T00:00:00.000Z', page, champions: { before: CHAMPS_BEFORE, now: CHAMPS_NOW }, items: { before: ITEMS_BEFORE, now: ITEMS_NOW }, runes: { before: runes('3 hits 10% refund', 'Stacks 12 times'), now: runes('3 hits 15% refund', 'Stacks 10 times') } });

// A. the page
{
  const body = n.riotBody(PAGE);
  assert.ok(body && body.startsWith('<h2>Patch Highlights'), 'the body is found inside the page data');
  assert.equal(n.riotBody('<html>no notes here</html>'), null, 'a page with no change blocks gives nothing');
  assert.equal(n.plainText('<strong>Vel&#x27;Koz</strong> &amp; <em>Kai&#39;Sa</em>&nbsp;now'), "Vel'Koz & Kai'Sa now");
  assert.equal(n.riotNotesUrl('26.23'), 'https://www.leagueoflegends.com/en-us/news/game-updates/league-of-legends-patch-26-23-notes/');
  assert.equal(n.riotNotesUrl('16_23'), null, "only Riot's own patch name makes an address");
  ok("A. the article body is found in the page data, entities decoded, Riot's address made from Riot's patch name only");
}

// B. the sections and the names
const parsed = n.parseRiotBody(n.riotBody(PAGE), { champions: new Map([['ahri', 103], ['velkoz', 161]]), items: new Map([['lichbane', 3100]]), runes: new Map([['electrocute', 8112]]) });
{
  assert.equal(parsed.champions.get(103).length, 4, "Ahri's four Summoner's Rift lines, the ARAM one left out");
  assert.ok(!parsed.champions.get(103).some((c) => c.stat === 'Damage Dealt'), 'the ARAM: Mayhem section is not read');
  assert.equal(parsed.champions.get(161).length, 2, "Vel'Koz, written with an entity, meets Data Dragon's name");
  assert.equal(parsed.items.get(3100)[0].part, 'Spellblade', "an item's section title is its part");
  assert.equal(parsed.runes.get(8112).length, 1, 'a rune is placed by its name');
  assert.deepEqual(parsed.unplaced.map((u) => u.name).sort(), ['An Item Nobody Sells', 'Flash'], 'what no name matches is kept, not lost');
  ok("B. only the Summoner's Rift sections, each block on its champion, item or rune by name; the rest kept as not placed");
}

// C. a line
{
  const q = parsed.champions.get(103)[0];
  assert.deepEqual([q.part, q.stat, q.before, q.after], ['Q - Orb of Deception', 'Magic Damage', '40 / 65 / 90 (+45% AP)', '45 / 70 / 95 (+45% AP)']);
  const rework = parsed.champions.get(103)[3];
  assert.deepEqual([rework.part, rework.stat, rework.before, rework.after, rework.way], ['R - Spirit Rush', 'New Effect', null, null, 'changed'], 'a line with no arrow keeps its label only');
  assert.equal(n.changeLine(q), 'Q - ORB OF DECEPTION: MAGIC DAMAGE 40 / 65 / 90 (+45% AP) → 45 / 70 / 95 (+45% AP)');
  assert.equal(n.changeLine(rework), 'R - SPIRIT RUSH: NEW EFFECT');
  ok('C. a line keeps stat, old and new (the bold new value only), and a line with no numbers keeps just its label');
}

// D. the direction
{
  const way = (stat, a, b) => n.wayOf(stat, a, b);
  assert.equal(way('Magic Damage', '40 / 65', '45 / 70'), 'buff');
  assert.equal(way('Cooldown', '8', '7'), 'buff', 'a shorter cooldown is a buff');
  assert.equal(way('Mana Cost', '50', '60'), 'nerf', 'a higher cost is a nerf');
  assert.equal(way('Cost', '2900', '3000'), 'nerf');
  assert.equal(way('Damage', '30 / 60', '25 / 70'), 'changed', 'numbers moving both ways are CHANGED');
  assert.equal(way('New Effect', null, null), 'changed');
  assert.equal(way('Reworked', 'old words', 'new words'), 'changed', 'no numbers is CHANGED, never a guess');
  assert.equal(way('Cooldown Refund', '10%', '15%'), 'buff', 'a bigger cooldown refund is a buff');
  assert.equal(way('Damage', '20 (+70% AD)', '20 (+60% AD)'), 'nerf', 'a smaller ratio with the same base is a nerf');
  assert.equal(way('Health', '1150 - 3500 (+50% AP)', '1275 - 4000 (+50% AP) (+150% bonus)'), 'buff', 'the numbers both sides have decide; an added one does not muddle it');
  assert.deepEqual(Object.keys(n.WAY_WORD).map((k) => n.WAY_WORD[k]), ['▲ BUFF', '▼ NERF', '◆ CHANGED'], 'the direction is a word, not only a colour');
  ok('D. the direction comes from the numbers: damage up, cooldown down, cost up, mixed, none, refund, ratio');
}

// E. the files, not shown twice
const notes = notesOf(PAGE);
{
  const ahri = notes.champions['103'];
  assert.ok(ahri.every((c) => c.from === 'riot'), "Ahri's file changes (base armor, Q's cooldown and text) are dropped: Riot wrote up BASE STATS and Q");
  const annie = notes.champions['1'];
  assert.ok(annie && annie.length === 2 && annie.every((c) => c.from === 'files'), "Annie, untouched by Riot's page, keeps her two file changes");
  assert.ok(annie.some((c) => c.part === 'E - Molten Shield' && c.stat === 'Cooldown' && c.before === '14' && c.after === '13' && c.way === 'buff'), "Annie's E cooldown from the files, a buff");
  assert.ok(annie.some((c) => c.part.startsWith('PASSIVE') && c.before === '4' && c.after === '3'), "Annie's passive's number from its text");
  assert.equal(notes.champions['161'].length, 2, "Vel'Koz has only Riot's lines (no file change)");
  assert.ok(notes.items['3100'].every((c) => c.from === 'riot') && notes.items['3100'].length === 1, "Lich Bane: Riot's cost line, its file changes not shown twice");
  assert.deepEqual(notes.items['3157'].map((c) => [c.from, c.stat, c.before, c.after, c.way]), [['files', 'Numbers in its text', '2.5 / 120', '2.5 / 110', 'changed']], "Zhonya's: a change only the files show, CHANGED (a number in a text has no known meaning, so no guessed direction)");
  assert.ok(annie.filter((c) => c.stat === 'Numbers in its text').every((c) => c.way === 'changed'), "Annie's passive text 4 → 3 is CHANGED, not a guessed NERF");
  assert.ok(!notes.items['223100'] && !notes.items['9999'], "Arena's copy and an item not on the Rift are left out");
  assert.ok(notes.runes['8112'].every((c) => c.from === 'riot') && notes.runes['8010'][0].from === 'files', 'runes the same way: Electrocute from Riot, Conqueror from the files');
  assert.equal(notes.page, 'read');
  const missing = notesOf(null);
  assert.equal(missing.page, 'missing', 'no page: said so');
  assert.ok(missing.champions['103'].every((c) => c.from === 'files') && missing.champions['103'].length === 3, "no page: Ahri's three file changes stand");
  assert.ok(n.isPatchNotes(notes) && n.isPatchNotes(missing), 'the file the script writes has the shape the route serves');
  assert.ok(!n.isPatchNotes({ ...notes, champions: null }) && !n.isPatchNotes({ ...notes, page: 'maybe' }) && !n.isPatchNotes(null), 'a wrong shape is refused');
  ok("E. a change Riot wrote up is not shown twice, the files' others stay, Rift items only, a missing page leaves the files' changes");
}

// F. a card's slice
{
  const card = n.notesFor(mockNotes, 103, ahriNow);
  assert.ok(n.isPatchNotes(mockNotes), "the mock fixture has the script's shape");
  assert.equal(card.champion.length, 4, "the card has Ahri's four lines");
  assert.deepEqual(card.items.map((i) => i.id), [3100, 3157], "the build's items with changes: Lich Bane (core) and Zhonya's (a later choice)");
  assert.deepEqual(card.runes.map((r) => r.id), [8112], 'its keystone');
  assert.equal(n.touched(card), true);
  const untouched = n.notesFor({ ...mockNotes, items: {}, runes: {} }, 266, ahriNow);
  assert.equal(untouched.champion.length, 0);
  assert.equal(n.touched(untouched), false, 'nothing for the champion or its build: not touched, so WHAT CHANGED stays folded');
  assert.equal(n.notesFor(null, 103, ahriNow), null, 'no notes read: null');
  const answer = n.withNotes({ kind: 'found', championId: 103, lane: 'MID', rank: 'emerald_plus', current: { ugg: '16_23', riot: '26.23', updated: null, build: ahriNow }, previous: null, open: 'current', thin: false }, mockNotes);
  assert.equal(answer.notes.champion.length, 4, 'the route adds the slice to a found build');
  assert.deepEqual(n.withNotes({ kind: 'none', why: 'not-read' }, mockNotes), { kind: 'none', why: 'not-read' }, 'and leaves "none" alone');
  // a thin patch: the card shows last patch's build, so WHAT CHANGED lists that build's items, not this patch's
  const only = (b, item) => ({ ...b, start: { ...b.start, items: [] }, core: { ...b.core, items: [item] }, later: [], runes: { ...b.runes, perks: [] } });
  const nowBuild = only(ahriNow, 9001);
  const lastBuild = only(ahriBefore, 9002);
  const both = n.withNotes({ kind: 'found', championId: 103, lane: 'JUNGLE', rank: 'platinum_plus', current: { ugg: '16_23', riot: '26.23', updated: null, build: nowBuild }, previous: { ugg: '16_22', riot: '26.22', updated: null, build: lastBuild }, open: 'previous', thin: true }, { ...mockNotes, items: { 9001: mockNotes.items['3100'], 9002: mockNotes.items['3100'] }, runes: {} });
  assert.deepEqual(both.notes.items.map((i) => i.id), [9001, 9002], "the route's slice covers both patches' builds, as the card can show either");
  assert.deepEqual(n.forBuild(both.notes, lastBuild).items.map((i) => i.id), [9002], "showing last patch's build: only its item is listed");
  assert.deepEqual(n.forBuild(both.notes, nowBuild).items.map((i) => i.id), [9001], "switched to this patch's: only this one's");
  assert.equal(n.forBuild(null, lastBuild), null);
  ok("F. a card gets the champion's, its build's items' and its keystone's changes; touched or not; the mock has the file's shape");
}

// G. THE BUILD SHIFTED
{
  const names = { item: (id) => `item${id}`, rune: (id) => `rune${id}`, path: (id) => `path${id}`, spell: (id) => `spell${id}` };
  const lines = n.buildShift(ahriNow, ahriBefore, names);
  assert.deepEqual(lines, ['4TH ITEM: ITEM3089 → ITEM3157', 'WIN RATE ' + ((ahriBefore.wins / ahriBefore.games) * 100).toFixed(1) + '% → ' + ((ahriNow.wins / ahriNow.games) * 100).toFixed(1) + '%'], 'same core (its share moved under 5 points): the 4th item and the win rate');
  const moved = { ...ahriNow, core: { ...ahriNow.core, items: [3118, 3020, 4645] }, runes: { ...ahriNow.runes, perks: [8128, ...ahriNow.runes.perks.slice(1)] } };
  const more = n.buildShift(moved, ahriBefore, names);
  assert.equal(more[0], 'CORE: ITEM3118, ITEM3020, ITEM3100 → ITEM3118, ITEM3020, ITEM4645');
  assert.ok(more[1].startsWith('NEW IN THE CORE: ITEM4645 ('), 'a new item in the core is named');
  assert.ok(more.includes('KEYSTONE: RUNE8128 OVERTOOK RUNE8112'));
  const share = { ...ahriNow, core: { ...ahriNow.core, games: Math.round(ahriNow.games * 0.2) } };
  assert.ok(n.buildShift(share, ahriBefore, names)[0].startsWith('CORE ITEM3118, ITEM3020, ITEM3100: 7.8% → 20.0% OF GAMES'), 'the same core moving 5 points or more says so');
  assert.deepEqual(n.buildShift(ahriNow, null, names), [], 'no build last patch: nothing to compare');
  ok('G. THE BUILD SHIFTED: the 4th item and win rate on the recorded builds; a changed core, a new item, a keystone, a share');
}

// H. no prose
{
  const all = JSON.stringify([notes, notesOf(null)]);
  assert.ok(!all.includes('Placeholder words') && !all.includes('reasons'), "none of the page's paragraphs reaches the notes");
  ok("H. no prose: the page's paragraphs and the sentences after a value are in no field");
}

console.log(`${passed}/8 passed`);
