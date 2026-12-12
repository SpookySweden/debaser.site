/**
 * OMEGA SETTINGS (Luke, 2026-12-11: "the settings regarding the gif you showed me, and whatever the current defaults are, have
 * thosed saved as a clear top bar option, along with the theme application button"; "Yes, build it"): CYCLICAL OMEGA's settings
 * window. `app/lib/backdrops/cyclical/looks.ts` (the two looks, frozen), `settings-sheet.ts` (what the three columns hold, plain
 * data), `app/components/backdrops/OmegaSettings.tsx` (draws it), `BackdropSettingsWindow.tsx` (chooses it).
 *
 * Held here:
 *   1. the looks are FROZEN: CLASSIC and UNSEEN are written out in this file too, so a changed default or a slipped value in
 *      looks.ts goes red here (a deliberate change to a look changes both); UNSEEN is CLASSIC but for THEME off, DETAIL HIGH, GRID 4, COLOURS MIX;
 *   2. every knob of the def is named in both looks and every value is one the knob accepts as it is (parseValues gives it back);
 *   3. pressing a look gives exactly its values (a locked setting stays where it is), and the window draws the pressed look filled
 *      only while the settings match it;
 *   4. the new labels move no stored key: every knob of the def is on the sheet exactly once (THEME in the top bar) and every
 *      action once, and no row names a key the def lacks;
 *   5. every row has its sentence for the help strip, short enough for one line (the drive holds each is whole in the real strip);
 *   7. SAVED SETTINGS (Luke: "a default button and a save settings button next to it with an arrow which lists saved settings ..."):
 *      SAVE adds "SETTING (n)" in a random dye of the site's own, at most 8; an entry is stored lean against the frozen CLASSIC and
 *      reads back exactly, whatever the def's defaults become; damaged entries are mended; the account's row (store.ts, the same
 *      row, no database change) stays inside its room and drops the last entries first when it cannot hold them; every colour
 *      is a dye readable (4.5:1) on Black, which the list is drawn on; the pencil is the character, no hex in the component.
 *   6. the window is drawn with the top bar, the three columns, the help strip, and the old head's tabs are gone.
 * That nothing scrolls at 1920 x 1080 and 1366 x 768 is a real browser's to hold: scripts/drive-settings-sheet.cjs --of cyclical.
 *
 * Compiled fresh on every run:
 *   npx tsc app/components/BackdropSettingsWindow.tsx app/lib/backdrops/cyclical/looks.ts app/lib/backdrops/cyclical/settings-sheet.ts app/lib/backdrops/registry.ts app/lib/backdrops/cyclical/saved-settings.ts app/lib/backdrops/store.ts app/lib/ui/themes.ts --outDir Temp/omega-looks-out --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop
 */
const assert = require('node:assert/strict');
const path = require('node:path');
const React = require('react');
const { renderToString } = require('react-dom/server');

const OUT = path.join(__dirname, 'omega-looks-out');
const load = (file) => require(path.join(OUT, file));
process.env.NEXT_PUBLIC_SUPABASE_URL = '';
process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = '';
process.env.NEXT_PUBLIC_AUTH_BACKEND = 'mock';

const looks = load('lib/backdrops/cyclical/looks.js');
const sheet = load('lib/backdrops/cyclical/settings-sheet.js');
const { BACKDROP_DEFS } = load('lib/backdrops/registry.js');
const knobs = load('lib/backdrops/knobs.js');
const { BackdropKnobs } = load('components/BackdropSettingsWindow.js');
const def = BACKDROP_DEFS.find((d) => d.id === 'cyclical');
assert.ok(def, 'CYCLICAL OMEGA is registered');

/* -------------------------------------------------------------- 1. the looks are frozen */
// Written out here on purpose: OMEGA as it came on 2026-12-11 (commit db017243). Not read from the def.
const CLASSIC = {
  theme: true, detail: 'auto', cell: 3, readout: 'on', skysound: 0, music: 50,
  minutes: 60, parallel: 'off', spread: 'spread', pbh: 'middle', pointer: 'friction',
  systems: 320, planets: 7, size: 5, crowd: 60, holes: 50, orbits: 35, moons: true, manmade: false, colours: 'rainbow',
  sky: 50, stars: 360, galaxy: 60, glow: 100, twinkle: 100, dust: 0, dustlight: 50, moments: 50,
  mode: 'drift', drift: 76, spin: -40, speed: 55, flybys: 50, warp: 40, reverse: false, steer: false, time: 1, backwards: false, afterglow: 10, press: 'look', pull: 50,
};
// COLOURS MIX in UNSEEN only (Luke, 2026-12-11: "also yes make colours mix the default"; coordinator-1211, 2026-12-12: CLASSIC keeps RAINBOW).
const UNSEEN = { ...CLASSIC, theme: false, detail: 'high', cell: 4, colours: 'mix' };
assert.deepEqual(looks.CLASSIC, CLASSIC, 'CLASSIC is frozen: every value as OMEGA came on 2026-12-11');
assert.deepEqual(looks.UNSEEN, UNSEEN, 'UNSEEN is frozen: CLASSIC but THEME off, DETAIL high, GRID 4, COLOURS MIX');
assert.deepEqual(looks.OMEGA_LOOKS.map((l) => l.id), ['unseen', 'classic'], 'the top bar offers UNSEEN, then CLASSIC');
assert.deepEqual(looks.OMEGA_LOOKS.map((l) => l.label), ['UNSEEN', 'CLASSIC'], 'in those words');
const differs = Object.keys(UNSEEN).filter((k) => UNSEEN[k] !== CLASSIC[k]).sort();
assert.deepEqual(differs, ['cell', 'colours', 'detail', 'theme'], 'the two looks differ in exactly THEME, DETAIL, GRID and COLOURS');
// DOT SIZE comes at 4 for someone with nothing saved (Luke, 2026-12-11) while CLASSIC keeps the 3 it was: the looks do not follow the def.
assert.equal(def.defaults.cell, 4, 'OMEGA comes with GRID 4 for someone with nothing saved');
// What moved in the def since the looks were frozen is news, not a failure: the looks stay.
const moved = Object.keys(CLASSIC).filter((k) => def.defaults[k] !== CLASSIC[k]);
console.log(`looks frozen at 2026-12-11; the def's defaults differ from CLASSIC in: ${moved.length === 0 ? 'nothing' : moved.map((k) => `${k} (${CLASSIC[k]} -> ${def.defaults[k]})`).join(', ')}`);

/* -------------------------------------------------------------- 2. every knob named, every value accepted */
const keys = def.knobs.map((k) => k.key).sort();
// (What is read back also carries the defaults of settings the window no longer has, NEBULAE since LIVING SKY part 2: compared
// on the settings there are.)
const onKnobs = (values) => Object.fromEntries(keys.map((key) => [key, values[key]]));
for (const [name, look] of [['CLASSIC', looks.CLASSIC], ['UNSEEN', looks.UNSEEN]]) {
  assert.deepEqual(Object.keys(look).sort(), keys, `${name} names every knob of the def, and no other`);
  assert.deepEqual(onKnobs(knobs.parseValues(def, look)), look, `${name}: every value is one its knob accepts as it is`);
}

/* -------------------------------------------------------------- 3. pressing gives exactly the look */
const wander = { ...CLASSIC, cell: 7, detail: 'low', stars: 100, mode: 'rush', glow: 10, theme: false, press: 'nova' };
for (const look of looks.OMEGA_LOOKS) {
  const pressed = knobs.keepingLocks(def, knobs.parseValues(def, look.values), wander, []);
  assert.deepEqual(onKnobs(pressed), look.values, `pressing ${look.label} gives exactly its values`);
  assert.ok(knobs.sameValues(def, pressed, look.values), `${look.label}: and the settings then match it`);
  const kept = knobs.keepingLocks(def, knobs.parseValues(def, look.values), wander, ['stars', 'glow']);
  assert.deepEqual(onKnobs({ ...kept, stars: look.values.stars, glow: look.values.glow }), look.values, `${look.label}: a locked setting stays where it was, nothing else moves`);
  assert.equal(kept.stars, 100, `${look.label}: (STARS locked at 100)`);
}
// The window fills a look's key by this rule (OmegaSettings.tsx draws what it says).
const pressedLooks = (values, locks = []) => looks.OMEGA_LOOKS.filter((l) => looks.matchesLook(def, l, values, locks)).map((l) => l.id);
assert.deepEqual(pressedLooks(UNSEEN), ['unseen'], 'with the settings of UNSEEN, UNSEEN is filled and CLASSIC is not');
assert.deepEqual(pressedLooks(CLASSIC), ['classic'], 'with the settings of CLASSIC, CLASSIC is filled and UNSEEN is not');
assert.deepEqual(pressedLooks({ ...CLASSIC, stars: 100 }), [], 'moved one setting off a look, neither is filled');
assert.deepEqual(pressedLooks({ ...UNSEEN, cell: 3 }), [], 'moved GRID back, UNSEEN is no longer filled');
assert.deepEqual(pressedLooks({ ...UNSEEN, stars: 100 }, ['stars']), ['unseen'], 'a locked setting is not held against a look');
const omegaSource = require('node:fs').readFileSync('app/components/backdrops/OmegaSettings.tsx', 'utf8');
assert.ok(omegaSource.includes('matchesLook(panel.def, look, panel.values, panel.locks)'), 'and the window fills the key by that rule');
assert.ok(omegaSource.includes('setBackdropValues(id, keepingLocks(def, parseValues(def, look.values), panel.values, panel.locks))'), 'and a press writes the look through that rule, locks kept');

/* -------------------------------------------------------------- 4. no stored key moved */
const drawn = sheet.sheetKeys();
const once = (list) => list.length === new Set(list).size;
assert.ok(once(drawn.knobs), `no setting is on the sheet twice (${drawn.knobs.filter((k, i) => drawn.knobs.indexOf(k) !== i).join(', ')})`);
assert.ok(once(drawn.actions), 'no action is on the sheet twice');
const widgetKeys = new Set(def.widgets.flatMap((w) => (w.kind === 'pad' ? [w.x, w.y] : [w.low, w.high])));
for (const key of drawn.knobs) assert.ok(keys.includes(key), `the sheet row for "${key}" names a stored key the def has`);
// THEME is the top bar's. Every other knob is a row (or in a widget the sheet draws itself).
const missing = keys.filter((k) => k !== 'theme' && !drawn.knobs.includes(k) && !widgetKeys.has(k));
assert.deepEqual(missing, [], `every setting of the def is on the sheet: missing ${missing.join(', ')}`);
assert.ok(!drawn.knobs.includes('theme'), 'THEME is in the top bar, not a row');
const actionIds = def.actions.map((a) => a.id);
for (const id of drawn.actions) assert.ok(actionIds.includes(id), `the sheet's action "${id}" is one the def has`);
const html = renderToString(React.createElement(BackdropKnobs, { id: 'cyclical' })).replace(/<!-- -->/g, '');
// A row that matters in one mode only (WHEN OMEGA is in RUSH, WHEN there are several universes) is drawn then, not at the defaults:
// it must be hidden now, and shown by some one change of a choice or switch.
const conditional = new Map();
for (const column of sheet.OMEGA_COLUMNS)
  for (const section of column.sections)
    for (const group of section.groups) for (const row of group.rows) if (row.type !== 'actions' && row.when) conditional.set(row.key, row.when);
const oneChange = def.knobs.flatMap((k) => (k.kind === 'choice' ? k.options.map((o) => ({ ...def.defaults, [k.key]: o.value })) : k.kind === 'switch' ? [{ ...def.defaults, [k.key]: !def.defaults[k.key] }] : []));
for (const [key, when] of conditional) {
  assert.ok(when(def.defaults) || oneChange.some((v) => when(v)), `"${key}" is drawn in some mode: its rule is not never true`);
  assert.ok(!when(def.defaults) || html.includes(`data-backdrop-knob="${key}`), `"${key}" is drawn while its rule holds at the defaults`);
}
console.log(`mode-dependent rows: ${[...conditional.keys()].join(', ')}`);
for (const knob of def.knobs) {
  if (widgetKeys.has(knob.key)) continue;
  if (conditional.has(knob.key) && !conditional.get(knob.key)(def.defaults)) continue;
  const marks = knob.kind === 'choice' ? knob.options.map((o) => `${knob.key}-${o.value}`) : [knob.key];
  for (const mark of marks) assert.ok(html.includes(`data-backdrop-knob="${mark}"`), `${knob.label} (${mark}) is drawn`);
}
assert.equal((html.match(/data-backdrop-knob="theme"/g) ?? []).length, 1, 'one [ THEME ]');
assert.match(html, /data-omega-bar=[^>]*>[\s\S]*data-backdrop-knob="theme"/, '[ THEME ] is in the top bar');
for (const id of ['sandbox', 'photo']) assert.ok(html.includes(`data-backdrop-knob="${id}"`), `${id.toUpperCase()} is drawn`);
for (const widget of def.widgets) assert.ok(html.includes(widget.kind === 'pad' ? `data-backdrop-pad="${widget.id}"` : `data-backdrop-band="${widget.id}"`), `${widget.label} is drawn`);

/* -------------------------------------------------------------- 5. every row has its sentence */
let rows = 0;
for (const [c, column] of sheet.OMEGA_COLUMNS.entries()) {
  for (const section of column.sections)
    for (const group of section.groups)
      for (const row of group.rows) {
        for (const item of row.type === 'actions' ? row.items : [row]) {
          rows += 1;
          const name = `${section.title} / ${item.label}`;
          assert.ok(typeof item.help === 'string' && item.help.trim().length >= 20, `${name}: has its sentence for the help strip`);
          assert.ok(item.help.length <= 110, `${name}: its sentence is short enough for the strip's one line (${item.help.length} characters; scripts/drive-settings-sheet.cjs measures that each is whole in the real strip)`);
          assert.match(item.help, /[.!?]$/, `${name}: and ends like a sentence`);
        }
      }
  assert.ok(c < 3, 'three columns');
}
for (const [key, text] of Object.entries(sheet.BAR_HELP)) {
  assert.ok(text.trim().length >= 20, `the top bar's ${key} has its sentence`);
  assert.ok(text.length <= 110, `the top bar's ${key}: its sentence fits the strip (${text.length} characters)`);
}
assert.equal(sheet.OMEGA_COLUMNS.length, 3, 'three columns, by where a setting works');
assert.deepEqual(sheet.OMEGA_COLUMNS.map((c) => c.sections.map((s) => s.title)), [['EVERYWHERE', 'THE WHOLE UNIVERSE'], ['INSIDE A GALAXY'], ['MOVING AND TOUCHING']], 'EVERYWHERE and THE WHOLE UNIVERSE | INSIDE A GALAXY | MOVING AND TOUCHING');

/* -------------------------------------------------------------- 6. the window */
assert.doesNotMatch(html, /data-backdrop-tab=/, 'no tabs');
assert.match(html, /data-backdrop-sheet="3"/, 'three columns drawn');
assert.equal((html.match(/data-backdrop-column=/g) ?? []).length, 3, 'three columns in the window');
assert.match(html, /data-omega-help=/, 'the help strip is along the foot');
assert.match(html, /data-omega-foot-keys=/, 'with the keys SWAY, RANDOM and LOCK');
for (const word of ['SWAY', 'RANDOM', 'LOCK']) assert.ok(html.includes(`[ ${word} ]`), `[ ${word} ] is on the foot`);
// The plain names: no two settings of the sheet go by the same name (it was BLACK HOLE three times, NOVA twice, CYCLE three
// times, SPREAD twice, DETAIL twice). The one pair is SPEED, which is DRIFT's and RUSH's, never drawn together.
const labels = [];
for (const column of sheet.OMEGA_COLUMNS)
  for (const section of column.sections) for (const group of section.groups) for (const row of group.rows) for (const item of row.type === 'actions' ? row.items : [row]) labels.push(item.label);
const twice = labels.filter((l, i) => labels.indexOf(l) !== i && l !== 'SPEED');
assert.deepEqual(twice, [], `no two settings share a name (${twice.join(', ')})`);
assert.ok(!labels.some((l) => ['CYCLE', 'NOVA', 'SPREAD', 'BLACK HOLE'].includes(l)), 'and the old clashing names are gone');
assert.ok(sheet.OMEGA_SIZE.w >= 900 && sheet.OMEGA_SIZE.h >= 400, 'its window opens at a size of its own');

// The dark matter is not a setting: it is the one look both looks show (darkmatter.ts, live 0527c5b3), so UNSEEN has it with no value of its own.
assert.match(require('node:fs').readFileSync('app/lib/backdrops/cyclical/darkmatter.ts', 'utf8'), /export const DARK[^=]*=\s*\{\s*look:\s*'unseen'\s*\}/, "DARK.look is 'unseen': the dark matter UNSEEN is made for is the one there is");
/* -------------------------------------------------------------- 7. saved settings */
const saving = load('lib/backdrops/cyclical/saved-settings.js');
const store = load('lib/backdrops/store.js');
const { DYES } = load('lib/ui/themes.js');
const fsx = require('node:fs');
// Every dye a saved setting's words can be is the site's own, named in tokens.css, and readable on Black (4.5:1; hardware is Black in every theme).
const luminance = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrastOnBlack = (hex) => (luminance(hex) + 0.05) / 0.05;
const tokens = fsx.readFileSync('app/theme/tokens.css', 'utf8');
for (const dye of saving.SAVED_DYES) {
  const camel = dye.id.replace(/-(\w)/g, (_, c) => c.toUpperCase());
  assert.ok(DYES[camel], `${dye.label} is one of the site's dyes`);
  assert.ok(tokens.includes(`--dye-${dye.id}:`), `${dye.label} is a token (--dye-${dye.id})`);
  assert.ok(contrastOnBlack(DYES[camel]) >= 4.5, `${dye.label} reads on Black (${contrastOnBlack(DYES[camel]).toFixed(1)}:1)`);
  assert.equal(saving.dyeVar(dye.id), `var(--dye-${dye.id})`, 'and is asked for as the token');
}
assert.equal(new Set(saving.SAVED_DYES.map((d) => d.id)).size, saving.SAVED_DYES.length, 'no dye twice');
// SAVE: SETTING (n), a random dye, every value as it is now, at most eight.
let rolls = 0;
const roll = () => [0, 0.5, 0.999999][rolls++ % 3];
let list = [];
for (let n = 1; n <= saving.SAVED_MAX; n += 1) {
  const next = saving.addSaved(list, { ...UNSEEN, stars: n * 10 }, roll);
  assert.ok(next !== null && next.length === n, `SAVE number ${n} adds an entry`);
  assert.equal(next[n - 1].name, `SETTING (${n})`, `its name is SETTING (${n}), its number in the list`);
  assert.ok(saving.SAVED_DYES.some((d) => d.id === next[n - 1].colour), 'its colour is one of the dyes');
  assert.equal(next[n - 1].values.stars, n * 10, 'it holds every setting as it was');
  list = next;
}
assert.equal(saving.addSaved(list, CLASSIC, roll), null, `the list holds ${saving.SAVED_MAX}: a ninth is refused`);
assert.deepEqual(new Set(list.map((e) => e.colour)).size > 1, true, 'the colours are not all alike');
assert.equal(saving.randomDye(() => 0.9999999), saving.SAVED_DYES.at(-1).id, 'a random dye is always on the list (the top)');
assert.equal(saving.randomDye(() => 0), saving.SAVED_DYES[0].id, 'and the bottom');
// Names: kept to the key, upper case, empty goes back to the number.
assert.equal(saving.cleanName('  my  quiet sky ', 3), 'MY QUIET SKY');
assert.equal(saving.cleanName('   ', 3), 'SETTING (3)');
assert.equal(saving.cleanName('x'.repeat(40), 1).length, saving.SAVED_NAME_MAX);
// Stored lean against CLASSIC, read back exact: CLASSIC itself is a name and a colour, UNSEEN its four.
const stored = saving.savedObject([{ name: 'A', colour: 'mint', values: CLASSIC }, { name: 'B', colour: 'coral', values: UNSEEN }], def, looks.CLASSIC);
assert.deepEqual(stored, [{ n: 'A', c: 'mint', v: {} }, { n: 'B', c: 'coral', v: { theme: false, detail: 'high', cell: 4, colours: 'mix' } }], 'an entry is its name, its colour and what is not CLASSIC');
const back = saving.parseSaved(def, JSON.parse(JSON.stringify(stored)), looks.CLASSIC);
assert.deepEqual(back.map((e) => [e.name, e.colour]), [['A', 'mint'], ['B', 'coral']]);
assert.deepEqual(onKnobs(back[0].values), CLASSIC, 'a saved CLASSIC reads back as CLASSIC');
assert.deepEqual(onKnobs(back[1].values), UNSEEN, 'a saved UNSEEN reads back as UNSEEN');
// ...whatever the def's defaults become (a new starting NEBULAE, DOT SIZE...): what was saved does not move.
const moved2 = { ...def, defaults: { ...def.defaults, nebulae: 60, cell: 6, colours: 'sky' } };
assert.deepEqual(saving.parseSaved(moved2, JSON.parse(JSON.stringify(stored)), looks.CLASSIC).map((e) => onKnobs(e.values)), [CLASSIC, UNSEEN], 'a default that moves later moves nothing saved');
// The press and the filled key: the entry's settings, locks asked of nobody.
assert.ok(saving.matchesSaved(def, back[1], UNSEEN, []), 'filled while the settings match the entry');
assert.ok(!saving.matchesSaved(def, back[1], { ...UNSEEN, stars: 1 }, []), 'and not once one moves');
assert.ok(saving.matchesSaved(def, back[1], { ...UNSEEN, stars: 1 }, ['stars']), 'a locked setting is not asked');
// Damaged entries are mended or left out, never trusted.
assert.deepEqual(saving.parseSaved(def, 'x', looks.CLASSIC), [], 'not a list: nothing');
const mended = saving.parseSaved(def, [null, 4, { n: 7, c: 'not-a-dye', v: { cell: 99, stars: 'lots', nothing: 1 } }, { v: [] }], looks.CLASSIC);
assert.equal(mended.length, 2, 'what is not an entry is left out');
assert.deepEqual(mended.map((e) => e.name), ['SETTING (1)', 'SETTING (2)'], 'a name that is not words goes back to its number');
assert.ok(mended.every((e) => saving.SAVED_DYES.some((d) => d.id === e.colour)), 'a colour that is not a dye is replaced by one');
assert.deepEqual(onKnobs(mended[0].values), onKnobs(knobs.parseValues(def, { ...CLASSIC, cell: 99, stars: 'lots' })), 'and a value a knob does not accept is mended by the knob');
assert.equal(saving.parseSaved(def, Array.from({ length: 20 }, () => ({})), looks.CLASSIC).length, saving.SAVED_MAX, 'at most eight are read');
// The account's row (store.ts: the one `user_aquarium` row, `_saved` beside `_locks` and `_sway`; no database change).
const blank = store.parseSavedBackdrops({});
const worst = (n) => Array.from({ length: n }, (_, i) => ({ name: 'SETTING (' + (i + 1) + ')', colour: 'mint', values: Object.fromEntries(def.knobs.map((k) => [k.key, k.kind === 'range' ? k.max : k.kind === 'choice' ? k.options.at(-1).value : !CLASSIC[k.key]])) }));
const rowWith = (saved) => store.rowObject({ ...blank, scenes: { ...blank.scenes, cyclical: { ...blank.scenes.cyclical, extras: { ...blank.scenes.cyclical.extras, saved } } } });
const starStep = def.knobs.find((k) => k.key === 'stars').step;
const typical = list.map((e, i) => ({ ...e, values: { ...CLASSIC, stars: 100 + i * starStep } }));
const typicalRow = rowWith(typical);
assert.ok(JSON.stringify(typicalRow).length <= store.ROW_ROOM, `eight everyday entries fit the account's row (${JSON.stringify(typicalRow).length} of ${store.ROW_ROOM})`);
assert.deepEqual(store.parseSavedBackdrops(JSON.parse(JSON.stringify(typicalRow))).scenes.cyclical.extras.saved.map((e) => [e.name, e.colour, e.values.stars]), typical.map((e) => [e.name, e.colour, e.values.stars]), 'saved to the account and read back, every entry is as it was');
const heavy = rowWith(worst(saving.SAVED_MAX));
const kept = heavy.scenes.cyclical._saved;
assert.ok(JSON.stringify(heavy).length <= store.ROW_ROOM, `even eight entries with every setting moved never make the row too big (${JSON.stringify(heavy).length} of ${store.ROW_ROOM}); the last are left out of the account's copy (${kept.length} kept)`);
console.log(`saved settings: 8 everyday entries take ${JSON.stringify(typicalRow).length - JSON.stringify(rowWith([])).length} bytes of the account's row; with every setting moved ${kept.length} of 8 fit`);
assert.deepEqual(kept.map((e) => e.n), worst(kept.length).map((e) => e.name), 'the first are kept, the last are the ones left out');
assert.equal(JSON.stringify(rowWith([])).includes('_saved'), false, 'nothing saved, nothing written: the row of somebody who saved nothing is as it was');
// The window: DEFAULT and SAVE and the list, the pencil as a character, the dyes as tokens, no colour written out.
assert.match(html, /\[ DEFAULT \]/, 'the top bar has [ DEFAULT ] (what RESET was)');
assert.match(html, /\[ SAVE \]/, 'and [ SAVE ]');
assert.match(html, /data-backdrop-saved-list=/, 'and the arrow that lists them');
assert.doesNotMatch(html, /\[ RESET \]/, 'and [ RESET ] is gone: it is DEFAULT');
const savedUi = fsx.readFileSync('app/components/backdrops/OmegaSaved.tsx', 'utf8');
assert.ok(savedUi.includes('✎'), 'the pencil is the character ✎, not a drawn icon');
assert.doesNotMatch(savedUi, /#[0-9a-fA-F]{3,8}\b|rgb\(|hsl\(/, 'no colour written out in the component: the dyes are tokens');
assert.doesNotMatch(savedUi, /<svg|<canvas|background-image/i, 'and nothing drawn');
assert.ok(savedUi.includes('<ConfirmKey'), 'DELETE asks first');

console.log(`omega looks: UNSEEN and CLASSIC frozen over ${keys.length} settings; pressing gives exactly them; ${rows} rows each with a help sentence; every key kept once.`);
