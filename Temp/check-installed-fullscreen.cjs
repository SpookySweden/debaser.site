/*
 * R1202-10: the installed desktop app opens fullscreen on its first press (app/lib/ui/installed-fullscreen.ts).
 * (run from the root):
 *   npx tsc app/lib/ui/installed-fullscreen.ts --outDir Temp/installed-fullscreen-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --strict --lib es2020,dom
 *   node Temp/check-installed-fullscreen.cjs
 *
 * What it pins, against a stand-in window, page and fullscreen (the real browser drive is scripts/drive-installed-fullscreen.cjs):
 * only an installed desktop window arms (not a tab, not a touch screen, not /m); the window grows to the screen once a run; the
 * first click or key goes fullscreen, never Esc or F11 or a press on a fullscreen key of its own, and only after the press has
 * reached its target (a bubbling listener on the window); a picture fullscreen on top and back is not leaving; leaving is kept
 * for the run (a new page in the same run doesn't arm).
 */
const assert = require('node:assert/strict');
const path = require('node:path');

const OUT = path.join(__dirname, 'installed-fullscreen-out');
const modPath = path.join(OUT, 'installed-fullscreen.js');

class Element {
  constructor(matches) { this.matchesSel = matches; }
  closest() { return this.matchesSel ? this : null; }
}

function world({ standalone = true, fine = true, pathName = '/forum', session = {} } = {}) {
  const listeners = { window: {}, document: {} };
  const add = (where) => (type, fn, capture) => { (listeners[where][type] ??= []).push({ fn, capture: capture === true }); };
  const remove = (where) => (type, fn) => { listeners[where][type] = (listeners[where][type] ?? []).filter((l) => l.fn !== fn); };
  const store = { ...session };
  const calls = { moveTo: 0, resizeTo: null, requests: 0, exits: 0 };
  const html = { requestFullscreen: () => { calls.requests += 1; doc.fullscreenElement = html; fire('document', 'fullscreenchange'); return Promise.resolve(); } };
  const doc = {
    fullscreenElement: null,
    fullscreenEnabled: true,
    documentElement: html,
    exitFullscreen: () => { calls.exits += 1; doc.fullscreenElement = null; fire('document', 'fullscreenchange'); return Promise.resolve(); },
    addEventListener: add('document'),
    removeEventListener: remove('document'),
  };
  const win = {
    matchMedia: (q) => ({ matches: q.includes('display-mode: standalone') ? standalone : q.includes('pointer: fine') ? fine : false }),
    location: { pathname: pathName },
    sessionStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } },
    screen: { availWidth: 3440, availHeight: 1400 },
    moveTo: () => { calls.moveTo += 1; },
    resizeTo: (w, h) => { calls.resizeTo = [w, h]; },
    addEventListener: add('window'),
    removeEventListener: remove('window'),
  };
  function fire(where, type, event = {}) { for (const l of [...(listeners[where][type] ?? [])]) l.fn(event); }
  globalThis.window = win;
  globalThis.document = doc;
  globalThis.Element = Element;
  delete require.cache[modPath];
  delete require.cache[path.join(OUT, 'whole-site-fullscreen.js')];
  const mod = require(modPath);
  return { mod, calls, store, doc, html, listeners, fire };
}
const flush = () => new Promise((r) => setImmediate(r));

(async () => {
  const { installedDesktopWindow, pressGoesFullscreen } = world().mod;
  // The window rules.
  assert.equal(installedDesktopWindow({ standalone: true, desktopPointer: true, path: '/forum' }), true, 'an installed desktop window arms');
  assert.equal(installedDesktopWindow({ standalone: false, desktopPointer: true, path: '/forum' }), false, 'a browser tab never');
  assert.equal(installedDesktopWindow({ standalone: true, desktopPointer: false, path: '/forum' }), false, 'a touch screen never');
  assert.equal(installedDesktopWindow({ standalone: true, desktopPointer: true, path: '/m' }), false, 'the phone pages never');
  assert.equal(installedDesktopWindow({ standalone: true, desktopPointer: true, path: '/m/forum' }), false, 'the phone pages never');
  assert.equal(installedDesktopWindow({ standalone: true, desktopPointer: true, path: '/media' }), true, '/media is not /m');
  console.log('  ok  only an installed desktop window arms: not a tab, a touch screen or /m');
  // The press rules.
  assert.equal(pressGoesFullscreen({ kind: 'pointer', onFullscreenKey: false }), true, 'a click goes fullscreen');
  assert.equal(pressGoesFullscreen({ kind: 'key', key: 'a', onFullscreenKey: false }), true, 'a key goes fullscreen');
  assert.equal(pressGoesFullscreen({ kind: 'key', key: 'Escape', onFullscreenKey: false }), false, 'Esc is a way out, never in');
  assert.equal(pressGoesFullscreen({ kind: 'key', key: 'F11', onFullscreenKey: false }), false, 'F11 is a way out, never in');
  assert.equal(pressGoesFullscreen({ kind: 'pointer', onFullscreenKey: true }), false, 'a fullscreen key does its own thing');
  console.log('  ok  a click or key goes in; Esc, F11 and a fullscreen key of its own never do');

  // The glue in a tab: nothing listens, nothing moves.
  {
    const w = world({ standalone: false });
    w.mod.armInstalledFullscreen();
    assert.equal((w.listeners.window.click ?? []).length + (w.listeners.window.keydown ?? []).length, 0, 'a tab: no press is watched');
    assert.equal(w.calls.moveTo, 0, 'a tab is never moved');
    console.log('  ok  a browser tab: nothing armed, the window not touched');
  }

  // The glue in an installed window.
  const w = world();
  w.mod.armInstalledFullscreen();
  assert.deepEqual(w.calls.resizeTo, [3440, 1400], 'the window grows to the screen at launch');
  assert.equal(w.calls.moveTo, 1, 'and moves to its corner');
  const watched = [...(w.listeners.window.click ?? []), ...(w.listeners.window.keydown ?? [])];
  assert.equal(watched.length, 2, 'a click and a key are watched');
  assert.ok(watched.every((l) => !l.capture), 'after the press reached its target (bubbling, not capture): the click lands first');
  w.fire('window', 'keydown', { key: 'Escape', target: new Element(false) });
  w.fire('window', 'click', { target: new Element(true) });
  assert.equal(w.calls.requests, 0, 'Esc and a click on a fullscreen key leave it a window');
  w.fire('window', 'click', { target: new Element(false) });
  await flush();
  assert.equal(w.calls.requests, 1, 'the first click puts the site fullscreen');
  assert.equal(w.doc.fullscreenElement, w.html, 'the whole site');
  w.fire('window', 'click', { target: new Element(false) });
  assert.equal(w.calls.requests, 1, 'later clicks change nothing');
  console.log('  ok  installed: grown to the screen, the first ordinary click goes fullscreen after reaching its target, once');

  // A picture on top and back is not leaving.
  const picture = {};
  w.doc.fullscreenElement = picture; w.fire('document', 'fullscreenchange');
  w.doc.fullscreenElement = w.html; w.fire('document', 'fullscreenchange');
  assert.equal(w.store['debaser.installed-fullscreen.left.v1'], undefined, 'a room or picture fullscreen on top, and back, is not leaving');
  console.log('  ok  a picture fullscreen on top of the site and back to it: still in, nothing remembered');

  // Leaving is kept for the run.
  w.doc.exitFullscreen();
  assert.equal(w.store['debaser.installed-fullscreen.left.v1'], '1', 'leaving is remembered for the run');
  const again = world({ session: { ...w.store } });
  again.mod.armInstalledFullscreen();
  assert.equal((again.listeners.window.click ?? []).length, 0, 'a reload in the same run: not armed');
  assert.equal(again.calls.moveTo, 0, 'and the window is not moved again');
  console.log('  ok  Esc / F11 / LEAVE: a window for the rest of the run, through a reload');

  // A key first, on another launch.
  const k = world();
  k.mod.armInstalledFullscreen();
  k.fire('window', 'keydown', { key: 'j', target: new Element(false) });
  assert.equal(k.calls.requests, 1, 'a key goes fullscreen too');
  console.log('  ok  a key first works as a click does');
  console.log('installed-fullscreen: PASS');
})().catch((error) => { console.error('FAILED:', error.message); process.exit(1); });
