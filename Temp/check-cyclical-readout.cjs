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
assert.ok(html.startsWith('<div class="cyclical-readout z-backdrop text-label" aria-hidden="true" data-cyclical-readout="">'), `the box: its class, its layer, its type, hidden from screen readers (${html.slice(0, 120)})`);
assert.ok(html.includes(`<div>${esc(lines.title)}</div>`), 'the title line');
assert.ok(html.includes(`<div data-cyclical-clock="">${esc(lines.clock)}</div>`), `the clock (${lines.clock})`);
for (const s of lines.strips) {
  assert.ok(html.includes(`<div class="cyclical-readout-strip"><span>${s.label}</span><span>${s.bar}</span></div>`), `the ${s.label} strip (${s.bar})`);
}
assert.equal((html.match(/cyclical-readout-strip/g) ?? []).length, 3, 'three strips');
assert.ok(html.includes('■■■■······') && html.includes('■■■■■■■■■■') && html.includes('··········'), 'the bars light their values');
assert.ok(!/<(svg|img|canvas)/.test(html), 'type only: nothing drawn');

// The CYCLE knob sets the clock's length; with none, the SPEC's default.
world.values = { readout: 'on', minutes: 120 };
assert.ok(shown(NOW).includes(esc(O.readoutAt(NOW, 120, world.meters).title)), 'a 120-minute CYCLE names its own phase');
world.values = { readout: 'on' };
assert.ok(shown(NOW).includes(esc(O.readoutAt(NOW, C.CYCLE_MINUTES.default, world.meters).title)), `no CYCLE value: the default ${C.CYCLE_MINUTES.default} minutes`);

// Before the sky has sent its numbers: empty bars.
world.meters = [];
const early = shown(NOW);
assert.equal((early.match(/<span>··········<\/span>/g) ?? []).length, 3, 'no meters yet: three empty bars');

// At POINT B the clock stops.
world.values = { readout: 'on', minutes: 60 };
const atB = C.CYCLE_EPOCH + 24 * 60 * 60_000 + Math.round(0.88 * 60 * 60_000);
assert.ok(shown(atB).includes('<div data-cyclical-clock="">TIME —</div>'), 'at POINT B: TIME —');

// Push 4: with PARALLEL on, the title shows once and each pane has its own line at its own corner.
assert.ok(!shown(NOW).includes('data-cyclical-pane'), 'PARALLEL OFF: no pane lines');
for (const k of [2, 3, 4]) {
  for (const spread of ['spread', 'step']) {
    world.values = { readout: 'on', minutes: 60, parallel: String(k), spread };
    const many = shown(NOW);
    const words = O.readoutAt(NOW, 60, null, k, spread === 'step');
    assert.equal(words.panes.length, k, `PARALLEL ${k}: ${k} pane lines`);
    assert.ok(many.includes('<div>CYCLICAL OMEGA</div>') && (many.match(/CYCLICAL OMEGA/g) ?? []).length === 1, `PARALLEL ${k}: the title once, alone`);
    assert.ok(many.includes(`<div data-cyclical-pane="0">${esc(words.panes[0])}</div>`), `PARALLEL ${k}: the first pane's line under the title (${words.panes[0]})`);
    for (let i = 1; i < k; i += 1) {
      const box = `<div class="cyclical-readout cyclical-readout-pane z-backdrop text-label" aria-hidden="true" data-cyclical-pane="${i}" style="--pane:${i / k}">${esc(words.panes[i])}</div>`;
      assert.ok(many.includes(box), `PARALLEL ${k} ${spread}: pane ${i}'s line at its own corner, ${i}/${k} of the way across (${words.panes[i]})`);
    }
    assert.equal((many.match(/cyclical-readout-strip/g) ?? []).length, 3, `PARALLEL ${k}: the three strips once`);
  }
}
world.values = { readout: 'on', minutes: 60, parallel: '4', spread: 'spread' };
const at15 = C.CYCLE_EPOCH + 24 * 60 * 60_000 + Math.round(0.15 * 60 * 60_000);
const spreadLines = O.readoutAt(at15, 60, null, 4, false).panes;
assert.ok(shown(at15).includes(esc(spreadLines[3])), 'the component shows the fourth');
assert.equal(new Set(spreadLines.map((line) => line.split(' · ')[1])).size, 4, `SPREAD: the four panes at four phases (${spreadLines.join(' / ')})`);

console.log('check-cyclical-readout: OK (first paint empty; only CYCLICAL OMEGA with READOUT on; title, clock and three strips word for word; the CYCLE length and its default; empty bars before the meters; TIME — at POINT B; type only; PARALLEL: the title once and a line at each pane\'s corner)');
