/**
 * PREFERENCES' BACKGROUND list while a profile's look is worn (R1206-20), no browser, no DOM library. Held:
 *   1. his own A saved and B worn: A is the pressed row (aria-pressed and the filled key, no other row's); B carries the tag;
 *   2. nothing worn: A pressed, no row tagged; B worn when B is his own: nothing tagged;
 *   3. his own changed underneath while B is worn (the account's backgrounds arriving): the pressed row moves to C, B stays tagged;
 *   4. the tag's box is in every row in both states (only `invisible` changes, never `hidden`, never left out);
 *   5. the snapshot is the same object twice when nothing changed, and a new one after a wear, a take-off or a change of his own;
 *   6. the subscribe the list hands React fires when a look is worn and taken off (server rendering never subscribes), and the
 *      server snapshot is the snapshot;
 *   7. pressing a row through its own onClick ends the worn background and makes that row his own.
 * Rows are judged by their elements and data attributes, never by words found anywhere in the markup.
 * The component is rendered in Node with react-dom/server; sources are transpiled in memory, bare Node (no window).
 * PREFSWORN_COMPONENT_SRC / PREFSWORN_ROWS_SRC name other sources to test (Temp/mutate-prefs-backdrop-worn.cjs's plants).
 * Run: node Temp/check-prefs-backdrop-worn.cjs
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const ROOT = path.join(__dirname, '..');
const COMPONENT = path.join(ROOT, 'app', 'components', 'PreferencesWindow.tsx');
const ROWS = path.join(ROOT, 'app', 'lib', 'ui', 'backdrop-rows.ts');
const OVERRIDE = new Map([
  [COMPONENT, process.env.PREFSWORN_COMPONENT_SRC],
  [ROWS, process.env.PREFSWORN_ROWS_SRC],
]);

// The wraps go in before anything loads: compiled code reads these exports at call time.
const React = require('react');
const jsxRuntime = require('react/jsx-runtime');
const { renderToStaticMarkup } = require('react-dom/server');
const uses = [];
const pressed = new Map();
const realUse = React.useSyncExternalStore;
React.useSyncExternalStore = (subscribe, getSnapshot, getServerSnapshot) => {
  uses.push({ subscribe, getSnapshot, getServerSnapshot });
  return realUse(subscribe, getSnapshot, getServerSnapshot);
};
for (const name of ['jsx', 'jsxs']) {
  const real = jsxRuntime[name];
  jsxRuntime[name] = (type, props, key) => {
    if (type === 'button' && props && props['data-backdrop-option']) pressed.set(props['data-backdrop-option'], props.onClick);
    return real(type, props, key);
  };
}

const cache = new Map();
function resolveFile(base) {
  for (const ext of ['.ts', '.tsx', '/index.ts', '/index.tsx', '.js']) if (fs.existsSync(base + ext)) return base + ext;
  throw new Error('cannot resolve ' + base);
}
function load(file) {
  if (cache.has(file)) return cache.get(file).exports;
  const source = OVERRIDE.get(file) || file;
  const js = ts.transpileModule(fs.readFileSync(source, 'utf8'), {
    fileName: file,
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
  }).outputText;
  const mod = { exports: {} };
  cache.set(file, mod);
  const req = (id) => (id.startsWith('.') ? load(resolveFile(path.resolve(path.dirname(file), id))) : require(id));
  new Function('module', 'exports', 'require', js)(mod, mod.exports, req);
  return mod.exports;
}

const { BackdropChoice } = load(COMPONENT);
const slot = load(path.join(ROOT, 'app', 'lib', 'ui', 'backdrop-slot.ts'));
const rows = load(ROWS);
const IDS = slot.BACKDROPS.map((backdrop) => backdrop.id);
const [A, B, C] = ['sand', 'fluid', 'tile'];

/** Renders the list and reads each row by its elements. */
function render() {
  uses.length = 0;
  pressed.clear();
  const html = renderToStaticMarkup(React.createElement(BackdropChoice));
  const attrs = (tag) => Object.fromEntries([...tag.matchAll(/([\w-]+)="([^"]*)"/g)].map((m) => [m[1], m[2]]));
  const out = {};
  for (const m of html.matchAll(/<button((?:[^>"]|"[^"]*")*)>/g)) {
    const a = attrs(m[1]);
    if (a['data-backdrop-option']) out[a['data-backdrop-option']] = { pressed: a['aria-pressed'] === 'true', filled: /\bkey-fill\b/.test(a.class || ''), tag: null };
  }
  for (const m of html.matchAll(/<span((?:[^>"]|"[^"]*")*)>/g)) {
    const a = attrs(m[1]);
    const id = a['data-backdrop-worn-tag'];
    if (!id) continue;
    const classes = (a.class || '').split(/\s+/);
    assert.ok(out[id], `the tag of ${id} sits with its row`);
    out[id].tag = { shown: !classes.includes('invisible') && !classes.includes('hidden'), hidden: classes.includes('hidden') || classes.includes('sr-only') };
  }
  return out;
}

function setup(own, worn) {
  slot.wearBackdrop(null);
  slot.setBackdrop(own);
  if (worn) slot.wearBackdrop(worn);
}

function judge(view, { pressedId, taggedId }, label) {
  assert.deepEqual(Object.keys(view).sort(), [...IDS].sort(), `${label}: every background has its row`);
  for (const id of IDS) {
    const row = view[id];
    assert.equal(row.pressed, id === pressedId, `${label}: ${id} aria-pressed is ${id === pressedId}`);
    assert.equal(row.filled, id === pressedId, `${label}: ${id} filled key is ${id === pressedId}`);
  }
  for (const id of IDS) {
    const row = view[id];
    assert.ok(row.tag, `${label}: ${id} has its tag element in this state (its space is kept)`);
    assert.equal(row.tag.hidden, false, `${label}: ${id}'s tag is never display:none (the row would move)`);
    assert.equal(row.tag.shown, id === taggedId, `${label}: ${id} tag shown is ${id === taggedId}`);
  }
}

// 1.
setup(A, B);
judge(render(), { pressedId: A, taggedId: B }, 'A his own, B worn');
// 2.
setup(A, null);
judge(render(), { pressedId: A, taggedId: null }, 'nothing worn');
setup(B, B);
judge(render(), { pressedId: B, taggedId: null }, 'B his own and B worn');
// 3. The account's backgrounds arriving while B is worn.
setup(A, B);
slot.setBackdrop(C, 'account');
assert.equal(slot.backdropState().id, B, 'the worn one stays drawn');
judge(render(), { pressedId: C, taggedId: B }, 'his own changed underneath');

// 5. The snapshot.
setup(A, null);
const s1 = rows.backdropRowsSnapshot();
assert.equal(rows.backdropRowsSnapshot(), s1, 'the same object twice when nothing changed');
slot.wearBackdrop(B);
const s2 = rows.backdropRowsSnapshot();
assert.notEqual(s2, s1, 'a new snapshot after a wear');
assert.equal(rows.backdropRowsSnapshot(), s2, 'and stable again');
slot.setBackdrop(C, 'account');
const s3 = rows.backdropRowsSnapshot();
assert.notEqual(s3, s2, 'a new snapshot after a change of his own while worn');
slot.wearBackdrop(null);
const s4 = rows.backdropRowsSnapshot();
assert.notEqual(s4, s3, 'a new snapshot after a take-off');
slot.setBackdrop(A);
assert.notEqual(rows.backdropRowsSnapshot(), s4, 'a new snapshot after a change of his own');

// 6. The subscription the list hands React.
setup(A, null);
render();
assert.ok(uses.length >= 1, 'the list reads a store through useSyncExternalStore');
const use = uses[0];
assert.equal(use.getServerSnapshot, use.getSnapshot, 'the server snapshot is the snapshot, so a server render reads the store');
let heard = 0;
const off = use.subscribe(() => {
  heard += 1;
});
slot.wearBackdrop(B);
assert.equal(heard, 1, 'the listener fires when a look is worn');
slot.wearBackdrop(null);
assert.equal(heard, 2, 'and when it is taken off');
slot.setBackdrop(C, 'account');
assert.equal(heard, 3, 'and when his own changes');
off();
slot.wearBackdrop(B);
assert.equal(heard, 3, 'and not after it is let go');

// 7. Pressing a row.
setup(A, B);
render();
assert.equal(typeof pressed.get(A), 'function', 'a row has its own onClick');
pressed.get(A)();
assert.equal(slot.backdropState(), slot.savedBackdropState(), 'pressing his own row ends the worn background');
assert.equal(slot.backdropState().id, A);
judge(render(), { pressedId: A, taggedId: null }, 'after pressing his own row');
setup(A, B);
render();
pressed.get(B)();
assert.equal(slot.backdropState(), slot.savedBackdropState(), 'pressing the worn row ends the wearing too');
assert.equal(slot.savedBackdropState().id, B, 'and makes it his own');
judge(render(), { pressedId: B, taggedId: null }, 'after pressing the worn row');
setup(A, B);
render();
pressed.get(C)();
assert.equal(slot.savedBackdropState().id, C, 'pressing another row makes it his own');
assert.equal(slot.backdropState().id, C, 'and ends the wearing');

console.log('prefs-backdrop-worn: all held');
