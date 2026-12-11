/**
 * SETTINGSUI (Luke, 2026-11-17): (1) "make sure the prefereances window that shows the site themes ect is taller by default";
 * (2) "inside of backround settings, this ui needs some work to be more readable and needs to open a slightly larger window,
 * ideally i dont want any scrolling to be necessary to see all the settings". `app/lib/backdrops/sheet.ts`, the settings window
 * (`BackdropSettingsWindow.tsx`), `window-layout.ts`'s `tall`, `PreferencesWindow.tsx`.
 *
 * Held here:
 *   1. every background's settings are one sheet: no tabs; each old tab is a section, then LOOKS; every knob is drawn;
 *   2. the sheet opens in a window whose size fits a 1366 x 768 screen whole, not cut to 78% of it (so nothing scrolls);
 *   3. a choice whose keys don't fit beside its name, and the LOOKS keys, are shared out evenly: no key alone on a line;
 *   4. PREFERENCES opens as tall as the room above the music bar, under a new layout name, and reopens by either name;
 *   5. RESET never flips [ THEME ]: with it on, the theme's tuned look; with it off, the plain defaults (item 3).
 * A real browser holds the "nothing scrolls" itself: scripts/drive-settings-sheet.cjs on a local mock server.
 *
 * Compiled fresh on every run:
 *   npx tsc app/components/BackdropSettingsWindow.tsx app/lib/backdrops/cyclical/settings-sheet.ts app/lib/backdrops/sheet.ts app/lib/backdrops/registry.ts app/lib/ui/window-layout.ts --outDir Temp/settings-sheet-out --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const React = require('react');
const { renderToString } = require('react-dom/server');

const OUT = path.join(__dirname, 'settings-sheet-out');
const load = (file) => require(path.join(OUT, file));
process.env.NEXT_PUBLIC_SUPABASE_URL = '';
process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = '';
process.env.NEXT_PUBLIC_AUTH_BACKEND = 'mock';

const sheet = load('lib/backdrops/sheet.js');
const { BACKDROP_DEFS } = load('lib/backdrops/registry.js');
const layout = load('lib/ui/window-layout.js');
const { BackdropKnobs } = load('components/BackdropSettingsWindow.js');

/**
 * A 1366 x 768 screen as the site measures it for a guest: the top bar's foot at 73px, the player bar below. 73 is the guest
 * strip's foot at the default type dial on 1366 (GuestPrompt.tsx: two text-label rows, measured 2026-12-01, R1201-09; it was
 * 46 here, 27px short of the page). The strip has no height token: it follows the type dial and wraps, so it cannot have
 * one. scripts/drive-settings-sheet.cjs reads this number from this file and fails if the page's strip ends lower. Signed
 * in there is no strip (the room is 648px, not 575).
 */
const SMALL = { w: 1366, h: 768 };
const TOP = 73;
/**
 * Windows known not to fit a guest's 1366 x 768 whole, each with its exact height today (a window that grows past it fails),
 * and its card. Empty since R1201-10 (Luke, 2026-12-01: "Numbers on title line"): the head went onto each window's title line,
 * so AQUARIUM (590), STARFIELD (579) and STARFIELDPLUS (624.5) fit whole now. A window that goes short again goes here with its
 * card, never quietly. scripts/drive-settings-sheet.cjs reads this list.
 * CYCLICAL OMEGA was listed here at 679 (2026-12-07 to 2026-12-11). Its own settings window (OMEGA SETTINGS, 2026-12-11: three columns
 * by where a setting works, the looks and [ THEME ] in a top bar, rows that matter in one mode only drawn then) fits 1366 x 768 whole.
 */
const SHORT_ON_SMALL = {};

/* ------------------------------------------------------------------ 1. one sheet, every knob */
assert.equal(BACKDROP_DEFS.length >= 5, true, 'AQUARIUM, SAND, FLUID, STARFIELD and MYSTIFY at least');
for (const def of BACKDROP_DEFS) {
  const { columns, size: generic } = sheet.sheetLayout(def);
  // CYCLICAL OMEGA opens at the size of its own sheet (cyclical/settings-sheet.ts), not the one the tabs' sections would make.
  const size = def.id === 'cyclical' ? load('lib/backdrops/cyclical/settings-sheet.js').OMEGA_SIZE : generic;
  const sections = columns.flat();
  // CYCLICAL OMEGA draws its own sheet (OmegaSettings.tsx; its data cyclical/settings-sheet.ts): three columns by where a setting
  // works, [ THEME ] in a top bar with the looks. Its sections are not the tabs': Temp/check-omega-looks.cjs holds them.
  const own = def.id === 'cyclical';
  // Three columns since R1201-10: only a three-column window's title line has room for [ THEME ] and the meters.
  assert.equal(columns.length, 3, `${def.label}: three columns (${columns.length})`);
  if (!own) assert.deepEqual(
    sections.map((s) => s.id).sort(),
    [...(def.numbersOnTitle ? [sheet.THEME_SECTION] : []), ...def.tabs.map((tab) => tab.id), sheet.LOOKS_SECTION].sort(),
    `${def.label}: each tab is a section, once, and LOOKS${def.numbersOnTitle ? ', and [ THEME ]' : ''}`,
  );
  if (def.numbersOnTitle && !own) assert.equal(columns[0][0].id, sheet.THEME_SECTION, `${def.label}: [ THEME ] atop the first column`);
  const html = renderToString(React.createElement(BackdropKnobs, { id: def.id })).replace(/<!-- -->/g, '');
  assert.doesNotMatch(html, /data-backdrop-tab=/, `${def.label}: no tabs`);
  if (!own) assert.equal((html.match(/data-backdrop-section="/g) ?? []).length, sections.length, `${def.label}: every section drawn`);
  assert.match(html, new RegExp(`data-backdrop-sheet="${columns.length}"`), `${def.label}: in its columns`);
  const inWidget = new Set(def.widgets.flatMap((w) => (w.kind === 'pad' ? [w.x, w.y] : [w.low, w.high])));
  for (const knob of own ? [] : def.knobs) { // OMEGA: every knob drawn, the mode-dependent ones when they matter: Temp/check-omega-looks.cjs
    if (inWidget.has(knob.key)) continue;
    const marks = knob.kind === 'choice' ? knob.options.map((o) => `${knob.key}-${o.value}`) : [knob.key];
    for (const mark of marks) assert.ok(html.includes(`data-backdrop-knob="${mark}"`), `${def.label}: ${knob.label} (${mark}) is on the sheet`);
  }
  for (const widget of own ? [] : def.widgets) assert.ok(html.includes(widget.kind === 'pad' ? `data-backdrop-pad="${widget.id}"` : `data-backdrop-band="${widget.id}"`), `${def.label}: ${widget.label} drawn`);
  for (const action of own ? [] : def.actions) assert.ok(html.includes(`data-backdrop-knob="${action.id}"`), `${def.label}: ${action.label} drawn`);
  // Drawn without the window (as on a phone): [ THEME ] heads the sheet, over it or (numbersOnTitle) atop its first column.
  // On a computer the window puts the head on its title line instead: scripts/drive-settings-sheet.cjs holds that.
  const firstSection = html.indexOf('data-backdrop-section=');
  assert.ok(html.indexOf('data-backdrop-knob="theme"') < (def.numbersOnTitle ? html.indexOf('data-backdrop-section=', firstSection + 1) : html.indexOf('data-backdrop-sheet=')), `${def.label}: [ THEME ] heads the sheet`);
  assert.equal((html.match(/data-backdrop-knob="theme"/g) ?? []).length, 1, `${def.label}: one [ THEME ]`);
  const titled = renderToString(React.createElement(BackdropKnobs, { id: def.id, head: false }));
  assert.equal((titled.match(/data-backdrop-knob="theme"/g) ?? []).length, def.numbersOnTitle ? 1 : 0, `${def.label}: with the head on the title line, the sheet has ${def.numbersOnTitle ? 'its own' : 'no'} [ THEME ]`);
  assert.doesNotMatch(titled, /data-backdrop-head=/, `${def.label}: and no head over it`);

  /* ---------------------------------------------------------------- 2. it fits a 1366 x 768 screen whole */
  const spec = { min: { w: 300, h: 240 }, size, dock: 'top', tall: true };
  const rect = layout.defaultRect(spec, SMALL, TOP);
  if (def.id in SHORT_ON_SMALL) {
    // Known short (2026-12-01, coordinator's ruling): its head takes three lines once the meters fill, more than 1366 x 768
    // holds; the shared head's redesign, card R1201-10, is to make it fit. When it does, this goes red: take the id out. It
    // may not grow past its height today, and at 1920 x 1080 it opens whole like the rest.
    assert.ok(rect.h < size.h, `${def.label}: still the known short window on 1366 x 768 (${rect.h} of ${size.h}); if it fits now, take it out of SHORT_ON_SMALL (R1201-10)`);
    assert.ok(size.h <= SHORT_ON_SMALL[def.id], `${def.label}: the known short window has not grown past its listed ${SHORT_ON_SMALL[def.id]} (it is ${size.h})`);
    assert.equal(layout.defaultRect(spec, { w: 1920, h: 1080 }, TOP).h, size.h, `${def.label}: opens at its whole height on 1920 x 1080`);
    // Never counted or printed as passed: its own line, every run.
    console.log(`KNOWN SHORT ON 1366 FOR GUESTS (R1201-10): ${def.label} ${size.h} in ${rect.h}`);
  // (2026-12-06, CYCLICAL OMEGA) A sheet shorter than the window's least height opens at that height: whole, with room over.
  } else assert.equal(rect.h, Math.max(size.h, spec.min.h), `${def.label}: opens at its whole height on 1366 x 768 (${rect.h} of ${size.h}), not cut short`);
  assert.equal(rect.w, size.w, `${def.label}: and its whole width (${size.w})`);
  assert.ok(rect.y + rect.h <= SMALL.h - 112, `${def.label}: its foot clear of the music bar (${rect.y + rect.h})`);
  assert.ok(rect.x >= 0, `${def.label}: on the screen`);
  // Without `tall` a window is cut to 78% of the room: the sheet would scroll on 1366 x 768 for the biggest ones.
  const cut = layout.defaultRect({ ...spec, tall: false }, SMALL, TOP);
  if (def.id === 'aquarium') assert.ok(cut.h < size.h, `the AQUARIUM's sheet needs more than 78% of a 768 screen (${size.h} > ${cut.h}): \`tall\` is what lets it open whole`);
}
const sizes = Object.fromEntries(BACKDROP_DEFS.map((def) => [def.id, sheet.sheetLayout(def).size]));
assert.ok(sizes.aquarium.w > 400 && sizes.fluid.w > 400, 'larger than the old 400-wide window');

/* ---------------------------------------------- 2b. the columns kept, and the same as trying every way (2026-12-11) */
// OMEGA's nine sections are 19,683 ways to share out, tried twice each time its window drew: the page stopped for a moment on
// arriving anywhere. Worked out once for each background now, and not every way tried; here every way is, as it was.
{
  const tall = (column) => column.reduce((sum, s, i) => sum + s.height + (i > 0 ? 8 : 0), 0);
  const every = (sections, count) => {
    const ways = [];
    for (let way = 0; way < count ** sections.length; way += 1) {
      const columns = Array.from({ length: count }, () => []);
      sections.forEach((s, i) => columns[Math.floor(way / count ** i) % count].push(s));
      if (columns.some((c) => c.length === 0)) continue;
      if (columns.some((c, i) => i > 0 && sections.indexOf(c[0]) < sections.indexOf(columns[i - 1][0]))) continue;
      const read = columns.flat().map((s) => sections.indexOf(s));
      let disorder = 0;
      for (let a = 0; a < read.length; a += 1) for (let b = a + 1; b < read.length; b += 1) if (read[a] > read[b]) disorder += 1;
      ways.push({ columns, tallest: Math.max(...columns.map(tall)), disorder });
    }
    if (ways.length === 0) return [[...sections]];
    const shortest = Math.min(...ways.map((w) => w.tallest));
    return ways.filter((w) => w.tallest <= shortest + 16).sort((a, b) => a.disorder - b.disorder || a.tallest - b.tallest)[0].columns;
  };
  const ids = (columns) => columns.map((c) => c.map((s) => s.id));
  for (const d of BACKDROP_DEFS) {
    const sections = sheet.sheetSections(d);
    assert.deepEqual(ids(sheet.sheetLayout(d).columns), ids(every(sections, Math.min(3, sections.length))), `${d.label}: the columns are the best of every way to share its sections out`);
    assert.equal(sheet.sheetLayout(d), sheet.sheetLayout(d), `${d.label}: its sheet is worked out once and kept`);
  }
  let seed = 7;
  const roll = (n) => (seed = (seed * 1103515245 + 12345) % 2147483648) % n;
  for (let n = 0; n < 300; n += 1) {
    const list = Array.from({ length: 1 + (n % 7) }, (_, i) => ({ id: String(i), label: '', height: 28 + roll(400) / 2 }));
    const count = 1 + (Math.floor(n / 7) % 3);
    assert.deepEqual(ids(sheet.shareColumns(list, count)), ids(every(list, count)), `sections ${list.map((s) => s.height).join(' ')} in ${count}: the best of every way`);
  }
}

/* ------------------------------------------------------------------ 3. even lines */
const def = (id) => BACKDROP_DEFS.find((d) => d.id === id);
const knob = (id, key) => def(id).knobs.find((k) => k.key === key);
const lens = (rows) => rows.map((row) => row.length);
assert.deepEqual(sheet.choiceLayout(knob('fluid', 'pointer')), { beside: true, rows: [[0, 1]] }, 'POINTER STIR / IGNORE sits beside its name');
assert.deepEqual(lens(sheet.choiceLayout(knob('fluid', 'mirror')).rows), [4], 'KALEIDOSCOPE OFF 2 4 8 on one line under its name, no 8 left alone');
assert.deepEqual(lens(sheet.choiceLayout(knob('sand', 'grain')).rows), [4, 3], "GRAIN's seven as four and three");
assert.deepEqual(lens(sheet.choiceLayout(knob('fluid', 'colours')).rows), [3, 2], "FLUID's five COLOURS as three and two");
for (const d of BACKDROP_DEFS) {
  const rows = sheet.evenRows(sheet.looksKeys(d), sheet.COLUMN_W);
  if (rows.length > 1) assert.ok(rows[rows.length - 1].length > 1 || rows.length === sheet.looksKeys(d).length, `${d.label}: no look alone on the last line (${lens(rows)})`);
}

/* ------------------------------------------------------------------ 5. RESET apart from THEME (item 3) */
// Luke: "the "theme" button ... should be a toggle separate to the "reset" button, the reset button resets according to wether
// theme is on or off, resetting to a separate default ie the one we used before incoroporating the "theme" button".
const { resetValues } = load('lib/backdrops/theme-switch.js');
const T = load('lib/backdrops/theme.js');
for (const d of BACKDROP_DEFS) {
  const range = d.knobs.find((k) => k.kind === 'range' && !d.widgets.some((w) => [w.x, w.y, w.low, w.high].includes(k.key)));
  const moved = (theme) => ({ ...d.defaults, theme, [range.key]: range.max === d.defaults[range.key] ? range.min : range.max });
  const plain = { ...d.defaults, theme: false };
  // THEME off: RESET gives the background's own plain defaults, and THEME stays off.
  const off = resetValues(d, moved(false), []);
  assert.equal(off.theme, false, `${d.label}: RESET with THEME off leaves it off`);
  assert.deepEqual(off, plain, `${d.label}: and puts every knob back to its plain default`);
  // THEME on: RESET gives the theme's tuned look (the theme drawn over the defaults), and THEME stays on.
  const on = resetValues(d, moved(true), []);
  assert.equal(on.theme, true, `${d.label}: RESET with THEME on leaves it on`);
  assert.deepEqual(on, { ...d.defaults, theme: true }, `${d.label}: and the knobs go back to the defaults the theme tunes`);
  for (const id of ['dark', 'overdrive-ember', 'sherbet-pink']) {
    assert.deepEqual(T.themedValues(d, on, id), T.themedValues(d, d.defaults, id), `${d.label}: so in ${id} it is drawn as the theme's own look`);
  }
  // A locked knob keeps its place through RESET, as before.
  assert.equal(resetValues(d, moved(false), [range.key])[range.key], moved(false)[range.key], `${d.label}: a locked knob stays put`);
}
const fluid = resetValues(def('fluid'), { ...def('fluid').defaults, theme: false, cell: 20, steps: 7, dither: 80, mirror: '8' }, []);
assert.deepEqual([fluid.cell, fluid.steps, fluid.dither, fluid.mirror], [10, 3, 15, 'off'], "FLUID's plain defaults: GRID 10px, COLOUR STEPS 3, DITHER 15%, KALEIDOSCOPE OFF");
const windowSource = fs.readFileSync('app/components/BackdropSettingsWindow.tsx', 'utf8');
assert.match(windowSource, /onClick=\{\(\) => setBackdropValues\(id, resetValues\(def, panel\.values, panel\.locks\)\)\}/, 'the window`s RESET is that rule');
const fishOn = renderToString(React.createElement(BackdropKnobs, { id: 'aquarium' })).replace(/<!-- -->/g, '');
assert.match(fishOn, /aria-pressed="true"[^>]*data-backdrop-knob="theme"[^>]*>\[ THEME: ON \]</, '[ THEME ] says which way it is');

/* ------------------------------------------------------------------ 4. PREFERENCES */
const prefs = fs.readFileSync('app/components/PreferencesWindow.tsx', 'utf8');
assert.match(prefs, /layoutId=\{PREFERENCES_LAYOUT\}/, 'PREFERENCES has a new layout name, so a box saved at the old height does not keep it short');
assert.match(prefs, /\btall\b/, 'and opens tall');
const height = Number(prefs.match(/defaultSize=\{\{ w: \d+, h: (\d+) \}\}/)[1]);
const tallPrefs = { min: { w: 280, h: 200 }, size: { w: 384, h: height }, dock: 'bottom', tall: true };
const old = { min: { w: 280, h: 200 }, size: { w: 384, h: 620 }, dock: 'bottom' };
const big = { w: 1920, h: 1080 };
// As tall as the room under the guest strip allows (it was ">= 900", which only held while TOP was 46: the page's
// strip at 73 leaves 887, as the drive measures; R1201-09).
const bigRoom = big.h - 112 - (TOP + 8);
assert.ok(layout.defaultRect(tallPrefs, big, TOP).h >= Math.min(height, bigRoom) && layout.defaultRect(tallPrefs, big, TOP).h > layout.defaultRect(old, big, TOP).h, `taller on 1920 x 1080, filling the ${bigRoom}px room (${layout.defaultRect(tallPrefs, big, TOP).h}, was ${layout.defaultRect(old, big, TOP).h})`);
assert.ok(layout.defaultRect(tallPrefs, SMALL, TOP).h > layout.defaultRect(old, SMALL, TOP).h, 'and on 1366 x 768');
const tallRect = layout.defaultRect(tallPrefs, big, TOP);
assert.ok(tallRect.y >= TOP && tallRect.y + tallRect.h <= big.h - 112, 'within the screen, above the music bar');
const host = fs.readFileSync('app/components/WindowLayoutHost.tsx', 'utf8');
assert.match(host, /preferences: \(\) => openPreferences\(\)/, 'a layout saved under the old name still reopens it');
assert.match(host, /\[PREFERENCES_LAYOUT\]: \(\) => openPreferences\(\)/, 'and one saved under the new name');
assert.match(prefs, /clearMainKeys\(PREFERENCES_LAYOUT\)/, "it still keeps off a page's main keys (FORUMBITS, Luke's 4B), by its layout name");

console.log(
  `settings sheet: ${BACKDROP_DEFS.map((d) => `${d.label} ${sizes[d.id].w}x${sizes[d.id].h} in ${sheet.sheetLayout(d).columns.length}`).join(', ')}; all fit 1366 x 768 whole but the known short ${Object.keys(SHORT_ON_SMALL).join(", ")}; PREFERENCES opens tall.`,
);
