/**
 * CYCLICAL OMEGA's corner readout, rendered (SPEC-starfield-2.md push 3, "The phase readout"; R1205-12): the component
 * itself, not only its words (check-cyclical section 10 holds the words). Held here:
 *   1. its first paint is empty (the clock is set in an effect), so the server's page and the browser's first render agree;
 *   2. it shows only while CYCLICAL OMEGA is the chosen background and its READOUT knob is on; any other background, or
 *      READOUT OFF, draws nothing;
 *   3. shown, it is the title line, the clock and the three strips, word for word what readout.ts says for that moment,
 *      at the CYCLE length the knob sets (the SPEC's default when the knob has none), with empty bars until the sky has
 *      sent its numbers; type only, hidden from screen readers, in the backdrop's layer and the site's small type.
 *
 * Compiled fresh on every run:
 *   npx tsc app/components/backdrops/CyclicalReadout.tsx --rootDir app --outDir Temp/cyclical-readout --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop
 *
 * The three stores it reads (the chosen background, the backgrounds' knob values, the sky's meters) are replaced by small
 * stand-ins before it loads, and React's two hooks are asked as the browser asks them after the first effect (the store's own
 * value, the clock already set): a server render alone shows only the empty first paint.
 */
const assert = require('node:assert/strict');
const path = require('node:path');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

const OUT = path.join(__dirname, 'cyclical-readout');

/** A module replaced before anything requires it (as Temp/check-owed-renders.cjs does). */
function stub(file, exports) {
  const resolved = require.resolve(path.join(OUT, file));
  require.cache[resolved] = { id: resolved, filename: resolved, loaded: true, exports: { __esModule: true, ...exports } };
}

const world = { id: 'cyclical', values: { readout: 'on', minutes: 60 }, meters: [] };
const noop = () => () => {};
stub('lib/ui/backdrop-slot.js', { backdropState: () => ({ id: world.id }), subscribeToBackdrop: noop });
stub('lib/backdrops/store.js', { backdropValues: (id) => (id === 'cyclical' ? world.values : {}), subscribeToBackdropScenes: noop });
stub('lib/backdrops/runtime.js', { backdropMeters: () => world.meters, serverMeters: () => [], subscribeToMeters: noop });

// The real readout.ts and cycle.ts, from the same compile: what the component must say.
const O = require(path.join(OUT, 'lib/backdrops/cyclical/readout.js'));
const C = require(path.join(OUT, 'lib/backdrops/cyclical/cycle.js'));
const CyclicalReadout = require('./cyclical-readout/components/backdrops/CyclicalReadout.js').default;

/** Renders it as a browser has it once the clock is set: `now` already NOW, each store read through its own value. */
function shown(NOW) {
  const realState = React.useState;
  const realStore = React.useSyncExternalStore;
  React.useState = (initial) => (initial === null ? [NOW, () => {}] : realState(initial));
  React.useSyncExternalStore = (subscribe, getSnapshot) => getSnapshot();
  try {
    return renderToStaticMarkup(React.createElement(CyclicalReadout));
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
const lines = O.readoutAt(NOW, 60, world.meters);
assert.match(lines.title, /^CYCLICAL OMEGA · CYCLE \d+ · FRICTION$/, `the moment is FRICTION (${lines.title})`);
// Push 4b (Luke: "3b", a small corner label above the windows): one box, two lines, on the label's layer and the player's
// screen field, hidden under 640 wide.
const LABEL = '<div class="cyclical-readout cyclical-readout-label z-sky-label frame bg-hardware text-label max-sm:hidden" aria-hidden="true" data-cyclical-readout="" data-sandbox-keep="">';
assert.ok(html.startsWith(LABEL), `the label: its class, its layer above the windows, the screen field, its type, hidden under 640 wide and from screen readers (${html.slice(0, 160)})`);
// SPEC-starfield-3 push 1: under them, small and dim, the time scale. A cycle stands for 100 billion years: at x1 on a 60-minute
// CYCLE one real second is 100e9 / 3600 = 27.8 million years.
const SCALE = (words) => `<div class="time-scale" data-time-scale="">${words}</div>`;
assert.equal(html, `${LABEL}<div data-cyclical-title="">${esc(lines.title)}</div><div data-cyclical-clock="">${esc(lines.status)}</div>${SCALE('1 S = 28 MILLION YEARS')}</div>`, 'two lines, the title, then the clock and the strips, and the time scale under them');
assert.equal(lines.status, `${lines.clock} · E ■■··· P ■■■■■ F ·····`, `the second line: the clock, then E, P and F as five-cell bars lit to their values (${lines.status})`);
assert.ok(!/<(svg|img|canvas)/.test(html), 'type only: nothing drawn');
// The layer and the click-through, from the stylesheet and the tokens (the drive proves them in a browser).
const fs = require('node:fs');
const css = fs.readFileSync(path.join(__dirname, '..', 'app', 'globals.css'), 'utf8');
const tokens = fs.readFileSync(path.join(__dirname, '..', 'app', 'theme', 'tokens.css'), 'utf8');
assert.match(/\.cyclical-readout \{[^}]*\}/.exec(css)?.[0] ?? '', /pointer-events: none;/, 'the readout lets every click through');
const layer = (name) => Number(new RegExp(`--z-index-${name}: (\\d+);`).exec(tokens)?.[1]);
assert.ok(layer('sky-label') === 99 && layer('float') === 99 && layer('panel-menu') === 99, 'the label shares the floating video\'s and the panel menu\'s layer (99, over the docked windows\' 98): mounted before them, they stay over it');

// The CYCLE knob sets the clock's length; with none, the SPEC's default.
world.values = { readout: 'on', minutes: 120 };
assert.ok(shown(NOW).includes(esc(O.readoutAt(NOW, 120, world.meters).title)), 'a 120-minute CYCLE names its own phase');
assert.ok(shown(NOW).includes(SCALE('1 S = 14 MILLION YEARS')), 'and its time scale is half as fast (100e9 / 7200 = 13.9 million years a second)');

// The time scale's words (`app/lib/backdrops/shared/time-scale.ts`, PORTABLE) and the cosmos's rate (`sandbox.ts`).
{
  const T = require(path.join(OUT, 'lib/backdrops/shared/time-scale.js'));
  const S = require(path.join(OUT, 'lib/backdrops/cyclical/sandbox.js'));
  const DAY = 86_400;
  const YEAR = 365.25 * DAY;
  const words = [
    [DAY, '1 S = 1 DAY'],
    [3 * DAY, '1 S = 3 DAYS'],
    [1, '1 S = 1 S'],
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
assert.ok(shown(atB).includes('<div data-cyclical-clock="">TIME — · E '), 'at POINT B: TIME —');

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

console.log('check-cyclical-readout: OK (first paint empty; only CYCLICAL OMEGA with READOUT on; push 4b: a two-line label above the windows, clicks through, hidden under 640 wide; title, clock and five-cell strips word for word; the CYCLE length and its default; empty bars before the meters; TIME — at POINT B; type only; push 1: the time scale under the label, dim, its words, the CYCLE length, x1M and paused; PARALLEL: the label names the main timeline, panes 2 to 4 in the sky at their corners)');
