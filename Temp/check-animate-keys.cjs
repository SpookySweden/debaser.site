/*
 * ANIMATE's keys (SPEC-animate-ui.md, "Clip Studio Paint's keys", 2026-12-25): no key does two things, the tools are on Clip Studio Paint's
 * keys and a shared key goes round its tools, a key someone chose themselves stays theirs, and PIXEL MODE keeps Aseprite's keys as they were.
 * The keys pressed for real: `scripts/drive-animate-ui.cjs`.
 *   npx tsc app/lib/animate/actions.ts app/lib/animate/layers.ts app/lib/animate/timeline.ts app/lib/animate/selection.ts app/lib/animate/smart.ts app/lib/animate/sound.ts app/lib/animate/trace.ts app/lib/animate/picture.ts app/lib/animate/pixel-tools.ts app/lib/animate/pixel-select.ts app/lib/animate/pixel-effects.ts app/lib/animate/gifenc.d.ts --rootDir app/lib --outDir Temp/animate-keys-out --module commonjs --target es2022 --moduleResolution node --skipLibCheck --esModuleInterop --strictNullChecks
 */
const assert = require('node:assert/strict');
const path = require('node:path');

const load = (name) => require(path.join(__dirname, 'animate-keys-out', 'animate', `${name}.js`));
// A browser's store of settings, for what is kept and what is read back.
const kept = new Map();
global.localStorage = { getItem: (key) => kept.get(key) ?? null, setItem: (key, value) => void kept.set(key, value), removeItem: (key) => void kept.delete(key) };

const { allActions, keyOf, actionFor, toolKeyWords } = load('actions');
const { useStudio, updateSettings, loadStoredSettings, DEFAULT_SETTINGS } = load('store');
const { getEngine } = load('engine');
const { openToolsAt } = load('tools-box');
for (const name of ['layers', 'timeline', 'selection', 'smart', 'sound', 'trace', 'picture', 'pixel-tools', 'pixel-select']) load(name);
load('pixel-effects').installPixelEffects();

const DRAWING = useStudio.getState().project;
const PIXEL = { ...DRAWING, pixel: { tileGrid: 0 } };
const kind = (project) => useStudio.setState({ project });
const remap = (shortcuts) => updateSettings({ shortcuts });
/** Key to action, failing on a key that does two things. */
function table(what) {
  const out = {};
  for (const action of allActions()) {
    const key = keyOf(action);
    if (key === '') continue;
    assert.equal(out[key], undefined, `${what}: ${key} does both ${out[key]} and ${action.id}`);
    out[key] = action.id;
  }
  return out;
}
const press = (name) => {
  const action = actionFor(name);
  assert.ok(action, `${name} does something`);
  action.run();
  return useStudio.getState().tool;
};

// ── a drawing project: Clip Studio Paint's
const drawing = table('a drawing project');
const CSP = {
  p: 'tool.keys.pen',
  b: 'tool.keys.brush',
  e: 'tool.keys.erasers',
  g: 'tool.fill',
  w: 'tool.lasso',
  m: 'tool.keys.select',
  i: 'tool.eyedropper',
  h: 'tool.hand',
  r: 'view.right',
  '[': 'brush.smaller',
  ']': 'brush.bigger',
  x: 'tool.swap',
  'ctrl+z': 'edit.undo',
  'ctrl+y': 'edit.redo',
  'ctrl+shift+z': 'edit.redo2',
  'ctrl+=': 'view.in2',
  'ctrl+-': 'view.out2',
  'ctrl+0': 'view.fit2',
};
for (const [key, id] of Object.entries(CSP)) assert.equal(drawing[key], id, `${key} is ${id}`);
// What stood on those keys, and what it is on now. Each still has its row, which is what the menu and the remap screen are written from.
const MOVED = { 'tools.popup': 'f', 'view.flip': 'shift+m', 'range.in': 'alt+b' };
for (const [id, key] of Object.entries(MOVED)) assert.equal(drawing[key], id, `${id} moved to ${key}`);
const rows = new Set(allActions().map((action) => action.id));
for (const id of ['tool.ink', 'tool.pencil', 'tool.flat', 'tool.eraser', 'tool.pick', 'tool.fillbrush', 'tool.filleraser', 'tool.rect', ...Object.keys(MOVED)]) assert.ok(rows.has(id), `${id} still has a row of its own`);
assert.equal(new Set(allActions().map((action) => action.id)).size, allActions().length, 'and no row is there twice');
assert.equal(actionFor('ctrl++')?.id, 'view.in2', "CTRL and the numpad's + zoom in too");
assert.equal(actionFor('+')?.id, 'view.in');

// A shared key: the tool last used from it, then the next, round and round.
useStudio.setState({ tool: 'hand' });
assert.deepEqual(['p', 'p', 'p'].map(press), ['ink', 'pencil', 'ink'], 'P goes round the pens');
assert.deepEqual(['b', 'b', 'b'].map(press), ['flat', 'fillbrush', 'flat'], 'B goes round the brushes');
assert.deepEqual(['e', 'e', 'e'].map(press), ['eraser', 'filleraser', 'eraser'], 'E goes round the erasers');
assert.deepEqual(['m', 'm', 'm'].map(press), ['rect', 'lasso', 'rect'], 'M goes round the selections');
assert.deepEqual([press('g'), press('i'), press('h')], ['fill', 'pick', 'hand']);
getEngine().setTool('pencil');
assert.deepEqual([press('b'), press('p')], ['flat', 'pencil'], 'back on P: the pen last used, however it was picked');
assert.equal(toolKeyWords('fillbrush'), 'B OR Y', 'a tool names every key it is on');
useStudio.setState({ colour: '#111111', colour2: '#222222' });
press('x');
assert.deepEqual([useStudio.getState().colour, useStudio.getState().colour2], ['#222222', '#111111'], 'X swaps the two colours');

// ── a key someone chose themselves, from before today and after
remap({ 'tool.hand': 'b', 'layer.visible': 'x', 'tool.pencil': 'j', 'tool.shift': '', 'time.play': 'f' });
const theirs = table('remapped');
assert.deepEqual([theirs.b, theirs.x, theirs.j, theirs.f], ['tool.hand', 'layer.visible', 'tool.pencil', 'time.play'], 'their keys are theirs');
for (const id of ['tool.keys.brush', 'tool.swap', 'tools.popup']) assert.equal(keyOf(allActions().find((action) => action.id === id)), '', `${id} gives its key up, and keeps its row`);
assert.equal(theirs.p, 'tool.keys.pen', 'and nothing else moves');
// Read back by a new visit: settings kept before the tools had a box, and before these keys.
kept.set('debaser.animate.settings', JSON.stringify({ shortcuts: { 'tool.ink': 'p', 'tool.pencil': '' }, frameWidth: 40, full: true }));
loadStoredSettings();
const settings = useStudio.getState().settings;
assert.deepEqual([settings.frameWidth, settings.full, settings.tools], [40, false, DEFAULT_SETTINGS.tools], 'old settings are read, with what is new at its start');
assert.equal(table('an old key set').p, 'tool.ink', 'INK is still where they put it');
assert.equal(useStudio.getState().popup, null, 'and the tools are not opened for someone who never opened them');
kept.set('debaser.animate.settings', JSON.stringify({ tools: { open: true, x: 20, y: 60, w: 340, h: null } }));
loadStoredSettings();
assert.deepEqual(useStudio.getState().popup, { x: 20, y: 60 }, 'left open, they are open again where they stood');
useStudio.setState({ popup: null });
press('f');
assert.deepEqual(useStudio.getState().popup, { x: 20, y: 60, focus: true }, 'their key opens them there too');
press('f');
assert.deepEqual([useStudio.getState().popup, useStudio.getState().settings.tools.open], [null, false], 'and closes them');
// Never put anywhere: at the side of the sheet, whatever size they were given, and a reload finds them there.
updateSettings({ tools: { ...DEFAULT_SETTINGS.tools, w: 300 } });
press('f');
assert.equal(useStudio.getState().popup.side, true, 'the first time they open at the side of the sheet');
assert.deepEqual([useStudio.getState().settings.tools.x, useStudio.getState().settings.tools.w], [null, 300], 'which is not a place somebody chose');
loadStoredSettings();
assert.equal(useStudio.getState().popup.side, true, 'open there after a reload');
openToolsAt(100, 120);
assert.deepEqual(useStudio.getState().popup, { x: 100, y: 120, pen: true }, 'the right button brings them to the pen');
useStudio.setState({ popup: null });
remap({});

// ── PIXEL MODE: Aseprite's keys, and the rest, just as they were on 2026-12-24
kind(PIXEL);
const pixel = table('a pixel project');
const BEFORE = {
  '0': 'view.fit', b: 'tool.px.pencil', e: 'tool.px.eraser', g: 'tool.px.bucket', i: 'tool.px.pick', l: 'tool.px.line', u: 'tool.px.box',
  'shift+u': 'tool.px.oval', 'shift+e': 'tool.px.shade', m: 'px.select', q: 'px.lasso', w: 'px.wand', 'ctrl+a': 'px.all', 'ctrl+d': 'px.none',
  delete: 'px.delete', backspace: 'px.delete2', 'ctrl+c': 'px.copy', 'ctrl+x': 'px.cut', 'ctrl+v': 'px.paste', 'shift+h': 'px.flipx',
  'shift+v': 'px.flipy', 'shift+r': 'px.turnr', 'shift+l': 'px.turnl', arrowleft: 'px.left', arrowright: 'px.right', arrowup: 'px.up',
  arrowdown: 'px.down', 'shift+arrowleft': 'px.left8', 'shift+arrowright': 'px.right8', 'shift+arrowup': 'px.up8', 'shift+arrowdown': 'px.down8',
  x: 'px.swap', 'shift+p': 'px.outline', 'shift+c': 'px.replace', 'ctrl+u': 'px.hue', h: 'tool.hand', k: 'tool.pick', 'ctrl+z': 'edit.undo',
  'ctrl+y': 'edit.redo', 'ctrl+shift+z': 'edit.redo2', escape: 'edit.cancel', ']': 'brush.bigger', '[': 'brush.smaller', '=': 'view.in',
  '-': 'view.out', r: 'view.right', '`': 'view.full', '\\': 'view.sidepanel', "ctrl+'": 'ui.bigger', 'ctrl+;': 'ui.smaller', 'ctrl+s': 'file.save',
  'ctrl+o': 'file.open', 'shift+f': 'time.menu', '?': 'help.keys', 'shift+escape': 'help.close', 'ctrl+1': 'tag.layer.1', 'ctrl+2': 'tag.layer.2',
  'ctrl+3': 'tag.layer.3', 'ctrl+4': 'tag.layer.4', 'ctrl+5': 'tag.layer.5', 'ctrl+6': 'tag.layer.6', 'ctrl+7': 'tag.layer.7', 'ctrl+8': 'tag.layer.8',
  'ctrl+9': 'tag.layer.9', 'shift+t': 'tag.panel', 'shift+n': 'layer.new', 'shift+g': 'layer.folder', 'alt+arrowup': 'layer.moveup',
  'alt+arrowdown': 'layer.movedown', v: 'layer.visible', 'alt+l': 'layer.lock', 'alt+s': 'layer.solo', 'alt+delete': 'layer.delete',
  'ctrl+,': 'settings.panel', enter: 'time.play', '.': 'time.next', ',': 'time.prev', s: 'time.nextdrawing', a: 'time.prevdrawing', home: 'time.start',
  end: 'time.end', d: 'cel.new', 'shift+d': 'cel.copy', 'shift+delete': 'cel.delete', 'alt+.': 'cel.longer', 'alt+,': 'cel.shorter',
  'alt+1': 'cel.ones', 'alt+2': 'cel.twos', 'alt+3': 'cel.threes', insert: 'frame.insert', n: 'range.out', 'shift+b': 'range.clear', o: 'onion.toggle',
  'shift+o': 'onion.panel', 'ctrl+e': 'export.panel', 'shift+a': 'sound.panel', t: 'view.lighttable', 'shift+j': 'trace.back',
  'ctrl+i': 'picture.import',
};
for (const [key, id] of Object.entries(BEFORE)) assert.equal(pixel[key], id, `pixel mode: ${key} is still ${id}`);
const added = Object.keys(pixel).filter((key) => BEFORE[key] === undefined).sort();
assert.deepEqual(added, ['alt+b', 'ctrl+-', 'ctrl+0', 'ctrl+=', 'f', 'shift+m'], 'and only keys that did nothing there are new');
remap({ 'tool.px.pencil': 'd', 'cel.new': '' });
assert.equal(table('a pixel project, remapped').d, 'tool.px.pencil', 'a remap there holds too');
remap({});
kind(DRAWING);

console.log(`animate keys: ${Object.keys(drawing).length} in a drawing, ${Object.keys(pixel).length} in a pixel project, none twice; Clip Studio Paint's tools, remaps kept, Aseprite's as they were: OK`);
