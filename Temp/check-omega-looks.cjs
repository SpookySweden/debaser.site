/**
 * OMEGA SETTINGS (Luke, 2026-12-11: "the settings regarding the gif you showed me, and whatever the current defaults are, have
 * thosed saved as a clear top bar option, along with the theme application button"; "Yes, build it"): CYCLICAL OMEGA's settings
 * window. `app/lib/backdrops/cyclical/looks.ts` (the one default, frozen; ONE LOOK, 2026-12-12: CLASSIC and the look keys are gone), `settings-sheet.ts` (what the three columns hold, plain
 * data), `app/components/backdrops/OmegaSettings.tsx` (draws it), `BackdropSettingsWindow.tsx` (chooses it).
 *
 * Held here:
 *   1. the ONE DEFAULT is FROZEN (UNSEEN's values, written out in this file too; THEME is not in it) and the def's defaults are exactly it;
 *   2. every knob of the def but THEME is named in it and every value is one the knob accepts as it is;
 *   3. RESET gives exactly the default, leaves THEME as it was, and APPLY THEME TO BACKDROPS (theme-pref.ts) is the one preference every
 *      background's THEME reads: RESET, a look or a saved setting never turn it back on; no background stores it;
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
 *   npx tsc app/components/BackdropSettingsWindow.tsx app/lib/backdrops/cyclical/looks.ts app/lib/backdrops/cyclical/settings-sheet.ts app/lib/backdrops/registry.ts app/lib/backdrops/cyclical/saved-settings.ts app/lib/backdrops/store.ts app/lib/ui/themes.ts app/lib/backdrops/theme.ts --outDir Temp/omega-looks-out --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop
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

/* -------------------------------------------------------------- 1. one default, frozen */
// ONE LOOK (Luke, 2026-12-12): there is one default, UNSEEN's: written out here on purpose, not read from the def or from looks.ts.
// THEME is not in it: whether the backgrounds wear the site's theme is one preference (theme-pref.ts), not part of a look or a default.
// D5 (Luke, 2026-12-18): DETAIL comes AUTO again (it steps down by itself on a slow machine); from ONE LOOK until then it came HIGH.
const ONE = {
  detail: 'auto', cell: 4, readout: 'on', galaxymap: 'off', worlds: 'off', skysound: 0, spacesound: 0, music: 50,
  minutes: 60, parallel: 'off', spread: 'spread', pbh: 'middle', pointer: 'friction',
  systems: 320, planets: 7, size: 5, crowd: 60, holes: 50, orbits: 35, moons: true, manmade: false, colours: 'true',
  sky: 50, stars: 360, galaxy: 60, glow: 100, twinkle: 100, dust: 0, dustlight: 50, moments: 50,
  mode: 'drift', drift: 76, spin: -40, speed: 55, flybys: 50, warp: 40, reverse: false, steer: false, time: 1, backwards: false, afterglow: 10, press: 'look', pull: 50,
};
// What a list of saved settings written before ONE LOOK was stored lean against: OMEGA as it came on 2026-12-11 (commit db017243), CLASSIC.
const OLD_CLASSIC = { ...ONE, theme: true, detail: 'auto', cell: 3, colours: 'rainbow' };
// What a list written from ONE LOOK until D5 was stored lean against: the one default as it was, DETAIL HIGH.
// (COLOURS came MIX until NATURAL, 2026-12-22.)
const ONE_LOOK = { ...ONE, colours: 'mix', detail: 'high' };
const D5 = { ...ONE, colours: 'mix' };
assert.deepEqual(looks.OMEGA_D5_BASE, D5, 'what a list written from D5 until NATURAL was stored against is frozen: the one default in COLOURS MIX');
assert.deepEqual(looks.OMEGA_DEFAULT, ONE, 'the one default is frozen: every value as OMEGA came on 2026-12-12 (UNSEEN\'s)');
assert.deepEqual(looks.OMEGA_ONE_LOOK_BASE, ONE_LOOK, 'what the lists of ONE LOOK\'s days were stored against is frozen: the one default with DETAIL HIGH');
assert.deepEqual(looks.OMEGA_OLD_SAVED_BASE, OLD_CLASSIC, 'what the old saved lists were stored against is frozen: CLASSIC as it was');
assert.equal(looks.CLASSIC, undefined, 'CLASSIC is gone');
assert.equal(looks.UNSEEN, undefined, 'and UNSEEN is not a look any more: it is the default');
assert.equal(looks.OMEGA_LOOKS, undefined, 'there is no list of looks');
assert.equal(looks.matchesLook, undefined, 'and no rule for a pressed look');
// The def's defaults ARE the one default (THEME, which every background is given, is the preference's and reads on).
// (What is read back also carries the defaults of settings the window no longer has, NEBULAE since LIVING SKY part 2: compared on the knobs there are.)
// (TRUE BODIES, 2026-12-22: SIZE too: with the bodies at their true size it would do nothing, so the window has no row for it (def.ts `withoutSize`). Its value is
// still stored and read back, so it is compared here with the rest; that no row is drawn for it is held below.)
const gone = load('lib/backdrops/starfieldplus/stretch.js').RATIOS.SUN === 1 ? [] : ['size'];
const allKeys = [...def.knobs.map((k) => k.key), ...gone];
assert.equal(new Set(allKeys).size, allKeys.length, 'SIZE is a knob of the def exactly while the true size is off');
const onKnobs = (values) => Object.fromEntries(allKeys.map((key) => [key, values[key]]));
const { theme: defTheme, ...defDefaults } = onKnobs(def.defaults);
assert.deepEqual(defDefaults, ONE, 'CYCLICAL_DEF.defaults is the one default, setting for setting');
assert.equal(defTheme, true, 'THEME in the def reads on (the preference is what decides; no default carries it)');
console.log('one default frozen at 2026-12-12; the def holds it exactly');

/* -------------------------------------------------------------- 2. every knob named, every value accepted */
const keys = [...allKeys].sort();
assert.deepEqual(Object.keys(looks.OMEGA_DEFAULT).sort(), keys.filter((k) => k !== 'theme'), 'the default names every knob of the def but THEME, and no other');
assert.deepEqual(onKnobs(knobs.parseValues(def, { ...looks.OMEGA_DEFAULT, theme: true })), { ...looks.OMEGA_DEFAULT, theme: true }, 'every value is one its knob accepts as it is');
assert.deepEqual(Object.keys(looks.OMEGA_OLD_SAVED_BASE).sort(), keys, 'the old saved base names every knob of the def');

/* -------------------------------------------------------------- 3. RESET gives the default and leaves THEME alone */
const CLASSIC = OLD_CLASSIC;
const UNSEEN = { ...ONE, theme: false };
const themeSwitch = load('lib/backdrops/theme-switch.js');
const wander = { ...ONE, cell: 7, detail: 'low', stars: 100, mode: 'rush', glow: 10, theme: false, press: 'nova' };
for (const themeWas of [true, false]) {
  const reset = themeSwitch.resetValues(def, { ...wander, theme: themeWas }, []);
  assert.deepEqual({ ...onKnobs(reset), theme: 'x' }, { ...ONE, theme: 'x' }, `RESET gives exactly the one default (THEME was ${themeWas ? 'on' : 'off'})`);
  assert.equal(reset.theme, themeWas, `RESET leaves THEME ${themeWas ? 'on' : 'off'}: it never turns the theme application back on or off`);
  const kept = themeSwitch.resetValues(def, { ...wander, theme: themeWas }, ['stars', 'glow']);
  assert.deepEqual({ ...onKnobs(kept), stars: ONE.stars, glow: ONE.glow, theme: 'x' }, { ...ONE, theme: 'x' }, 'a locked setting stays where it was, nothing else moves');
  assert.equal(kept.stars, 100, '(STARS locked at 100)');
}
const omegaSource = require('node:fs').readFileSync('app/components/backdrops/OmegaSettings.tsx', 'utf8');
assert.doesNotMatch(omegaSource, /OMEGA_LOOKS|matchesLook|data-backdrop-look="(unseen|classic)"|CLASSIC/, 'the top bar has no look keys');
assert.ok(omegaSource.includes('setApplyThemeToBackdrops(!themeOn)'), 'and its [ THEME ] turns the one preference');

/* -------------------------------------------------------------- 3b. APPLY THEME TO BACKDROPS: the one preference */
const memory = new Map();
const stubWindow = { localStorage: { getItem: (k) => (memory.has(k) ? memory.get(k) : null), setItem: (k, v) => void memory.set(k, String(v)), removeItem: (k) => void memory.delete(k) }, addEventListener() {}, removeEventListener() {} };
const pref = load('lib/backdrops/theme-pref.js');
const bus = load('lib/settings/settings-bus.js');
assert.equal(bus.SYNCED_KEYS.backdropTheme, pref.APPLY_THEME_KEY, 'the preference is a synced setting under its own key');
assert.equal(pref.applyThemeToBackdrops(), false, 'off as it comes (Sweden\'s preferences, 2026-12-25; no browser: the server reads it off)');
global.window = stubWindow;
assert.equal(pref.applyThemeToBackdrops(), false, 'off as it comes in a browser with nothing stored');
assert.equal(pref.applyThemeFrom('junk'), false, 'a junk stored value is off');
pref.setApplyThemeToBackdrops(true);
assert.equal(memory.get(pref.APPLY_THEME_KEY), 'on', 'turned on, it is stored');
let heard = 0;
const stopHearing = pref.subscribeToApplyTheme(() => { heard += 1; });
pref.setApplyThemeToBackdrops(false);
assert.equal(pref.applyThemeToBackdrops(), false, 'turned off');
assert.equal(memory.get(pref.APPLY_THEME_KEY), 'off', 'stored as the account syncs it');
assert.equal(heard, 1, 'and the listeners hear it once');
// Every background's THEME reads it, whatever a stored copy says; the object is the same until something changes.
const store0 = load('lib/backdrops/store.js');
for (const each of BACKDROP_DEFS) {
  assert.equal(store0.backdropValues(each.id).theme, false, `${each.label}: THEME reads the preference (off)`);
  assert.equal(store0.backdropValues(each.id), store0.backdropValues(each.id), `${each.label}: the same object while nothing changes`);
}
// A look, a saved setting or RESET that carries THEME never moves it; only the preference does.
store0.setBackdropValues('cyclical', { ...store0.backdropValues('cyclical'), theme: true, stars: 100 });
assert.equal(pref.applyThemeToBackdrops(), false, 'a settings write that says THEME on does not turn the preference on');
assert.equal(store0.backdropValues('cyclical').stars, 100, 'but its other settings are kept');
assert.equal(store0.backdropValues('cyclical').theme, false, 'and THEME still reads off');
store0.setBackdropValues('cyclical', themeSwitch.resetValues(def, store0.backdropValues('cyclical'), []));
assert.equal(pref.applyThemeToBackdrops(), false, 'RESET (what the DEFAULT key does) leaves the theme application off');
assert.deepEqual({ ...onKnobs(store0.backdropValues('cyclical')), theme: 'x' }, { ...ONE, theme: 'x' }, 'and gives the default');
pref.setApplyThemeToBackdrops(true);
for (const each of BACKDROP_DEFS) assert.equal(store0.backdropValues(each.id).theme, true, `${each.label}: THEME reads on again with the preference`);
assert.equal(heard, 2, 'every turn is heard (and a write that changes nothing is not)');
assert.doesNotMatch(JSON.stringify(store0.rowObject(store0.parseSavedBackdrops({}))), /theme/, 'no background stores THEME in the account\'s row');
// A saved STAR SYSTEMS or FAR STARS stays stored and is not used: the picture takes the default.
const drawing = load('lib/backdrops/theme.js');
store0.setBackdropValues('cyclical', { ...store0.backdropValues('cyclical'), systems: 20, stars: 0, sky: 70 });
const shown = drawing.drawnValues('cyclical');
assert.deepEqual([shown.systems, shown.stars, shown.sky], [ONE.systems, ONE.stars, 70], 'drawn at the default; SKY as set');
assert.deepEqual([store0.backdropValues('cyclical').systems, store0.backdropValues('cyclical').stars], [20, 0], 'and what was saved is still stored');
assert.equal(drawing.drawnValues('cyclical'), shown, 'the same object while nothing changes');
stopHearing();
delete global.window;

/* -------------------------------------------------------------- 4. no stored key moved */
const drawn = sheet.sheetKeys();
const once = (list) => list.length === new Set(list).size;
assert.ok(once(drawn.knobs), `no setting is on the sheet twice (${drawn.knobs.filter((k, i) => drawn.knobs.indexOf(k) !== i).join(', ')})`);
assert.ok(once(drawn.actions), 'no action is on the sheet twice');
const widgetKeys = new Set(def.widgets.flatMap((w) => (w.kind === 'pad' ? [w.x, w.y] : [w.low, w.high])));
for (const key of drawn.knobs) assert.ok(keys.includes(key), `the sheet row for "${key}" names a stored key the def has`);
// THEME is the top bar's. Every other knob is a row (or in a widget the sheet draws itself), but for the two that are no
// longer settings (LIVING SKY part 9): stored still, with no row, and drawn at the default.
assert.deepEqual([...looks.OMEGA_PINNED], ['systems', 'stars'], 'STAR SYSTEMS and FAR STARS are the two that are pinned');
for (const key of looks.OMEGA_PINNED) assert.ok(!drawn.knobs.includes(key), `"${key}" has no row`);
const missing = keys.filter((k) => k !== 'theme' && !looks.OMEGA_PINNED.includes(k) && !drawn.knobs.includes(k) && !widgetKeys.has(k));
assert.deepEqual(missing, [], `every setting of the def is on the sheet: missing ${missing.join(', ')}`);
assert.ok(!drawn.knobs.includes('theme'), 'THEME is in the top bar, not a row');
const actionIds = def.actions.map((a) => a.id);
for (const id of drawn.actions) assert.ok(actionIds.includes(id), `the sheet's action "${id}" is one the def has`);
const html = renderToString(React.createElement(BackdropKnobs, { id: 'cyclical' })).replace(/<!-- -->/g, '');
for (const key of gone) assert.ok(!html.includes(`data-backdrop-knob="${key}"`), `"${key}" is not drawn: it would do nothing`);
// A row that matters in one mode only (WHEN OMEGA is in RUSH, WHEN there are several universes) is drawn then, not at the defaults:
// it must be hidden now, and shown by some one change of a choice or switch.
const conditional = new Map();
for (const column of sheet.OMEGA_COLUMNS)
  for (const section of column.sections)
    for (const group of section.groups) for (const row of group.rows) if (row.type !== 'actions' && row.type !== 'ways' && row.when) conditional.set(row.key, row.when);
const oneChange = def.knobs.flatMap((k) => (k.kind === 'choice' ? k.options.map((o) => ({ ...def.defaults, [k.key]: o.value })) : k.kind === 'switch' ? [{ ...def.defaults, [k.key]: !def.defaults[k.key] }] : []));
for (const [key, when] of conditional) {
  assert.ok(when(def.defaults) || oneChange.some((v) => when(v)), `"${key}" is drawn in some mode: its rule is not never true`);
  assert.ok(!when(def.defaults) || html.includes(`data-backdrop-knob="${key}`), `"${key}" is drawn while its rule holds at the defaults`);
}
console.log(`mode-dependent rows: ${[...conditional.keys()].join(', ')}`);
for (const knob of def.knobs) {
  if (widgetKeys.has(knob.key) || looks.OMEGA_PINNED.includes(knob.key)) continue;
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
// Stored lean against the one default (THEME is not an entry's setting), read back exact: the default itself is a name and a colour.
const DEFAULT_ENTRY = { ...ONE, theme: true };
const stored = saving.savedObject([{ name: 'A', colour: 'mint', values: DEFAULT_ENTRY }, { name: 'B', colour: 'coral', values: CLASSIC }], def, looks.OMEGA_DEFAULT);
assert.deepEqual(stored, [{ n: 'A', c: 'mint', v: {} }, { n: 'B', c: 'coral', v: { cell: 3, colours: 'rainbow' } }], 'an entry is its name, its colour and what is not the default (never THEME)');
const back = saving.parseSaved(def, JSON.parse(JSON.stringify(stored)), looks.OMEGA_DEFAULT);
assert.deepEqual(back.map((e) => [e.name, e.colour]), [['A', 'mint'], ['B', 'coral']]);
assert.deepEqual(onKnobs(back[0].values), DEFAULT_ENTRY, 'a saved default reads back as the default');
assert.deepEqual(onKnobs(back[1].values), CLASSIC, 'an entry that is the old CLASSIC reads back as it was');
// ...whatever the def's defaults become (a new starting NEBULAE, DOT SIZE...): what was saved does not move.
const moved2 = { ...def, defaults: { ...def.defaults, nebulae: 30, cell: 6, colours: 'sky' } };
assert.deepEqual(saving.parseSaved(moved2, JSON.parse(JSON.stringify(stored)), looks.OMEGA_DEFAULT).map((e) => onKnobs(e.values)), [DEFAULT_ENTRY, CLASSIC], 'a default that moves later moves nothing saved');
// The press and the filled key: the entry's settings, locks asked of nobody, THEME never asked (it is the preference's).
assert.ok(saving.matchesSaved(def, back[1], CLASSIC, []), 'filled while the settings match the entry');
assert.ok(saving.matchesSaved(def, back[1], { ...CLASSIC, theme: false }, []), 'whatever the theme application says');
assert.ok(!saving.matchesSaved(def, back[1], { ...CLASSIC, stars: 1 }, []), 'and not once one moves');
assert.ok(saving.matchesSaved(def, back[1], { ...CLASSIC, stars: 1 }, ['stars']), 'a locked setting is not asked');
// Damaged entries are mended or left out, never trusted.
assert.deepEqual(saving.parseSaved(def, 'x', looks.OMEGA_DEFAULT), [], 'not a list: nothing');
const mended = saving.parseSaved(def, [null, 4, { n: 7, c: 'not-a-dye', v: { cell: 99, stars: 'lots', nothing: 1 } }, { v: [] }], looks.OMEGA_DEFAULT);
assert.equal(mended.length, 2, 'what is not an entry is left out');
assert.deepEqual(mended.map((e) => e.name), ['SETTING (1)', 'SETTING (2)'], 'a name that is not words goes back to its number');
assert.ok(mended.every((e) => saving.SAVED_DYES.some((d) => d.id === e.colour)), 'a colour that is not a dye is replaced by one');
assert.deepEqual(onKnobs(mended[0].values), onKnobs(knobs.parseValues(def, { ...DEFAULT_ENTRY, cell: 99, stars: 'lots' })), 'and a value a knob does not accept is mended by the knob');
assert.equal(saving.parseSaved(def, Array.from({ length: 20 }, () => ({})), looks.OMEGA_DEFAULT).length, saving.SAVED_MAX, 'at most eight are read');
// ONE LOOK's migration, in code, nothing in the database: a list written BEFORE it (no `_sb` stamp) was stored lean against CLASSIC
// and every entry still loads with exactly the values it had. (A plant: entries as the old code wrote them, UNSEEN's four-and-a-bit.)
const oldList = [
  { n: 'MY CLASSIC', c: 'mint', v: {} },
  { n: 'MY UNSEEN', c: 'coral', v: { theme: false, detail: 'high', cell: 4, nebulae: 60, colours: 'mix' } },
  { n: 'MINE', c: 'lime', v: { stars: 120, cell: 5, mode: 'rush' } },
  // (An entry written while NEBULAE was a setting holds one: it loads without error, the value ignored, the rest as it was.)
  { n: 'WITH CLOUDS', c: 'sky', v: { nebulae: 25, stars: 200 } },
];
const oldRow = { v: 2, scenes: { cyclical: { _saved: oldList } } };
const loaded = store.parseSavedBackdrops(JSON.parse(JSON.stringify(oldRow))).scenes.cyclical.extras.saved;
assert.deepEqual(loaded.map((e) => e.name), ['MY CLASSIC', 'MY UNSEEN', 'MINE', 'WITH CLOUDS'], 'an old list loads, every entry');
assert.deepEqual(onKnobs(loaded[0].values), CLASSIC, 'an old CLASSIC entry has exactly the values it had');
assert.deepEqual(onKnobs(loaded[1].values), { ...CLASSIC, theme: false, detail: 'high', cell: 4, colours: 'mix' }, 'an old UNSEEN entry has exactly the values it had');
assert.deepEqual(onKnobs(loaded[2].values), { ...CLASSIC, stars: 120, cell: 5, mode: 'rush' }, 'and one of somebody\'s own');
assert.deepEqual(onKnobs(loaded[3].values), { ...CLASSIC, stars: 200 }, 'and one that held a NEBULAE loads without it, the rest as it was');
// Written again it is stamped, stored against the new base, and reads back with the same values.
const rewritten = store.rowObject(store.parseSavedBackdrops(JSON.parse(JSON.stringify(oldRow))));
assert.equal(rewritten.scenes.cyclical._sb, 3, 'a list written now carries its base stamp (3 since D5)');
assert.doesNotMatch(JSON.stringify(rewritten.scenes.cyclical._saved), /theme/, 'and no entry stores THEME');
const again = store.parseSavedBackdrops(JSON.parse(JSON.stringify(rewritten))).scenes.cyclical.extras.saved;
assert.deepEqual(again.map((e) => ({ ...onKnobs(e.values), theme: 0 })), loaded.map((e) => ({ ...onKnobs(e.values), theme: 0 })), 'read back the same after it has been rewritten');
// The same plant read the wrong way (against the new default) would change the values: the stamp is what keeps them.
assert.notDeepEqual(onKnobs(saving.parseSaved(def, oldList, looks.OMEGA_DEFAULT)[0].values), CLASSIC, 'plant: without the old base an old CLASSIC entry would load as something else');
// D5 (Luke, 2026-12-18): DETAIL comes AUTO again, in code, nothing in the database. Every way a stored copy can come:
{
  const read = (scene) => store.parseSavedBackdrops(JSON.parse(JSON.stringify({ v: 2, scenes: { cyclical: scene } }))).scenes.cyclical;
  const fresh = store.parseSavedBackdrops({}).scenes.cyclical.values;
  assert.equal(fresh.detail, 'auto', 'D5: somebody with nothing stored starts on AUTO');
  assert.equal(read({}).values.detail, 'auto', 'D5: and so does an empty copy');
  // A copy written from ONE LOOK until D5 carried `_d: 2` when it held a knob, and left DETAIL out while it was HIGH.
  const oneLook = read({ _d: 2, stars: 120 });
  assert.deepEqual([oneLook.values.detail, oneLook.values.stars], ['high', 120], 'D5: a copy of ONE LOOK\'s days that moved anything keeps HIGH');
  assert.equal(read({ _d: 2, stars: 120, detail: 'low' }).values.detail, 'low', 'D5: and one that chose a DETAIL keeps it');
  assert.equal(read({ _d: 2, stars: 120, detail: 'auto' }).values.detail, 'auto', 'D5: AUTO chosen then is AUTO');
  // The limit, tested: a copy that moved nothing holds no knob (and was never stamped), so it reads as the new default.
  assert.equal(read({ _d: 2 }).values.detail, 'auto', 'D5: a copy of those days that moved nothing starts on AUTO (the limit ONE LOOK named)');
  assert.equal(read({ _d: 2, _locks: ['stars'] }).values.detail, 'auto', 'D5: a lock alone is not a moved setting');
  // A copy written before ONE LOOK (no stamp) was written while DETAIL came AUTO: AUTO it is.
  assert.equal(read({ stars: 120 }).values.detail, 'auto', 'D5: a copy from before ONE LOOK reads AUTO, as it was written');
  // One written since D5 carries `_d: 3` and reads as written.
  assert.equal(read({ _d: 3, stars: 120 }).values.detail, 'auto', 'D5: a copy stamped 3 that left DETAIL out is AUTO');
  assert.equal(read({ _d: 3, stars: 120, detail: 'high' }).values.detail, 'high', 'D5: and one stamped 3 holding HIGH is HIGH');
  // Written again, a copy of ONE LOOK's days is stamped 3, holds HIGH itself, and reads back the same.
  const rewrote = store.rowObject(store.parseSavedBackdrops({ v: 2, scenes: { cyclical: { _d: 2, stars: 120 } } })).scenes.cyclical;
  assert.deepEqual([rewrote._d, rewrote.detail, rewrote.stars], [4, 'high', 120], 'D5: rewritten it carries today\'s _d and DETAIL HIGH itself');
  // NATURAL FIRST (2026-12-22): a copy from before it that picked no colours, or MIX, opens in TRUE whatever else it moved; any other colours stay.
  for (const _d of [undefined, 2, 3]) {
    assert.equal(read({ _d, stars: 120 }).values.colours, 'true', `NATURAL: a copy stamped ${_d} that says nothing of COLOURS opens in TRUE`);
    assert.equal(read({ _d, stars: 120, colours: 'mix' }).values.colours, 'true', `NATURAL: one stamped ${_d} in MIX, how OMEGA came, opens in TRUE`);
    for (const own of ['rainbow', 'sky', 'warm', 'white', 'dyes']) assert.equal(read({ _d, stars: 120, colours: own }).values.colours, own, `NATURAL: one stamped ${_d} that picked ${own} keeps it`);
  }
  assert.equal(read({ _d: 4, colours: 'mix' }).values.colours, 'mix', 'NATURAL: MIX picked since then is MIX');
  assert.equal(read({ colours: 'mix' }).values.colours, 'true', 'NATURAL: a copy with nothing but MIX opens in TRUE');
  assert.equal(read(rewrote).values.detail, 'high', 'D5: and reads back HIGH');
  assert.equal(store.rowObject(store.parseSavedBackdrops({})).scenes?.cyclical?._d, undefined, 'D5: the row of somebody who moved nothing carries no stamp');
  // The saved settings: a list stamped `_sb: 2` was stored lean against the one default with DETAIL HIGH.
  const list2 = read({ _sb: 2, _saved: [{ n: 'LEAN', c: 'mint', v: { stars: 120 } }, { n: 'AUTO', c: 'coral', v: { detail: 'auto' } }] }).extras.saved;
  assert.deepEqual(list2.map((e) => e.values.detail), ['high', 'auto'], 'D5: a saved entry of ONE LOOK\'s days loads HIGH, and one saved on AUTO loads AUTO');
  assert.deepEqual(onKnobs(list2[0].values), { ...ONE_LOOK, stars: 120, theme: true }, 'D5: every value as it was saved');
  const list3 = read({ _sb: 3, _saved: [{ n: 'NEW', c: 'mint', v: { stars: 120 } }] }).extras.saved;
  assert.equal(list3[0].values.detail, 'auto', 'D5: one stamped 3 that left DETAIL out is AUTO');
  const relist = store.rowObject(store.parseSavedBackdrops({ v: 2, scenes: { cyclical: { _sb: 2, _saved: [{ n: 'LEAN', c: 'mint', v: { stars: 120 } }] } } })).scenes.cyclical;
  assert.deepEqual([relist._sb, relist._saved[0].v.detail, relist._saved[0].v.colours], [3, 'high', undefined], 'D5: rewritten the list carries _sb 3 and the entry holds HIGH itself');
  assert.deepEqual([2, 3].map((_sb) => read({ _sb, _saved: [{ n: 'LEAN', c: 'mint', v: { stars: 120 } }] }).extras.saved[0].values.colours), ['mix', 'mix'], 'NATURAL: a named setting saved before it keeps the colours it had');
  // One saved in TRUE says so itself: a page open from before NATURAL knows the base it is read against, and this one reads it back.
  const since = store.rowObject(store.parseSavedBackdrops({ v: 2, scenes: { cyclical: { _sb: 3, _saved: [{ n: 'NEW', c: 'mint', v: { stars: 120, colours: 'true' } }] } } })).scenes.cyclical;
  assert.deepEqual([since._sb, since._saved[0].v.colours, read(since).extras.saved[0].values.colours], [3, 'true', 'true'], 'NATURAL: one saved since is in TRUE, and written so');
  assert.equal(read(relist).extras.saved[0].values.detail, 'high', 'D5: and loads HIGH again');
  // STARFIELDPLUS is untouched: its own stamp stays 2, read and written as before (its old defaults: DRIFT 25, today's 76).
  const sfp = BACKDROP_DEFS.find((d) => d.id === 'starfieldplus');
  const readSfp = (scene) => store.parseSavedBackdrops(JSON.parse(JSON.stringify({ v: 2, scenes: { starfieldplus: scene } }))).scenes.starfieldplus.values;
  assert.equal(readSfp({ speed: 60 }).drift, 25, 'STARFIELDPLUS: an unstamped copy holding a knob reads its old defaults, as before');
  assert.equal(readSfp({ _d: 2, speed: 60 }).drift, sfp.defaults.drift, 'STARFIELDPLUS: one stamped 2 reads today\'s, as before');
  assert.equal(readSfp({ _d: 3, speed: 60 }).drift, 25, 'STARFIELDPLUS: a stamp it never wrote is not its own (read as before ONE LOOK, as the old code did)');
  assert.equal(readSfp({}).drift, sfp.defaults.drift, 'STARFIELDPLUS: nothing stored, today\'s');
  const sfpRow = store.rowObject(store.parseSavedBackdrops({ v: 2, scenes: { starfieldplus: { _d: 2, speed: 60 } } })).scenes.starfieldplus;
  assert.deepEqual(sfpRow, { speed: 60, _d: 2 }, 'STARFIELDPLUS: written back byte for byte as it came (its stamp 2)');
  const sfpOld = store.rowObject(store.parseSavedBackdrops({ v: 2, scenes: { starfieldplus: { speed: 60 } } })).scenes.starfieldplus;
  assert.deepEqual([sfpOld.speed, sfpOld.drift, sfpOld._d], [60, 25, 2], 'STARFIELDPLUS: an old copy rewritten holds its old DRIFT and stamp 2, as before');
  console.log('D5: fresh AUTO; ONE LOOK copies that moved something keep HIGH, those that moved nothing start on AUTO; saved lists of those days load HIGH; STARFIELDPLUS as it was');
}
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

console.log(`omega looks: the one default frozen over ${keys.length} settings (THEME is the preference's); RESET gives exactly it; ${rows} rows each with a help sentence; every key kept once.`);
