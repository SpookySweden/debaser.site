/**
 * CYCLICAL OMEGA's corner readout, rendered (SPEC-starfield-2.md push 3, "The phase readout"; R1205-12): the component
 * itself, not only its words (check-cyclical section 10 holds the words). Held here:
 *   1. its first paint is empty (the clock is set in an effect), so the server's page and the browser's first render agree;
 *   2. it shows only while CYCLICAL OMEGA is the chosen background and its READOUT knob is on; any other background, or
 *      READOUT OFF, draws nothing;
 *   3. shown, it is the title line, the clock and the three strips, word for word what readout.ts says for that moment,
 *      at the CYCLE length the knob sets (the SPEC's default when the knob has none), with empty bars until the sky has
 *      sent its numbers; type only, hidden from screen readers, in the backdrop's layer and the site's small type;
 *   4. COSMOLOGY.md C2: the title names the act, the clock line carries the age, and a line being said shows under the title
 *      (only with READOUT on), in its own fading class; the fade is opacity only, and none under reduced motion.
 *
 * Compiled fresh on every run:
 *   npx tsc app/components/backdrops/CyclicalReadout.tsx app/lib/backdrops/cyclical/quiet.ts --rootDir app --outDir Temp/cyclical-readout --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop
 *
 * The three stores it reads (the chosen background, the backgrounds' knob values, the sky's meters) are replaced by small
 * stand-ins before it loads, and React's two hooks are asked as the browser asks them after the first effect (the store's own
 * value, the clock already set): a server render alone shows only the empty first paint.
 */
const assert = require('node:assert/strict');
const path = require('node:path');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

// CYCLICAL_READOUT_OUT: only for the plants (Temp/cyclical/mutate-cosmology.cjs), never set by `npm run checks`.
const OUT = process.env.CYCLICAL_READOUT_OUT || path.join(__dirname, 'cyclical-readout');

/** A module replaced before anything requires it (as Temp/check-owed-renders.cjs does). */
function stub(file, exports) {
  const resolved = require.resolve(path.join(OUT, file));
  require.cache[resolved] = { id: resolved, filename: resolved, loaded: true, exports: { __esModule: true, ...exports } };
}

const world = { id: 'cyclical', values: { readout: 'on', minutes: 60 }, meters: [], settings: false, said: undefined };
const noop = () => () => {};
stub('lib/ui/backdrop-slot.js', { backdropState: () => ({ id: world.id }), subscribeToBackdrop: noop });
stub('lib/backdrops/store.js', { backdropValues: (id) => (id === 'cyclical' ? { colours: 'true', layer: 'natural', ...world.values } : {}), subscribeToBackdropScenes: noop, backdropWindowState: () => ({ open: world.settings }), subscribeToBackdropWindow: noop });
stub('lib/backdrops/runtime.js', { backdropMeters: () => world.meters, serverMeters: () => [], subscribeToMeters: noop });

// The real readout.ts and cycle.ts, from the same compile: what the component must say.
const O = require(path.join(OUT, 'lib/backdrops/cyclical/readout.js'));
const C = require(path.join(OUT, 'lib/backdrops/cyclical/cycle.js'));
const CyclicalReadout = require(path.join(OUT, 'components/backdrops/CyclicalReadout.js')).default;

/** Renders it as a browser has it once the clock is set: `now` already NOW, each store read through its own value. */
/** The corner without its key (FOUR WAYS OF SEEING), whose own words and place are kept in `SEEN`: the lines are held to the letter below. */
const SEEN = { words: null, key: '', hidden: false };
const withoutKey = (html) => {
  // (The corner's two keys, in one row: what it is seen in, then SHOW.)
  const key = /<\/div><div class="corner-keys">(<button type="button" class="seen-in"[^>]*>)([^<]*)<\/button><button type="button" class="seen-in"[^>]*data-omega-show-key=""[^>]*>\[ SHOW \]<\/button><button type="button" class="seen-in"[^>]*data-omega-real-key=""[^>]*>\[ WHAT IS REAL \]<\/button><\/div>/.exec(html);
  if (key === null) return html;
  const opens = '<div aria-hidden="true"><div data-cyclical-title';
  Object.assign(SEEN, { words: key[2], key: key[1], hidden: html.includes(opens) });
  return html.replace(key[0], '').replace(opens, '<div data-cyclical-title');
};
/** HEARTH's name of a way (WayName.tsx): its place stands ready and EMPTY all the time, so a screen reader hears the name as it comes. Only the empty one is
 *  taken off here; a name standing there with nothing pressed stays in, and every line below goes red over it. */
const EMPTY_NAME = '<div role="status" class="way-name z-sky-label max-sm:hidden" data-way-name=""></div>';
const withoutEmptyName = (html) => html.replace(EMPTY_NAME, '');
function shown(NOW) {
  const realState = React.useState;
  const realStore = React.useSyncExternalStore;
  // The clock starts null and its real moment 0; the naming line starts undefined (`world.said`: a line being said).
  React.useState = (initial) => (initial === null || initial === 0 ? [NOW, () => {}] : initial === undefined && world.said !== undefined ? [world.said, () => {}] : realState(initial));
  React.useSyncExternalStore = (subscribe, getSnapshot) => getSnapshot();
  try {
    return withoutKey(withoutEmptyName(renderToStaticMarkup(React.createElement(CyclicalReadout))));
  } finally {
    React.useState = realState;
    React.useSyncExternalStore = realStore;
  }
}

const esc = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const NOW = C.CYCLE_EPOCH + 24 * 60 * 60_000 + Math.round(0.33 * 60 * 60_000) + 1234;

// 1. The first paint: nothing, whatever is chosen.
assert.equal(renderToStaticMarkup(React.createElement(CyclicalReadout)), '', 'the first paint draws nothing (the clock comes in an effect)');

// 2. Only CYCLICAL OMEGA with READOUT on.
world.id = 'tile';
assert.equal(shown(NOW), '', 'another background chosen: nothing');
world.id = 'cyclical';
world.values = { readout: 'off', minutes: 60 };
assert.equal(shown(NOW), '', 'READOUT OFF: nothing');

// 3. Shown: the title, the clock and the strips, word for word.
world.values = { readout: 'on', minutes: 60 };
world.meters = [{ id: 'entropy', value: 37, history: [] }, { id: 'potential', value: 100, history: [] }, { id: 'friction', value: 4, history: [] }];
const html = shown(NOW);
// FOUR WAYS OF SEEING (2026-12-22): the lines are hidden from screen readers, and under them stands the one key, which is not: what you look through.
assert.equal(SEEN.words, 'SEEN IN NATURAL. RED IS HYDROGEN', 'the last line says what you look through, as OMEGA comes');
assert.match(SEEN.key, /^<button type="button" class="seen-in" data-seen-in="natural"/, 'and is a key');
assert.equal(SEEN.hidden, true, 'the other lines, and not it, are hidden from screen readers');
world.values = { readout: 'on', minutes: 60, layer: 'heat' };
shown(NOW);
assert.equal(SEEN.words, 'SEEN IN HEAT. DUST TURNS TO MIST', 'in HEAT it says so');
world.values = { readout: 'on', minutes: 60, colours: 'rainbow' };
shown(NOW);
assert.equal(SEEN.words, 'SEEN IN PICKED COLOURS', 'and in colours of the reader\'s own it claims no camera');
world.values = { readout: 'on', minutes: 60 };
const lines = O.readoutAt(NOW, 60, world.meters);
assert.match(lines.title, /^CYCLICAL OMEGA · CYCLE \d+ · FRICTION$/, `the moment is FRICTION, the act (${lines.title})`);
// One box in the corner, behind every window (Luke, 2026-12-24; push 4b had it above them), on the player's screen field, hidden
// under 640 wide.
// The collapse-lag card (2026-12-13): it carries the moment it shows (`data-cyclical-moment`), which the cosmology drive sets
// against the frame's own moment.
const LABEL = `<div class="cyclical-readout cyclical-readout-label z-sky-corner frame bg-hardware text-label max-sm:hidden" data-cyclical-readout="" data-cyclical-moment="${NOW}" data-sandbox-keep="">`;
assert.ok(html.startsWith(LABEL), `the label: its class, its layer behind the windows, the screen field, its type, hidden under 640 wide (${html.slice(0, 160)})`);
// SPEC-starfield-3 push 1: under them, small and dim, the time scale. A cycle stands for 100 billion years: at x1 on a 60-minute
// CYCLE one real second is 100e9 / 3600 = 27.8 million years.
const SCALE = (words) => `<div class="time-scale" data-time-scale="">${words}</div>`;
assert.equal(html, `${LABEL}<div data-cyclical-title="">${esc(lines.title)}</div><div data-cyclical-clock="">${esc(lines.status)}</div><div data-cyclical-sky="">${esc(require(path.join(OUT, 'lib/backdrops/cyclical/sky-temperature.js')).skyLine(C.cycleAt(NOW, 60).f))}</div>${SCALE('1 S = 28 MILLION YEARS')}</div>`, 'two lines, the title, then the clock and the strips, and the time scale under them');
assert.match(lines.age, /^AGE 8\.\d BILLION YEARS$/, `a third of the way round, the universe is 8 billion years old on the slow clock (${lines.age})`);
assert.equal(lines.status, `${lines.clock} · ${lines.age} · E ■■··· P ■■■■■ F ·····`, `the second line: the clock, the age, then E, P and F as five-cell bars lit to their values (${lines.status})`);
assert.ok(!/<(svg|img|canvas)/.test(html), 'type only: nothing drawn');
// OMEGA's own settings window open or shut, it is the same label.
world.settings = true;
assert.equal(shown(NOW), html, 'the settings window open: the same label');
world.settings = false;
// The layer and the click-through, from the stylesheet and the tokens (the drive proves them in a browser).
const fs = require('node:fs');
const css = fs.readFileSync(path.join(__dirname, '..', 'app', 'globals.css'), 'utf8');
const tokens = fs.readFileSync(path.join(__dirname, '..', 'app', 'theme', 'tokens.css'), 'utf8');
assert.match(/\.cyclical-readout \{[^}]*\}/.exec(css)?.[0] ?? '', /pointer-events: none;/, 'the readout lets every click through');
const layer = (name) => Number(new RegExp(`--z-index-${name}: (\\d+);`).exec(tokens)?.[1]);
assert.ok(layer('sky-corner') === 0 && layer('sky-name') === 0, 'the corner\'s words and the storms\' names are on the sky\'s own layer, over the empty desk and under every menu and window');
assert.match(fs.readFileSync(path.join(__dirname, '..', 'app', 'components', 'backdrops', 'CyclicalMarks.tsx'), 'utf8'), /className="crash-marks z-sky-corner /, 'and so are the crash marks (the drive, drive-marks-behind.cjs, holds what that does)');
assert.match(css, /\n\[data-site-window='frame'\] \{\s*position: relative;\s*\}/, 'the page\'s own window is positioned, with no layer number, so it lies over them and its menus are not shut in');
assert.ok(!/\[data-site-window='frame'\] \{[^}]*z-index/.test(css), 'and none is given it anywhere');
assert.ok(layer('sky-label') === 99 && layer('float') === 99 && layer('panel-menu') === 99, 'OMEGA\'s controls share the floating video\'s and the panel menu\'s layer (99, over the docked windows\' 98): mounted before them, they stay over them');

// The CYCLE knob sets the clock's length; with none, the SPEC's default.
world.values = { readout: 'on', minutes: 120 };
assert.ok(shown(NOW).includes(esc(O.readoutAt(NOW, 120, world.meters).title)), 'a 120-minute CYCLE names its own phase');
assert.ok(shown(C.CYCLE_EPOCH + 24 * 60 * 60_000 + Math.round(0.33 * 120 * 60_000)).includes(SCALE('1 S = 14 MILLION YEARS')), 'and its time scale is half as fast (100e9 / 7200 = 13.9 million years a second)');

// The time scale's words (`app/lib/backdrops/shared/time-scale.ts`, PORTABLE) and the cosmos's rate (`sandbox.ts`).
{
  const T = require(path.join(OUT, 'lib/backdrops/shared/time-scale.js'));
  const S = require(path.join(OUT, 'lib/backdrops/cyclical/sandbox.js'));
  const DAY = 86_400;
  const YEAR = 365.25 * DAY;
  const words = [
    [DAY, '1 S = 1 DAY'],
    [3 * DAY, '1 S = 3 DAYS'],
    [1, 'REAL TIME'],
    [-1, 'BACKWARDS · REAL TIME'],
    [0.5, '1 S = 0.5 S'],
    [90, '1 S = 1.5 MIN'],
    [7_200, '1 S = 2 HOURS'],
    [2.5 * YEAR, '1 S = 2.5 YEARS'],
    [640e3 * YEAR, '1 S = 640 THOUSAND YEARS'],
    [27.78e6 * YEAR, '1 S = 28 MILLION YEARS'],
    [1.2e9 * YEAR, '1 S = 1.2 BILLION YEARS'],
    [27.78e12 * YEAR, '1 S = 28 TRILLION YEARS'],
    [0, 'TIME STOPPED'],
    [-60, 'BACKWARDS · 1 S = 1 MIN'],
  ];
  for (const [rate, want] of words) assert.equal(T.scaleWords(rate), want, `the scale's words at ${rate} s a second`);
  assert.equal(T.easedRate(100, 0.25), 25, 'the ease slows the rate');
  assert.equal(T.easedRate(100, 3), 100, 'an ease over 1 never speeds it up');
  assert.equal(T.easedRate(100, Number.NaN), 100, 'a broken ease leaves the base rate');
  assert.equal(T.NO_EASE(0.01), 1, 'NO_EASE: the base rate even at the ground');
  const real = C.CYCLE_EPOCH + 1_000_000;
  const at = (clock) => T.scaleWords(S.cosmosRate(clock, real, 60));
  assert.equal(at(S.SHARED), '1 S = 28 MILLION YEARS', 'the shared clock: x1');
  assert.equal(at(S.setSpeed(S.SHARED, real, 1_000_000)), '1 S = 28 TRILLION YEARS', 'x1M: a million times that');
  assert.equal(at(S.togglePause(S.SHARED, real)), 'TIME STOPPED', 'paused: TIME STOPPED');
  // The true pace of the moment, the strip's own, not the whole cycle's average.
  const K = require(path.join(OUT, 'lib/backdrops/cyclical/cosmology.js'));
  for (const f of [0.03, 0.07, 0.15, 0.22, 0.5, 0.88]) {
    const then = C.CYCLE_EPOCH + f * 60 * 60_000;
    assert.ok(Math.abs(S.cosmosRate(S.SHARED, then, 60) - (K.rateAt(f) * YEAR) / 3600) <= 1e-6 * K.rateAt(f) * YEAR, `at ${f} a second is worth what the slow clock runs`);
  }
  // Where the universe has no years to run (POINT B), none pass at any pace; and once WATCH THE CYCLE is over the clock is at x1.
  const inB = C.CYCLE_EPOCH + 0.88 * 60 * 60_000;
  assert.equal(S.cosmosRate(S.setPace(S.openSlow(S.SHARED, inB, 60), inB, 1e6 * YEAR, 60), inB + 5_000, 60), 0, 'a clock of your own at 1 MYR/S through POINT B: nothing passes');
  const watch = S.watchCycle(S.SHARED, real, 60);
  const over = real + 70_000;
  const then = S.simNow(watch, over);
  assert.ok(!S.watching(watch, over), 'WATCH THE CYCLE is over');
  assert.ok(Math.abs(S.cosmosRate(watch, over, 60) / S.livePace(then, 60) - 1) < 1e-9, `and a second is worth x1 there (${S.cosmosRate(watch, over, 60) / S.livePace(then, 60)} times)`);
  assert.match(/\.time-scale \{[^}]*\}/.exec(css)?.[0] ?? '', /opacity: 0\.6;/, 'the scale is dimmed (the bar ink at 0.6 on the black field)');
}
world.values = { readout: 'on' };
assert.ok(shown(NOW).includes(esc(O.readoutAt(NOW, C.CYCLE_MINUTES.default, world.meters).title)), `no CYCLE value: the default ${C.CYCLE_MINUTES.default} minutes`);

// Before the sky has sent its numbers: empty bars.
world.meters = [];
const early = shown(NOW);
assert.ok(early.includes('E ····· P ····· F ·····'), 'no meters yet: three empty bars');

// At POINT B the clock stops.
world.values = { readout: 'on', minutes: 60 };
const atB = C.CYCLE_EPOCH + 24 * 60 * 60_000 + Math.round(0.88 * 60 * 60_000);
const ageB = O.readoutAt(atB, 60, null).age;
assert.ok(shown(atB).includes(`<div data-cyclical-clock="">TIME — · ${ageB} · E `), `at POINT B: TIME —, the age held (${ageB})`);
assert.equal(O.readoutAt(atB + 0.03 * 60 * 60_000, 60, null).age, ageB, 'the age stands still through POINT B');

// COSMOLOGY.md C2: a line being said, under the title, in its own fading class; nothing with READOUT off.
{
  world.said = { line: 'COSMIC DAWN: THE FIRST SUNS LIGHT. FRICTION BEGINS', at: 1 };
  const saying = shown(NOW);
  const title = `<div data-cyclical-title="">${esc(O.readoutAt(NOW, 60, null).title)}</div>`;
  assert.ok(saying.includes(`${title}<div class="cyclical-line" data-cyclical-line="">${esc(world.said.line)}</div><div data-cyclical-clock=`), 'the line being said, straight under the title, above the clock');
  world.values = { readout: 'off', minutes: 60 };
  assert.equal(shown(NOW), '', 'READOUT OFF: no line either');
  world.values = { readout: 'on', minutes: 60 };
  world.said = undefined;
  assert.ok(!shown(NOW).includes('data-cyclical-line'), 'nothing being said: no line');
  const fade = /@media \(prefers-reduced-motion: no-preference\) \{\s*\.cyclical-line \{[^}]*\}/.exec(css)?.[0] ?? '';
  assert.match(fade, /animation: cyclical-line 12s/, 'the line fades only where motion is welcome, over its 12 seconds');
  const frames = /@keyframes cyclical-line \{[\s\S]*?\n\}/.exec(css)?.[0] ?? '';
  assert.ok(frames.includes('opacity') && !/transform|width|height|top|left/.test(frames), 'opacity only');
}

// Push 4: with PARALLEL on, the label names the main timeline (the first pane) and panes 2 to 4 each have their own line at
// their own corner, in the sky (`z-backdrop`, behind the windows: coordinator-1206, push 4b: only the one label comes above).
assert.ok(!shown(NOW).includes('data-cyclical-pane'), 'PARALLEL OFF: no pane lines');
for (const k of [2, 3, 4]) {
  for (const spread of ['spread', 'step']) {
    world.values = { readout: 'on', minutes: 60, parallel: String(k), spread };
    const many = shown(NOW);
    const words = O.readoutAt(NOW, 60, null, k, spread === 'step');
    assert.equal(words.panes.length, k, `PARALLEL ${k}: ${k} pane lines`);
    assert.ok(many.startsWith(`${LABEL}<div data-cyclical-title="">${esc(words.title)}</div>`) && (many.match(/CYCLICAL OMEGA/g) ?? []).length === 1, `PARALLEL ${k}: the label once, naming the main timeline (${words.title})`);
    assert.ok(words.title.endsWith(` · ${words.panes[0]}`), `PARALLEL ${k}: the label's title is the first pane's moment (${words.panes[0]})`);
    assert.ok(!many.includes('data-cyclical-pane="0"'), `PARALLEL ${k}: no separate line for the first pane (the label names it)`);
    for (let i = 1; i < k; i += 1) {
      const box = `<div class="cyclical-readout cyclical-readout-pane z-backdrop text-label max-sm:hidden" aria-hidden="true" data-cyclical-pane="${i}" style="--pane:${i / k}">${esc(words.panes[i])}</div>`;
      assert.ok(many.includes(box), `PARALLEL ${k} ${spread}: pane ${i}'s line at its own corner, ${i}/${k} of the way across, in the sky (${words.panes[i]})`);
    }
    assert.equal((many.match(/data-cyclical-clock/g) ?? []).length, 1, `PARALLEL ${k}: the clock and strips once`);
  }
}
world.values = { readout: 'on', minutes: 60, parallel: '4', spread: 'spread' };
const at15 = C.CYCLE_EPOCH + 24 * 60 * 60_000 + Math.round(0.15 * 60 * 60_000);
const spreadLines = O.readoutAt(at15, 60, null, 4, false).panes;
assert.ok(shown(at15).includes(esc(spreadLines[3])), 'the component shows the fourth');
assert.equal(new Set(spreadLines.map((line) => line.split(' · ')[1])).size, 4, `SPREAD: the four panes at four phases (${spreadLines.join(' / ')})`);

// OMEGA-STRUCTURE part 5: the distance line (readout.ts `whereLine`), from fixed readings by id.
{
  const m = (pairs) => Object.entries(pairs).map(([id, value]) => ({ id, value }));
  // The unit steps: LY, THOUSAND, MILLION, BILLION; AU.
  const ly = [[300, '300 LY'], [6_912, '6,900 LY'], [26_347, '26,000 LY'], [100_000, '100,000 LY'], [999_999, '1.0 MILLION LY'], [4.04e6, '4.0 MILLION LY'], [17.2e6, '17 MILLION LY'], [1.9e9, '1.9 BILLION LY'], [93e9, '93 BILLION LY'], [12.4e9, '12 BILLION LY']];
  for (const [n, want] of ly) assert.equal(O.lyWords(n), want, `${n} light-years in words`);
  for (const [n, want] of [[0.45, '0.45 AU'], [1.3, '1.3 AU'], [26.4, '26 AU']]) assert.equal(O.auWords(n), want, `${n} AU in words`);
  // Each line of the design's table.
  const lines = [
    [{ scale: 0, 'view-ly': 93e9, place: 1, 'home-ly': 12e9 }, 'ON A THREAD · HOME 12 BILLION LY'],
    [{ scale: 0, 'view-ly': 1.9e9, place: 0, 'home-ly': 12e9 }, 'IN A VOID · HOME 12 BILLION LY'],
    [{ scale: 0, 'view-ly': 1.9e9, place: 2, knot: 7, 'home-ly': 12e9 }, 'IN KNOT 7 · HOME 12 BILLION LY'],
    [{ scale: 0, 'view-ly': 1.9e9, place: 2, knot: 7, 'home-ly': 0, 'home-in-view': 1 }, 'IN KNOT 7 · HOME IN VIEW'],
    [{ scale: 1, kind: 1, 'galaxy-ly': 100_000, 'heart-suns': 4e6 }, 'SPIRAL · 100,000 LY ACROSS · HEART 4.0 MILLION SUNS'],
    [{ scale: 1, kind: 0, 'galaxy-ly': 32_000, 'heart-suns': 0 }, 'DWARF · 32,000 LY ACROSS · NO HEART'],
    [{ scale: 1, kind: 2, 'galaxy-ly': 138_000, 'heart-suns': 6e8 }, 'GIANT · 140,000 LY ACROSS · HEART 600.0 MILLION SUNS'],
    // The heart as it stands at the moment, in the hover's words (2026-12-22: the corner gave its size at the cycle's end all along).
    [{ scale: 1, kind: 1, 'galaxy-ly': 100_000, 'heart-suns': 0, 'heart-stage': 0 }, 'SPIRAL · 100,000 LY ACROSS · NO HEART YET'],
    [{ scale: 1, kind: 1, 'galaxy-ly': 100_000, 'heart-suns': 12_000, 'heart-stage': 1 }, 'SPIRAL · 100,000 LY ACROSS · HEAVY SEED 12,000 SUNS'],
    [{ scale: 1, kind: 0, 'galaxy-ly': 32_000, 'heart-suns': 0, 'heart-stage': 0 }, 'DWARF · 32,000 LY ACROSS · NO HEART'],
    // Not lit yet (stage 0): nothing of a galaxy, however near you stand; only the place. Lit (stage 1): all of it.
    [{ scale: 1, 'galaxy-stage': 0, kind: 2, 'galaxy-ly': 138_000, 'heart-suns': 0, 'heart-stage': 0, 'here-place': 2, 'here-count': 22, 'near-galaxy-ly': 69e6, pull: 0.9, 'pull-from': 4 }, 'IN A KNOT OF 22'],
    [{ scale: 2, 'galaxy-stage': 0, kind: 2, 'heart-ly': 26_000, 'next-ly': 6_900, 'here-place': 1, 'here-count': 12 }, 'ON A THREAD OF 12'],
    [{ scale: 1, 'galaxy-stage': 0, kind: 2, 'galaxy-ly': 138_000, 'heart-suns': 0, 'heart-stage': 0 }, null],
    [{ scale: 1, 'galaxy-stage': 1, kind: 2, 'galaxy-ly': 138_000, 'heart-suns': 0, 'heart-stage': 0, 'here-place': 2, 'here-count': 22, 'near-galaxy-ly': 69e6 }, 'GIANT · 140,000 LY ACROSS · NO HEART YET · IN A KNOT OF 22 · NEAREST GALAXY 69 MILLION LY'],
    [{ scale: 2, kind: 1, 'heart-ly': 26_000, 'next-ly': 6_900 }, '26,000 LY TO THE HEART · NEAREST SUN 6,900 LY'],
    // SCALE-STRETCH M2 (§9 QUIET): crowded, quiet and between, by the visited sun's `lonely`.
    [{ scale: 2, kind: 1, 'heart-ly': 26_000, 'next-ly': 900, lonely: 0.1, 'near3-ly': 4_000 }, '26,000 LY TO THE HEART · NEAREST SUN 900 LY · 3 SUNS WITHIN 4,000 LY'],
    [{ scale: 2, kind: 1, 'heart-ly': 26_000, 'next-ly': 14_000, lonely: 0.9, 'near3-ly': 30_000 }, '26,000 LY TO THE HEART · NEAREST SUN 14,000 LY · NOTHING WITHIN 14,000 LY'],
    [{ scale: 2, kind: 1, 'heart-ly': 26_000, 'next-ly': 6_900, lonely: 0.5, 'near3-ly': 12_000 }, '26,000 LY TO THE HEART · NEAREST SUN 6,900 LY'],
    [{ scale: 2, kind: 1, 'heart-ly': 0 }, 'AT THE HEART'],
    // THE HOLE IS FAR (2026-12-24): the corner counts the way down, from every sun to the hole's edge: 5,520 LY beside the nearest sun, tenths under ten, AU at the last, and only there AT THE HEART. A dwarf has no hole to go to.
    [{ scale: 2, kind: 1, 'heart-ly': 5_520, 'next-ly': 6_900 }, '5,520 LY TO THE HEART · NEAREST SUN 6,900 LY'],
    [{ scale: 2, kind: 2, 'heart-ly': 42 }, '42 LY TO THE HEART'],
    [{ scale: 2, kind: 2, 'heart-ly': 4.2 }, '4.2 LY TO THE HEART'],
    [{ scale: 2, kind: 1, 'heart-ly': 0.01 }, '632 AU TO THE HEART'],
    [{ scale: 2, kind: 1, 'heart-ly': 0.0002 }, '13 AU TO THE HEART'],
    [{ scale: 2, kind: 0, 'heart-ly': 9_000, 'next-ly': 6_900 }, '9,000 LY FROM THE MIDDLE · NEAREST SUN 6,900 LY'],
    [{ scale: 3, kind: 1, 'sun-au': 1.3, 'heart-ly': 26_000 }, '1.3 AU FROM ITS SUN · 26,000 LY TO THE HEART'],
    [{ scale: 3, kind: 0, 'sun-au': 1.3, 'heart-ly': 9_000 }, '1.3 AU FROM ITS SUN · 9,000 LY FROM THE MIDDLE'],
  ];
  for (const [readings, want] of lines) assert.equal(O.whereLine(m(readings)), want, `the line for ${JSON.stringify(readings)}`);
  assert.ok(!/HOME 0/.test(O.whereLine(m(lines[3][0]))), 'home in view: no home distance shown');
  // No line without its readings.
  assert.equal(O.whereLine([]), null, 'no readings: no line');
  // GALAXY MEANING M8a: the chart's words, only when the galaxy sends its chart readings (only while CHART.on: check-cyclical-chart-words
  // holds that), word for word; the nearest anchor's name rides on `chart-to`'s label.
  {
    const named = (pairs, name) => m(pairs).map((r) => (r.id === 'chart-to' ? { ...r, label: name } : r));
    const sys = { scale: 2, kind: 1, 'heart-ly': 26_000, 'next-ly': 6_900 };
    const chartLines = [
      [m({ scale: 1, kind: 1, 'galaxy-ly': 100_000, 'heart-suns': 4e6, 'chart-suns': 171, 'chart-anchors': 7 }), 'SPIRAL · 100,000 LY ACROSS · HEART 4.0 MILLION SUNS · 171 CHARTED SUNS OF 200 BILLION · 7 ANCHORS'],
      [m({ scale: 1, kind: 0, 'galaxy-ly': 32_000, 'heart-suns': 0, 'chart-suns': 0, 'chart-anchors': 0 }), 'DWARF · 32,000 LY ACROSS · NO HEART · 0 CHARTED SUNS OF 2 BILLION · NO ANCHORS'],
      [m({ scale: 1, kind: 2, 'galaxy-ly': 138_000, 'heart-suns': 6e8, 'chart-suns': 1, 'chart-anchors': 1 }), 'GIANT · 140,000 LY ACROSS · HEART 600.0 MILLION SUNS · 1 CHARTED SUN OF 2 TRILLION · 1 ANCHOR'],
      [named({ ...sys, 'chart-at': 0, 'chart-trunk': 0, 'chart-anchor': 0, 'chart-to': 3, 'chart-lane': -1 }, 'KESH'), "26,000 LY TO THE HEART · NEAREST SUN 6,900 LY · ON THE LEAD ARM'S TRUNK · 3 LANES TO KESH"],
      [named({ ...sys, 'chart-at': 0, 'chart-trunk': 2, 'chart-anchor': 0, 'chart-to': 1, 'chart-lane': -1 }, 'ORRO'), "26,000 LY TO THE HEART · NEAREST SUN 6,900 LY · ON THE THIRD ARM'S TRUNK · 1 LANE TO ORRO"],
      [named({ ...sys, 'chart-at': 0, 'chart-trunk': 0, 'chart-anchor': 1, 'chart-to': -1, 'chart-lane': -1 }, ''), '26,000 LY TO THE HEART · NEAREST SUN 6,900 LY · AT AN ANCHOR'],
      [named({ ...sys, 'chart-at': 1, 'chart-trunk': -1, 'chart-anchor': 0, 'chart-to': -1, 'chart-lane': 4_100 }, ''), '26,000 LY TO THE HEART · NEAREST SUN 6,900 LY · OFF THE LANES · NEAREST LANE 4,100 LY'],
      [named({ ...sys, 'chart-at': 2, 'chart-trunk': -1, 'chart-anchor': 0, 'chart-to': -1, 'chart-lane': -1 }, ''), 'UNCHARTED · NO FIX'],
      [named({ scale: 3, kind: 1, 'sun-au': 1.3, 'heart-ly': 26_000, 'chart-at': 2 }, ''), '1.3 AU FROM ITS SUN · UNCHARTED · NO FIX'],
    ];
    for (const [readings, want] of chartLines) assert.equal(O.whereLine(readings), want, `M8a: the line for ${JSON.stringify(readings.map((r) => [r.id, r.value, r.label ?? '']))}`);
    // And the component says it as it is.
    world.meters = chartLines[6][0];
    assert.ok(shown(NOW).includes(esc(chartLines[6][1])), 'M8a: the corner shows the SYSTEM line with its chart words');
    world.meters = [];
  }
  // M2: quiet.ts reads the layout's own measure for the sun visited, not another's: a cluster member and a loner in one galaxy.
  {
    const Q = require(path.join(OUT, 'lib/backdrops/cyclical/quiet.js'));
    const cluster = [[0, 0, 0], [5, 0, 0], [0, 6, 0], [0, 0, 7], [4, 4, 0]].map(([x, y, z]) => ({ x, y, z }));
    const systems = [...cluster, { x: 3000, y: 0, z: 0 }];
    const member = Q.quietReadings(systems, { system: 0 }, systems.length);
    const loner = Q.quietReadings(systems, { system: 5 }, systems.length);
    const value = (rs, id) => rs.find((r) => r.id === id)?.value;
    assert.equal(value(member, 'lonely'), 0, 'M2: a cluster member is crowded (lonely 0)');
    assert.equal(value(loner, 'lonely'), 1, 'M2: the loner 3,000 units out is quiet (lonely 1)');
    assert.ok(Math.abs(value(member, 'near3-ly') - 6 * 23) < 1e-9, `M2: the member's third nearest in LY (${value(member, 'near3-ly')})`);
    assert.ok(/NOTHING WITHIN/.test(O.whereLine(m({ scale: 2, kind: 1, 'heart-ly': 5000, 'next-ly': 60_000, ...Object.fromEntries(loner.map((r) => [r.id, r.value])) }))), 'M2: the loner reads quiet');
    assert.ok(/3 SUNS WITHIN/.test(O.whereLine(m({ scale: 2, kind: 1, 'heart-ly': 5000, 'next-ly': 115, ...Object.fromEntries(member.map((r) => [r.id, r.value])) }))), 'M2: the member reads crowded');
    assert.deepEqual(Q.quietReadings(systems, { system: 0, heart: {} }, systems.length), [], 'M2: TO THE HEART has no quiet words');
    assert.deepEqual(Q.quietReadings(systems, null, systems.length), [], 'M2: no visit, no quiet words');
  }
  assert.equal(O.whereLine(m({ scale: 0 })), null, 'cosmos without a view width: no line');
  assert.equal(O.whereLine(m({ scale: 0, 'view-ly': 0 })), null, 'a zero view: no line');
  assert.equal(O.whereLine(m({ scale: 1, kind: 1, 'galaxy-ly': 1e5 })), null, 'galaxy without its heart reading: no line');
  assert.equal(O.whereLine(m({ scale: 1, 'galaxy-ly': 1e5, 'heart-suns': 4e6 })), null, 'galaxy without its kind: no line');
  assert.equal(O.whereLine(m({ scale: 2, kind: 1 })), null, 'system without its distance: no line');
  assert.equal(O.whereLine(m({ scale: 2, 'heart-ly': 5000 })), null, 'system without its kind: no line');
  assert.equal(O.whereLine(m({ scale: 3, kind: 1, 'heart-ly': 5000 })), null, 'planet without its AU: no line');
  assert.equal(O.whereLine(m({ scale: 0, 'view-ly': 93e9, 'home-ly': Number.NaN, place: 0 })), 'IN A VOID', 'a junk reading is left out');
  assert.equal(O.whereLine(m({ scale: 0, 'view-ly': 93e9 })), null, 'a view and nothing else: its width stands with the universe\'s, so no line here');
  // The component: its own line under the title, the clock and the galaxy line, above the time scale, never among the meters.
  world.values = { readout: 'on', minutes: 60 };
  world.meters = [{ id: 'entropy', value: 37, history: [] }, { id: 'potential', value: 100, history: [] }, { id: 'friction', value: 4, history: [] }, ...m({ scale: 0, 'view-ly': 93e9, place: 1, 'home-ly': 12e9 }).map((x) => ({ ...x, history: [] }))];
  const text = O.whereLine(world.meters, 0.33);
  assert.equal(text, 'ON A THREAD · HOME 4.0 BILLION LY', 'a third of the way round the galaxies are drawn as far apart as they are, so the screen holds a POINT B of it');
  const withLine = shown(NOW);
  const tag = `<div data-cyclical-where="">${esc(text)}</div>`;
  assert.equal((withLine.match(/data-cyclical-where/g) ?? []).length, 1, 'the line once');
  const clockEnd = withLine.indexOf('</div>', withLine.indexOf('data-cyclical-clock'));
  assert.ok(withLine.includes(tag) && withLine.indexOf(tag) === clockEnd + '</div>'.length, 'its own div straight under the clock line, not among the meters');
  assert.ok(withLine.indexOf(tag) < withLine.indexOf('data-time-scale'), 'above the time scale');
  assert.ok(!/<div data-cyclical-clock="">[^<]*VIEW/.test(withLine), 'the clock and meters line does not carry it');
  assert.ok(withLine.startsWith(LABEL) && withLine.includes('max-sm:hidden'), 'inside the label, which is hidden under 640 wide');
  // Inside a galaxy: both paces named; a galaxy never older than its universe; one from another cycle says so.
  {
    const K = require(path.join(OUT, 'lib/backdrops/cyclical/cosmology.js'));
    const YEAR = 31_557_600;
    const universe = (27.8e6 * YEAR);
    assert.equal(O.paceLine(0.33, false, null, universe), '1 S = 28 MILLION YEARS', 'on the web the one pace');
    assert.equal(O.paceLine(0.33, true, 86_400, universe), 'ITS WORLDS 1 S = 1 DAY · THE UNIVERSE 1 S = 28 MILLION YEARS', 'inside, each with what it is the pace of');
    // ONE WORLD CLOCK: run back, the corner says REPLAY and F is greyed on the page; forwards, and on the web, neither.
    const lineAt = (rate, then) => O.readoutAt(Date.UTC(2026, 11, 22), 60, [{ id: 'friction', value: 60 }, ...(rate === null ? [] : [{ id: 'galaxy-rate', value: rate }])], 1, false, then);
    assert.equal(O.paceLine(0.33, true, -86_400, universe), 'ITS WORLDS REPLAY · 1 S = 1 DAY · THE UNIVERSE 1 S = 28 MILLION YEARS', 'run back: REPLAY');
    assert.deepEqual([lineAt(-86_400).then, lineAt(null, true).then, lineAt(86_400).then, lineAt(null).then], ['F ■■■··', 'F ■■■··', null, null], 'F is of a moment gone by while the worlds run back, or the strip is dragged back, and only then');
    assert.ok(lineAt(-86_400).status.endsWith('F ■■■··'), 'and no word is put to it');
    {
      const kept = world.meters;
      world.meters = [...kept.filter((x) => x.id !== 'galaxy-rate'), { id: 'galaxy-rate', value: -86_400, history: [] }];
      const page = shown(NOW);
      world.meters = kept;
      assert.ok(/<div data-cyclical-clock="">[^<]*<span class="time-scale" data-cyclical-then="">F [■·]+<\/span><\/div>/.test(page), 'on the page F alone is grey');
      assert.ok(!shown(NOW).includes('data-cyclical-then'), 'and not when time goes forwards');
    }
    // The other way of each (`BACK_WORDS`): BACKWARDS, and F says THEN.
    Object.assign(O.BACK_WORDS, { replay: false, then: true });
    assert.equal(O.paceLine(0.33, true, -86_400, universe), 'ITS WORLDS BACKWARDS · 1 S = 1 DAY · THE UNIVERSE 1 S = 28 MILLION YEARS', 'without the word: BACKWARDS');
    const bars = (rate) => O.readoutAt(Date.UTC(2026, 11, 22), 60, [{ id: 'friction', value: 60 }, ...(rate === null ? [] : [{ id: 'galaxy-rate', value: rate }])]).status;
    assert.ok(bars(-86_400).endsWith('F ■■■·· THEN') && bars(86_400).endsWith('F ■■■··') && bars(null).endsWith('F ■■■··'), `F is marked while the worlds run back, and only then: ${bars(-86_400)}`);
    assert.ok(O.readoutAt(Date.UTC(2026, 11, 22), 60, [{ id: 'friction', value: 60 }], 1, false, true).status.endsWith('F ■■■·· THEN'), 'and where the strip is dragged back to a moment gone by');
    Object.assign(O.BACK_WORDS, { replay: true, then: false });
    assert.equal(O.paceLine(0.33, true, 3_600, 3_600), 'ITS WORLDS AND THE UNIVERSE 1 S = 1 HOUR', 'one pace for both, said once');
    assert.equal(O.paceLine(0.33, true, null, universe * 60), 'THE UNIVERSE 1 S = 1.7 BILLION YEARS', "sped up: the universe's");
    assert.equal(O.paceLine(0.88, true, 86_400, 0), 'ITS WORLDS 1 S = 1 DAY · THE UNIVERSE TIME STOPPED · NO YEARS LEFT TO COUNT', 'through POINT B');
    assert.equal(O.paceLine(0.95, true, 86_400, 0), '1 S = —', 'no measurement: neither');
    const fading = { 'galaxy-stage': 3, 'galaxy-years': 10.1e9, 'galaxy-cycle': 411 };
    const line = (more, moment) => O.galaxyLines(m({ scale: 1, ...fading, ...more }), moment).galaxy;
    assert.equal(line({}, { n: 411, f: 0.4 }), 'THIS GALAXY · FADING · 10.1 BILLION YEARS IN');
    assert.equal(line({}, { n: 412, f: 0.27 }), 'THIS GALAXY · FROM CYCLE 411 · FADING', 'stayed in past the turn (AGE 2.1 BILLION beside 10.1 BILLION YEARS IN, 2026-12-22)');
    assert.equal(line({ 'galaxy-cycle': -1 }, { n: 412, f: 0.4 }), 'THIS GALAXY · FROM A SAVED SCENE · FADING');
    assert.equal(line({}, { n: 411, f: 0.3 }), 'THIS GALAXY · FADING', `never older than its universe (${K.ageAt(0.3)})`);
    const near2 = { scale: 1, kind: 0, 'galaxy-ly': 46_000, 'heart-suns': 0, 'here-place': 0, 'here-count': 4, 'near-galaxy-ly': 588e6, pull: 0.9, 'pull-from': 0 };
    assert.equal(line({}, { n: 411, f: 0.95 }), 'THIS GALAXY · FADING', 'where the universe has no age to give, nor has it (`— IN`, 2026-12-22)');
    assert.equal(O.whereLine(m({ scale: 3, kind: 1, 'sun-au': 1.3, 'heart-ly': 26_000 }), 0.95), null, 'nor a distance (`— FROM ITS SUN`)');
    assert.match(O.whereLine(m({ ...near2, 'galaxy-stage': 5 }), 0.5), / · TAKEN BY ITS HOLE$/, 'swallowed: not still pulled toward it');
    const dark = { scale: 2, kind: 1, 'heart-ly': 26_000, 'next-ly': 3_300, lonely: 0.1, 'near3-ly': 3_300 };
    assert.equal(O.whereLine(m({ ...dark, 'galaxy-stage': 0 }), 0.22), null, 'before it lights there is no galaxy to be so far from the heart of, and no suns to count');
    assert.match(O.whereLine(m({ ...dark, 'galaxy-stage': 1 }), 0.3), /NEAREST SUN 3,300 LY · 3 SUNS WITHIN 3,300 LY$/, 'and counted after');
    // Distances between galaxies, measured at the moment.
    const near = { scale: 1, kind: 1, 'galaxy-ly': 100_000, 'heart-suns': 4e6, 'here-place': 2, 'here-count': 31, 'near-galaxy-ly': 93e6 };
    assert.match(O.whereLine(m(near), 0.6), /NEAREST GALAXY 93 MILLION LY/, 'at the widest');
    assert.match(O.whereLine(m(near), 0.86), /NEAREST GALAXY 31 MILLION LY/, 'at POINT B a third of it');
    assert.ok(!/NEAREST GALAXY/.test(O.whereLine(m(near), 0.0005)), 'the universe still smaller than a galaxy: no neighbour nearer than its own edge');
    const kept = world.meters;
    world.meters = m({ scale: 1, ...fading, 'galaxy-rate': 86_400 }).map((x) => ({ ...x, history: [] }));
    const html = shown(NOW);
    assert.ok(html.includes(SCALE('ITS WORLDS 1 S = 1 DAY · THE UNIVERSE 1 S = 28 MILLION YEARS')) && /THIS GALAXY · FROM CYCLE 411 · FADING/.test(html), 'and the corner says them');
    world.meters = kept;
  }
  // It follows the scale: COSMOS with no view reading draws none.
  world.meters = world.meters.filter((x) => x.id !== 'view-ly');
  assert.ok(!shown(NOW).includes('data-cyclical-where'), 'no readings for the scale: no line drawn');
}

// GL6a (GALAXY-LIFE 6.2, OUT AND BACK): at the cosmos scale, the universe's true width on its own line straight under the where
// line, word for word the section's table at its minutes; inside a galaxy, or before the scale reading, none.
{
  const m = (pairs) => Object.entries(pairs).map(([id, value]) => ({ id, value }));
  const strips = [{ id: 'entropy', value: 37, history: [] }, { id: 'potential', value: 100, history: [] }, { id: 'friction', value: 4, history: [] }];
  world.values = { readout: 'on', minutes: 60 };
  const at = (share) => C.CYCLE_EPOCH + 24 * 60 * 60_000 + Math.round(share * 60 * 60_000);
  const TABLE = [
    [0.25, 'IN VIEW 31 OF 61 BILLION LIGHT-YEARS · SPREADING OUT'],
    [0.5, 'IN VIEW 31 OF 90 BILLION LIGHT-YEARS · SPREADING OUT'],
    [0.6, 'IN VIEW 31 OF 93 BILLION LIGHT-YEARS · AT ITS WIDEST'],
    [0.72, 'IN VIEW 31 OF 64 BILLION LIGHT-YEARS · DRAWING IN'],
    [0.78, 'IN VIEW 31 OF 43 BILLION LIGHT-YEARS · DRAWING IN'],
    [0.88, 'ALL 31 BILLION LIGHT-YEARS IN VIEW · POINT B'],
  ];
  world.meters = [...strips, ...m({ scale: 0, 'view-ly': 93e9, place: 1 }).map((x) => ({ ...x, history: [] }))];
  for (const [share, words] of TABLE) {
    const html = shown(at(share));
    const where = `<div data-cyclical-where="">${esc(O.whereLine(world.meters, share))}</div>`;
    const tag = `<div data-cyclical-width="">${esc(words)}</div>`;
    assert.equal((html.match(/data-cyclical-width/g) ?? []).length, 1, `at ${share}: the width line once`);
    assert.ok(html.includes(where + tag), `at ${share}: "${words}", straight under the where line (${html.slice(html.indexOf('data-cyclical-where'), html.indexOf('data-cyclical-where') + 160)})`);
  }
  // NO SCALE: the corner through the end and the start. Every measurement gone from THAT IS THIS (f 0.92), NO SCALE from ONE
  // HORIZON to the turn, then all of them back together; what is not a measurement stays.
  world.meters = [...strips, ...m({ scale: 0, 'view-ly': 93e9, place: 2, knot: 41, 'home-ly': 12e9, 'ruler-ly': 5 }).map((x) => ({ ...x, history: [] }))];
  const rows = (share) => {
    const html = shown(at(share));
    const row = (name) => new RegExp(`<div data-cyclical-${name}="">([^<]*)</div>`).exec(html)?.[1] ?? null;
    return [row('clock').replace(/ · E .*/, ''), row('where'), row('width'), /data-time-scale="">([^<]*)</.exec(html)[1], html.includes('data-cyclical-ruler')];
  };
  // One line for the view and the width (2026-12-22: they stood on two, unexplained), and HOME measured with it.
  const near = (home) => `IN KNOT 41 · HOME ${home} LY`;
  const NONE = 'IN KNOT 41';
  assert.deepEqual(rows(0.9), ['TIME — · AGE 60.1 BILLION YEARS', near('4.0 BILLION'), 'ALL 31 BILLION LIGHT-YEARS IN VIEW · POINT B', 'TIME STOPPED · NO YEARS LEFT TO COUNT', true], 'POINT B: only the time has stopped');
  assert.deepEqual(rows(0.93), ['TIME — · AGE —', NONE, 'WIDTH —', '1 S = —', false], 'THAT IS THIS: no measurement anywhere');
  for (const share of [0.98, 0.999]) assert.deepEqual(rows(share), ['TIME — · AGE — · NO SCALE', NONE, 'WIDTH —', '1 S = —', false], `NO SCALE at ${share}`);
  // The next cycle opens with every measurement back, racing with the flight out, all of it in view at each second.
  const race = Array.from({ length: 16 }, (_, s) => rows(1 + s / 3600));
  assert.deepEqual(race[0].slice(0, 3), ['TIME 00:00 · AGE 0 SECONDS', near('0'), 'ALL 1 LIGHT-YEAR IN VIEW · THE SPREAD · NOT TO SCALE'], 'the turn: from nothing');
  for (const row of race) assert.match(row[2], /^ALL .* IN VIEW · THE SPREAD · NOT TO SCALE$/, `the whole of it (${row[2]})`);
  assert.equal(new Set(race.slice(0, 15).map((row) => row[2])).size, 15, `WIDTH says another figure every second of the flight (${race.map((row) => row[2]).join(' | ')})`);
  // (With the hot soup the first year is not out till 4:22 of the hour: a millionth of a second is still to come.)
  const { SOUP } = require(path.join(OUT, 'lib/backdrops/cyclical/soup.js'));
  assert.deepEqual([race[15][0], race[15][2]], [`TIME 00:15 · AGE ${SOUP.on ? '&lt; 0.000001 SECONDS' : '1 YEAR'}`, 'ALL 2.0 BILLION LIGHT-YEARS IN VIEW · THE SPREAD · NOT TO SCALE'], 'and the flight over, the first year is out');
  assert.equal(rows(0.33)[3], '1 S = 28 MILLION YEARS', 'what a second is worth, from dawn on');
  world.meters = [...strips, ...m({ scale: 1, 'galaxy-ly': 9e4 }).map((x) => ({ ...x, history: [] }))];
  assert.ok(!shown(at(0.25)).includes('data-cyclical-width'), 'inside a galaxy: no width line');
  world.meters = strips;
  assert.ok(!shown(at(0.25)).includes('data-cyclical-width'), 'before the scale reading: no width line');
  console.log('GL6a: the width line at the cosmos scale, the table word for word at six minutes, none inside a galaxy');
}

// SCALE-STRETCH M2, THE RULER: 120,000 LY at the top, 300 M at the bottom, a tick per factor of ten, the families in order, and
// the marker where the view's width is ('ruler-ly'), drawn down the right edge only with the readout.
{
  const m = (pairs) => Object.entries(pairs).map(([id, value]) => ({ id, value }));
  const LY = O.LY_M;
  assert.equal(O.rulerAt(120_000 * LY), 0, 'the ruler: 120,000 LY at the top');
  assert.equal(O.rulerAt(300), 1, 'the ruler: 300 M at the bottom');
  assert.equal(O.rulerAt(93e9 * LY), 0, 'the ruler: the cosmos, wider than the top, held at the top');
  assert.equal(O.rulerAt(1), 1, 'the ruler: under 300 M, held at the bottom');
  for (let e = 3; e < 21; e += 1) assert.ok(O.rulerAt(10 ** e) > O.rulerAt(10 ** (e + 1)), `the ruler: wider is higher (1e${e} M)`);
  assert.equal(O.RULER_TICKS.length, 21, `the ruler: a tick per factor of ten and its two ends (${O.RULER_TICKS.length})`);
  const families = [[100_000 * LY, 'GALAXY'], [5 * LY, 'BETWEEN SUNS'], [1.5e11, 'SYSTEM'], [7.7e8, 'WORLD AND MOONS'], [1.27e7, 'WORLD'], [1_000, 'GROUND']];
  for (const [mm, want] of families) assert.equal(O.rulerBand(mm), want, `the ruler: ${mm} M is ${want}`);
  assert.deepEqual(O.RULER_NAMES.map((n) => n.name), ['GALAXY', 'BETWEEN SUNS', 'SYSTEM', 'WORLD AND MOONS', 'WORLD', 'GROUND'], 'the ruler: the families, widest first');
  for (let i = 1; i < O.RULER_NAMES.length; i += 1) assert.ok(O.RULER_NAMES[i].at > O.RULER_NAMES[i - 1].at, 'the ruler: each name below the wider one');
  assert.equal(O.rulerMark([]), null, 'the ruler: no reading, no marker');
  const mark = O.rulerMark(m({ 'ruler-ly': 5 }));
  assert.ok(mark !== null && mark.band === 'BETWEEN SUNS' && Math.abs(mark.at - O.rulerAt(5 * LY)) < 1e-12, 'the ruler: 5 LY across marks BETWEEN SUNS');
  world.values = { readout: 'on', minutes: 60 };
  world.meters = [{ id: 'entropy', value: 37, history: [] }, ...m({ scale: 2, kind: 1, 'heart-ly': 26_000, 'ruler-ly': 5 }).map((x) => ({ ...x, history: [] }))];
  const drawn = shown(NOW);
  assert.equal((drawn.match(/data-cyclical-ruler=/g) ?? []).length, 1, 'the ruler: drawn once with the readout');
  assert.ok(drawn.includes('data-ruler-band="BETWEEN SUNS"') && drawn.includes(`data-ruler-at="${O.rulerAt(5 * LY).toFixed(4)}"`), 'the ruler: its marker at the view\'s width');
  assert.equal((drawn.match(/cyclical-ruler-tick/g) ?? []).length, O.RULER_TICKS.length, 'the ruler: every tick drawn');
  assert.ok(drawn.includes('class="cyclical-ruler z-backdrop max-sm:hidden" aria-hidden="true" data-cyclical-ruler=""'), 'the ruler: hidden under 640 wide, and from readers');
  world.meters = world.meters.filter((x) => x.id !== 'ruler-ly');
  assert.ok(!shown(NOW).includes('data-cyclical-ruler'), 'the ruler: none without its reading');
  world.values = { readout: 'off', minutes: 60 };
  world.meters = [...world.meters, ...m({ 'ruler-ly': 5 }).map((x) => ({ ...x, history: [] }))];
  assert.ok(!shown(NOW).includes('data-cyclical-ruler'), 'the ruler: none with READOUT off');
}

console.log('check-cyclical-readout: OK (C2: the act in the title, the age on the clock line, the line said under the title, none with READOUT off, fading by opacity and only with motion welcome; distance line: every line of the table from fixed readings, the unit steps, none without its readings, under the clock inside the label; first paint empty; only CYCLICAL OMEGA with READOUT on; push 4b: a two-line label above the windows, clicks through, hidden under 640 wide; title, clock and five-cell strips word for word; the CYCLE length and its default; empty bars before the meters; TIME — at POINT B; type only; push 1: the time scale under the label, dim, its words, the CYCLE length, x1M and paused; PARALLEL: the label names the main timeline, panes 2 to 4 in the sky at their corners)');
