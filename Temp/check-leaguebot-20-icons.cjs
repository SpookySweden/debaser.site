/*
 * LEAGUEBOT's stat icons (SPEC-leaguebot-20.md, push 0; Luke, 2026-12-01: "it needs to add icons to the stats"), offline.
 * Nothing here asks the network: whether each address answers is asked once before a push by
 * `node scripts/drive-leaguebot-20.cjs --icons-live`, never by the suite.
 *   npx tsc app/lib/leaguebot/stat-icons.ts app/components/LeagueStat.tsx app/components/LeagueChunks.tsx --rootDir app --outDir Temp/leaguebot-20-icons-out --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop --resolveJsonModule
 *   node Temp/check-leaguebot-20-icons.cjs
 *
 * - the table: every icon is one of Riot's own files on Community Dragon, in one of the four folders the SPEC names;
 *   nothing is the site's own file, nothing comes from another host
 * - every stat word in the SPEC's table takes the icon the SPEC says (by hand, below), in any letter case, with a
 *   bracketed aside dropped (`Rift Herald (leaves at 19:45)`) and as `GOLD AT 10:00`
 * - every word the table knows is one written out here by hand with its icon: none slips in unlisted
 * - a stat Riot has no icon for takes none: its word alone. The account's LEVEL 619 in the header is not the champion's
 *   level and takes none
 * - on screen the word is always printed, outside the picture, so it stays whatever the picture does; the picture is
 *   decoration (empty alt text, hidden from screen readers) and nothing about it can take the keyboard; a pale icon
 *   sits on the black chip, the few Riot drew dark on the white one
 * - the big numbers (`Figures`) draw the icon for a word that has one and only the word for one that has none
 * (That a picture which fails to load leaves its space and moves nothing needs a browser: scripts/drive-leaguebot-20.cjs.)
 */
const assert = require('node:assert/strict');
const path = require('node:path');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

// The runner prints one line for a failing check: make it the reason, not the first line of the stack.
process.on('uncaughtException', (error) => {
  console.error(`AssertionError: ${String(error && error.message).split('\n')[0]}`);
  process.exit(1);
});

const OUT = path.join(__dirname, 'leaguebot-20-icons-out');
const { STAT_ICONS, STAT_ICON_WORDS, NO_STAT_ICON, DARK_STAT_ICONS, statIconKey, statIconUrl, statIconIsDark } = require(path.join(OUT, 'lib/leaguebot/stat-icons.js'));
const StatLabel = require(path.join(OUT, 'components/LeagueStat.js')).default;
const { StatIcon } = require(path.join(OUT, 'components/LeagueStat.js'));
const { Figures } = require(path.join(OUT, 'components/LeagueChunks.js'));

const el = React.createElement;
const html = (node) => renderToStaticMarkup(node);
const text = (markup) => markup.replace(/<!--.*?-->/g, '').replace(/<[^>]+>/g, '');

// 1. The table: Riot's own files, straight from Community Dragon, in the folders the SPEC names.
const FOLDERS = [
  '/latest/plugins/rcp-be-lol-game-data/global/default/assets/ux/fonts/texticons/lol/statsicon/',
  '/latest/plugins/rcp-fe-lol-postgame/global/default/',
  '/latest/plugins/rcp-fe-lol-match-history/global/default/',
  '/latest/game/assets/ux/minimap/icons/',
];
const urls = Object.entries(STAT_ICONS);
assert.equal(urls.length, 29, 'twenty-nine icons, as the SPEC lists');
for (const [key, address] of urls) {
  const url = new URL(address);
  assert.equal(url.protocol, 'https:', `${key}: https`);
  assert.equal(url.host, 'raw.communitydragon.org', `${key}: Community Dragon and nowhere else`);
  const folder = FOLDERS.find((f) => url.pathname.startsWith(f));
  assert.ok(folder, `${key}: in one of the four folders (${url.pathname})`);
  assert.match(url.pathname.slice(folder.length), /^[a-z0-9_-]+\.(png|svg)$/, `${key}: one file, a png or an svg, no folders below`);
  assert.equal(url.search + url.hash, '', `${key}: nothing after the file name`);
}
assert.equal(new Set(urls.map(([, address]) => address)).size, urls.length, 'no icon is listed twice');

// 2. The SPEC's table, by hand: the word as LEAGUEBOT prints it, and the file it takes.
const SPEC = {
  'ATTACK DAMAGE': 'statsicon/scalead.png',
  'ABILITY POWER': 'statsicon/scaleap.png',
  HEALTH: 'statsicon/scalehealth.png',
  ARMOUR: 'statsicon/scalearmor.png',
  'MAGIC RESIST': 'statsicon/scalemr.png',
  'ATTACK SPEED': 'statsicon/scaleas.png',
  'MOVE SPEED': 'statsicon/scalems.png',
  'ABILITY HASTE': 'statsicon/scaleah.png',
  MANA: 'statsicon/scalemana.png',
  'CRIT CHANCE': 'statsicon/scalecrit.png',
  LETHALITY: 'statsicon/scaleapen.png',
  'ARMOUR PEN': 'statsicon/scaleapen.png',
  'MAGIC PEN': 'statsicon/scalempen.png',
  LEVEL: 'statsicon/scalelevel.png',
  COOLDOWN: 'statsicon/scalecooldown.png',
  RANGE: 'statsicon/scalerange.png',
  GOLD: 'rcp-fe-lol-postgame/global/default/scoreboard-coins-icon.svg',
  'GOLD/MIN': 'rcp-fe-lol-postgame/global/default/scoreboard-coins-icon.svg',
  KDA: 'rcp-fe-lol-postgame/global/default/scoreboard-kda-icon.svg',
  'K/D/A': 'rcp-fe-lol-postgame/global/default/scoreboard-kda-icon.svg',
  'K / D': 'rcp-fe-lol-postgame/global/default/scoreboard-kda-icon.svg',
  CS: 'rcp-fe-lol-postgame/global/default/scoreboard-stat-switcher-minions-slain.svg',
  'CS/MIN': 'rcp-fe-lol-postgame/global/default/scoreboard-stat-switcher-minions-slain.svg',
  'CS A MINUTE': 'rcp-fe-lol-postgame/global/default/scoreboard-stat-switcher-minions-slain.svg',
  DAMAGE: 'rcp-fe-lol-postgame/global/default/scoreboard-sword-icon.svg',
  'DAMAGE A MINUTE': 'rcp-fe-lol-postgame/global/default/scoreboard-sword-icon.svg',
  'DAMAGE TAKEN': 'rcp-fe-lol-postgame/global/default/scoreboard-stat-switcher-shield.svg',
  'VISION/MIN': 'rcp-fe-lol-postgame/global/default/scoreboard-stat-switcher-eye.svg',
  'VISION A MINUTE': 'rcp-fe-lol-postgame/global/default/scoreboard-stat-switcher-eye.svg',
  'MIN A GAME': 'rcp-fe-lol-postgame/global/default/clock-icon.svg',
  'GAME CLOCK': 'rcp-fe-lol-postgame/global/default/clock-icon.svg',
  KILLS: 'rcp-fe-lol-match-history/global/default/kills.png',
  TOWERS: 'rcp-fe-lol-match-history/global/default/tower-100.png',
  TOWER: 'rcp-fe-lol-match-history/global/default/tower-100.png',
  DRAGONS: 'rcp-fe-lol-match-history/global/default/dragon-100.png',
  DRAGON: 'rcp-fe-lol-match-history/global/default/dragon-100.png',
  BARONS: 'rcp-fe-lol-match-history/global/default/baron-100.png',
  BARON: 'rcp-fe-lol-match-history/global/default/baron-100.png',
  'RIFT HERALD': 'rcp-fe-lol-match-history/global/default/herald-100.png',
  'VOID GRUBS': 'game/assets/ux/minimap/icons/grub.png',
  INHIBITORS: 'rcp-fe-lol-match-history/global/default/inhibitor-100.png',
};
for (const [word, file] of Object.entries(SPEC)) {
  const got = statIconUrl(word);
  assert.ok(got && got.endsWith(`/${file}`), `${word} takes ${file} (got ${got})`);
  assert.equal(statIconUrl(word.toLowerCase()), got, `${word}: the same in small letters`);
}
// Other spellings the table knows, by hand, each with its icon.
const ALSO = {
  'GOLD A MINUTE': 'gold',
  VISION: 'vision',
  'FIRST DRAGON': 'dragon',
  'BARON NASHOR': 'baron',
  INHIBITOR: 'inhibitor',
  'GAME MINUTE': 'clock',
};
for (const [word, key] of Object.entries(ALSO)) assert.equal(statIconKey(word), key, `${word} takes the ${key} icon`);
// Every word in the table is written out above, in one list or the other: none slipped in unlisted.
for (const word of STAT_ICON_WORDS) assert.ok(word in SPEC || word in ALSO, `${word} is in the table but not written out in this check`);
assert.equal(STAT_ICON_WORDS.length, Object.keys(SPEC).length + Object.keys(ALSO).length, 'and every word written out here is in the table');

// The words as the tabs really print them.
const AS_PRINTED = {
  'GOLD AT 10:00': 'gold',
  'GOLD AT 14': 'gold',
  'CS AT 15': 'cs',
  'LEVEL AT 12': 'level',
  'Gold a minute': 'gold',
  'Vision a minute': 'vision',
  'Attack damage': 'attackDamage',
  'Armour pen': 'armourPen',
  'First dragon': 'dragon',
  'Void grubs (leave at 14:45)': 'grubs',
  'Rift Herald (leaves at 19:45)': 'herald',
  'Baron Nashor': 'baron',
};
for (const [word, key] of Object.entries(AS_PRINTED)) assert.equal(statIconKey(word), key, `${word} takes the ${key} icon`);

// 3. No icon: the word alone.
for (const word of NO_STAT_ICON) {
  assert.equal(statIconUrl(word), null, `${word} keeps its word alone`);
  assert.ok(!STAT_ICON_WORDS.includes(word), `${word} is not in both lists`);
}
for (const word of ['LEVEL 619', 'GOLD AT', 'YOU ON AHRI', 'THEY ON ZED', 'YOU DIED', 'YOU KILLED', 'LVL 6', '1ST ITEM', 'MEASURE', 'CHAMPION', 'PLAYER', 'ITEMS', 'AT', '', 'GOLDEN', 'CS GO AT 5'])
  assert.equal(statIconUrl(word), null, `"${word}" takes no icon`);

// 4. On screen: the word is printed outside the picture; the picture is decoration.
const kda = html(el(StatLabel, { label: 'KDA' }));
assert.equal(text(kda), 'KDA', 'the word, and nothing else, is the text');
assert.equal((kda.match(/<img /g) ?? []).length, 1, 'one picture');
assert.match(kda, /<img [^>]*alt=""/, 'the picture has empty alt text: the word beside it is what is read');
assert.match(kda, /<span [^>]*aria-hidden="true"[^>]*data-stat-icon="shown"[^>]*><img /, 'the picture sits in a box hidden from screen readers');
assert.match(kda, /src="https:\/\/raw\.communitydragon\.org\/latest\/plugins\/rcp-fe-lol-postgame\/global\/default\/scoreboard-kda-icon\.svg"/, "loaded straight from Riot's file");
assert.match(kda, /referrerPolicy="no-referrer"|referrerpolicy="no-referrer"/, 'the address of the page is not sent with the ask');
assert.ok(!/tabindex|<button|<a /i.test(kda), 'nothing about the icon can take the keyboard');
assert.ok(kda.indexOf('</span>') < kda.indexOf('KDA'), 'the word comes after the icon box, not inside it');
assert.ok(!/\/assets\/|^\/|data:image/.test(kda.match(/src="([^"]*)"/)[1]), "never the site's own copy");

// Pale icons on the black chip; the few Riot drew dark on the white one.
assert.deepEqual([...DARK_STAT_ICONS], ['vision'], 'one icon is drawn dark: the eye');
assert.match(kda, /<span class="[^"]*\bbg-ink-plate\b/, 'a pale icon sits on the black chip (black in every look)');
const eye = html(el(StatLabel, { label: 'VISION A MINUTE' }));
assert.ok(statIconIsDark('Vision a minute') && !statIconIsDark('KDA') && !statIconIsDark('WIN RATE'));
assert.match(eye, /<span class="[^"]*\bbg-ink-bar\b/, 'the eye, drawn dark, sits on the white chip (white in every look)');
assert.ok(!/bg-ink-plate/.test(eye) && !/bg-ink-bar/.test(kda), 'one chip each, never both');

const winRate = html(el(StatLabel, { label: 'WIN RATE' }));
assert.equal(winRate, 'WIN RATE', 'a stat with no icon draws its word and nothing else');
assert.equal(html(el(StatIcon, { label: 'WIN RATE' })), '', 'and no empty box');

const shown = html(el(StatLabel, { label: 'Attack damage' }, 'ATTACK DAMAGE'));
assert.equal(text(shown), 'ATTACK DAMAGE', 'the printed word can differ from the word the icon is found by');
assert.match(shown, /scalead\.png/);

// 5. The big numbers.
const figures = html(
  el(Figures, {
    id: 'x',
    cells: [
      { label: 'KDA', value: '3.20', sample: 'LAST 20 GAMES' },
      { label: 'WIN RATE', value: '55%', sample: 'LAST 20 GAMES' },
      { label: 'GOLD AT 10:00', value: '+320', sample: 'THIS GAME' },
      { label: 'DEATHS', value: '4', sample: 'THIS GAME' },
    ],
  }),
);
const labels = [...figures.matchAll(/<dt[^>]*>(.*?)<\/dt>/g)].map((m) => m[1]);
assert.deepEqual(labels.map(text), ['KDA', 'WIN RATE', 'GOLD AT 10:00', 'DEATHS'], 'every big number keeps its word');
assert.deepEqual(labels.map((l) => /<img /.test(l)), [true, false, true, false], 'an icon where Riot has one, the word alone where it has none');

console.log('check-leaguebot-20-icons: ok');
