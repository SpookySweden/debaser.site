/**
 * OMEGA SETTINGS (Luke, 2026-12-11: "the settings regarding the gif you showed me, and whatever the current defaults are, have
 * thosed saved as a clear top bar option, along with the theme application button"; "Yes, build it"): CYCLICAL OMEGA's settings
 * window. `app/lib/backdrops/cyclical/looks.ts` (the two looks, frozen), `settings-sheet.ts` (what the three columns hold, plain
 * data), `app/components/backdrops/OmegaSettings.tsx` (draws it), `BackdropSettingsWindow.tsx` (chooses it).
 *
 * Held here:
 *   1. the looks are FROZEN: CLASSIC and UNSEEN are written out in this file too, so a changed default or a slipped value in
 *      looks.ts goes red here (a deliberate change to a look changes both); UNSEEN is CLASSIC but for THEME off, DETAIL HIGH, GRID 4;
 *   2. every knob of the def is named in both looks and every value is one the knob accepts as it is (parseValues gives it back);
 *   3. pressing a look gives exactly its values (a locked setting stays where it is), and the window draws the pressed look filled
 *      only while the settings match it;
 *   4. the new labels move no stored key: every knob of the def is on the sheet exactly once (THEME in the top bar) and every
 *      action once, and no row names a key the def lacks;
 *   5. every row has its sentence for the help strip, short enough for one line (the drive holds each is whole in the real strip);
 *   6. the window is drawn with the top bar, the three columns, the help strip, and the old head's tabs are gone.
 * That nothing scrolls at 1920 x 1080 and 1366 x 768 is a real browser's to hold: scripts/drive-settings-sheet.cjs --of cyclical.
 *
 * Compiled fresh on every run:
 *   npx tsc app/components/BackdropSettingsWindow.tsx app/lib/backdrops/cyclical/looks.ts app/lib/backdrops/cyclical/settings-sheet.ts app/lib/backdrops/registry.ts --outDir Temp/omega-looks-out --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop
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
  nebulae: 0, sky: 50, stars: 360, galaxy: 60, glow: 100, twinkle: 100, dust: 0, dustlight: 50, moments: 50,
  mode: 'drift', drift: 76, spin: -40, speed: 55, flybys: 50, warp: 40, reverse: false, steer: false, time: 1, backwards: false, afterglow: 10, press: 'look', pull: 50,
};
const UNSEEN = { ...CLASSIC, theme: false, detail: 'high', cell: 4 };
assert.deepEqual(looks.CLASSIC, CLASSIC, 'CLASSIC is frozen: every value as OMEGA came on 2026-12-11');
assert.deepEqual(looks.UNSEEN, UNSEEN, 'UNSEEN is frozen: CLASSIC but THEME off, DETAIL high, GRID 4');
assert.deepEqual(looks.OMEGA_LOOKS.map((l) => l.id), ['unseen', 'classic'], 'the top bar offers UNSEEN, then CLASSIC');
assert.deepEqual(looks.OMEGA_LOOKS.map((l) => l.label), ['UNSEEN', 'CLASSIC'], 'in those words');
const differs = Object.keys(UNSEEN).filter((k) => UNSEEN[k] !== CLASSIC[k]).sort();
assert.deepEqual(differs, ['cell', 'detail', 'theme'], 'the two looks differ in exactly THEME, DETAIL and GRID');
// DOT SIZE comes at 4 for someone with nothing saved (Luke, 2026-12-11) while CLASSIC keeps the 3 it was: the looks do not follow the def.
assert.equal(def.defaults.cell, 4, 'OMEGA comes with GRID 4 for someone with nothing saved');
// What moved in the def since the looks were frozen is news, not a failure: the looks stay.
const moved = Object.keys(CLASSIC).filter((k) => def.defaults[k] !== CLASSIC[k]);
console.log(`looks frozen at 2026-12-11; the def's defaults differ from CLASSIC in: ${moved.length === 0 ? 'nothing' : moved.map((k) => `${k} (${CLASSIC[k]} -> ${def.defaults[k]})`).join(', ')}`);

/* -------------------------------------------------------------- 2. every knob named, every value accepted */
const keys = def.knobs.map((k) => k.key).sort();
for (const [name, look] of [['CLASSIC', looks.CLASSIC], ['UNSEEN', looks.UNSEEN]]) {
  assert.deepEqual(Object.keys(look).sort(), keys, `${name} names every knob of the def, and no other`);
  assert.deepEqual(knobs.parseValues(def, look), look, `${name}: every value is one its knob accepts as it is`);
}

/* -------------------------------------------------------------- 3. pressing gives exactly the look */
const wander = { ...CLASSIC, cell: 7, detail: 'low', stars: 100, mode: 'rush', glow: 10, theme: false, press: 'nova' };
for (const look of looks.OMEGA_LOOKS) {
  const pressed = knobs.keepingLocks(def, knobs.parseValues(def, look.values), wander, []);
  assert.deepEqual(pressed, look.values, `pressing ${look.label} gives exactly its values`);
  assert.ok(knobs.sameValues(def, pressed, look.values), `${look.label}: and the settings then match it`);
  const kept = knobs.keepingLocks(def, knobs.parseValues(def, look.values), wander, ['stars', 'glow']);
  assert.deepEqual({ ...kept, stars: look.values.stars, glow: look.values.glow }, look.values, `${look.label}: a locked setting stays where it was, nothing else moves`);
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

console.log(`omega looks: UNSEEN and CLASSIC frozen over ${keys.length} settings; pressing gives exactly them; ${rows} rows each with a help sentence; every key kept once.`);
