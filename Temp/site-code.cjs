/**
 * For checks: the site's own files run in Node, and React's own renderer on a page just big enough for it. No browser, no new
 * package.
 *
 * - `siteCode({ standIns, plant })` gives a loader. A file is compiled as it is read, so a check never tests an old build.
 *   `standIns` names what is pretended, by its path from `app/` (no ending) or its package name; everything else is the real
 *   thing. `plant` is a fault put into one file as it is read (`{ file, from, to }`): the file itself is never touched, and a
 *   plant whose line is not there exactly once is an error, never a plant that "was not caught".
 * - `smallPage()` is the browser React needs. An error in an effect does here what it does in a browser: React lets go of the
 *   whole tree (`lost()`), and that is what took the page down on 2026-12-19.
 * - `everyPlant()` runs a check again once for each of its plants, and says which were caught.
 */
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const { spawnSync } = require('node:child_process');
const ts = require('typescript');

const ROOT = path.join(__dirname, '..');
const APP = path.join(ROOT, 'app');

function siteCode({ standIns = {}, plant = null } = {}) {
  const made = new Map();
  const nameOf = (file) => path.relative(APP, file).replace(/\\/g, '/').replace(/\.tsx?$/, '');
  const find = (base) => [`${base}.ts`, `${base}.tsx`, path.join(base, 'index.ts'), base].find((file) => fs.existsSync(file) && fs.statSync(file).isFile());
  const load = (file) => {
    const name = nameOf(file);
    if (Object.hasOwn(standIns, name)) return standIns[name];
    if (made.has(file)) return made.get(file).exports;
    let source = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
    if (plant !== null && plant.file === name) {
      if (source.split(plant.from).length !== 2) throw new Error(`the plant's line is not in ${name} exactly once: ${plant.from.slice(0, 80)}`);
      source = source.replace(plant.from, () => plant.to);
    }
    const { outputText } = ts.transpileModule(source, {
      fileName: file,
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
    });
    const module = { exports: {} };
    made.set(file, module);
    const near = Module.createRequire(file);
    const need = (asked) => {
      if (Object.hasOwn(standIns, asked)) return standIns[asked];
      if (!asked.startsWith('.')) return near(asked);
      const found = find(path.resolve(path.dirname(file), asked));
      if (found === undefined) throw new Error(`cannot find ${asked} from ${name}`);
      return /\.tsx?$/.test(found) ? load(found) : near(found);
    };
    new Function('module', 'exports', 'require', outputText)(module, module.exports, need);
    return module.exports;
  };
  return (name) => {
    const found = find(path.join(APP, name));
    if (found === undefined) throw new Error(`no app/${name}`);
    return load(found);
  };
}

/* --- a page just big enough for React ------------------------------------------------------------------------------- */

class Place extends EventTarget {
  constructor(page, type, name) {
    super();
    this.ownerDocument = page;
    this.nodeType = type;
    this.nodeName = name;
    this.childNodes = [];
    this.parentNode = null;
  }
  get firstChild() {
    return this.childNodes[0] ?? null;
  }
  get lastChild() {
    return this.childNodes.at(-1) ?? null;
  }
  get nextSibling() {
    return this.parentNode?.childNodes[this.parentNode.childNodes.indexOf(this) + 1] ?? null;
  }
  insertBefore(child, before) {
    child.parentNode?.removeChild(child);
    const at = before === null ? this.childNodes.length : this.childNodes.indexOf(before);
    this.childNodes.splice(at, 0, child);
    child.parentNode = this;
    return child;
  }
  appendChild(child) {
    return this.insertBefore(child, null);
  }
  removeChild(child) {
    const at = this.childNodes.indexOf(child);
    if (at < 0) throw new Error('that is not a child of this');
    this.childNodes.splice(at, 1);
    child.parentNode = null;
    return child;
  }
  contains(other) {
    for (let at = other; at; at = at.parentNode) if (at === this) return true;
    return false;
  }
  /** How React changes the words it has already drawn. */
  get nodeValue() {
    return this.nodeType === 3 ? this.data : null;
  }
  set nodeValue(text) {
    if (this.nodeType === 3) this.data = String(text);
  }
  get textContent() {
    return this.nodeType === 3 ? this.data : this.childNodes.map((child) => child.textContent).join('');
  }
  set textContent(text) {
    for (const child of [...this.childNodes]) this.removeChild(child);
    if (String(text) !== '') this.appendChild(this.ownerDocument.createTextNode(String(text)));
  }
}

class Thing extends Place {
  constructor(page, name, more) {
    super(page, 1, name.toUpperCase());
    this.tagName = name.toUpperCase();
    this.localName = name;
    this.namespaceURI = 'http://www.w3.org/1999/xhtml';
    this.attributes = new Map();
    this.dataset = {};
    this.style = { setProperty: () => undefined, removeProperty: () => undefined };
    Object.assign(this, more?.(name) ?? {});
  }
  setAttribute(name, value) {
    this.attributes.set(name, String(value));
  }
  getAttribute(name) {
    return this.attributes.get(name) ?? null;
  }
  hasAttribute(name) {
    return this.attributes.has(name);
  }
  removeAttribute(name) {
    this.attributes.delete(name);
  }
  getBoundingClientRect() {
    return { x: 0, y: 0, width: 320, height: 24, top: 0, left: 0, right: 320, bottom: 24 };
  }
  focus() {}
}

/**
 * `things(name)` gives an element what the component asks of it (a canvas's pen). Timers asked of `window` never run by
 * themselves: `tick(ms)` runs those set for that long, so a check waits for nothing.
 */
function smallPage({ things } = {}) {
  const page = new Place(null, 9, '#document');
  page.createElement = (name) => new Thing(page, name, things);
  page.createElementNS = (_space, name) => page.createElement(name);
  page.createTextNode = (data) => Object.assign(new Place(page, 3, '#text'), { data });
  page.documentElement = page.appendChild(page.createElement('html'));
  page.body = page.documentElement.appendChild(page.createElement('body'));
  Object.defineProperty(page, 'activeElement', { value: page.body });
  page.hidden = false;
  page.querySelector = () => null;

  let serial = 0;
  const timers = new Map();
  const frames = new Map();
  const set = (repeats) => (run, ms = 0) => {
    timers.set((serial += 1), { run, ms, repeats });
    return serial;
  };
  const kept = new Map();
  const window = new EventTarget();
  Object.assign(window, {
    document: page,
    navigator: globalThis.navigator,
    location: { protocol: 'about:', origin: 'https://debaser.site', href: 'https://debaser.site/' },
    HTMLIFrameElement: class {},
    localStorage: { getItem: (key) => kept.get(key) ?? null, setItem: (key, value) => void kept.set(key, String(value)), removeItem: (key) => void kept.delete(key) },
    screen: { width: 1440 },
    innerWidth: 1440,
    devicePixelRatio: 1,
    matchMedia: () => Object.assign(new EventTarget(), { matches: false }),
    getSelection: () => null,
    getComputedStyle: () => ({ getPropertyValue: () => '#ffd400' }),
    setTimeout: set(false),
    clearTimeout: (id) => void timers.delete(id),
    setInterval: set(true),
    clearInterval: (id) => void timers.delete(id),
    requestAnimationFrame: (run) => {
      frames.set((serial += 1), run);
      return serial;
    },
    cancelAnimationFrame: (id) => void frames.delete(id),
  });
  page.defaultView = window;
  window.window = window;
  window.self = window;
  window.top = window;
  const watcher = class {
    observe() {}
    disconnect() {}
  };
  Object.assign(globalThis, {
    window,
    document: page,
    localStorage: window.localStorage,
    getComputedStyle: window.getComputedStyle,
    requestAnimationFrame: window.requestAnimationFrame,
    cancelAnimationFrame: window.cancelAnimationFrame,
    MutationObserver: watcher,
    ResizeObserver: watcher,
    IS_REACT_ACT_ENVIRONMENT: true,
  });

  const React = require('react');
  const { createRoot } = require('react-dom/client');
  const box = page.body.appendChild(page.createElement('div'));
  const errors = [];
  const root = createRoot(box, { onUncaughtError: (error) => errors.push(error) });
  /** Does something as React does it: every change it makes is drawn, and its effects run, before this resolves. */
  const act = async (what) => {
    try {
      await React.act(async () => {
        await what();
      });
    } catch (error) {
      errors.push(...(error instanceof AggregateError ? error.errors : [error]));
    }
  };
  const all = (from = box) => from.childNodes.flatMap((child) => [child, ...all(child)]);
  return {
    window,
    act,
    errors,
    draw: (element) => act(() => root.render(element)),
    leave: () => act(() => root.unmount()),
    /** React let go of the whole tree: in a browser, "This page couldn't load". */
    lost: () => box.childNodes.length === 0,
    all,
    find: (right) => all().find((each) => each.nodeType === 1 && right(each)) ?? null,
    /** A press, as React hears it (its own props on the element). */
    press: (element) => act(() => element[Object.keys(element).find((key) => key.startsWith('__reactProps'))].onClick({ currentTarget: element, target: element })),
    tick: (ms) =>
      act(() => {
        for (const [id, timer] of [...timers]) {
          if (timer.ms !== ms || !timers.has(id)) continue;
          if (!timer.repeats) timers.delete(id);
          timer.run();
        }
      }),
    frame: (now) => {
      const due = [...frames.values()];
      frames.clear();
      for (const run of due) run(now);
    },
  };
}

/* --- plants ----------------------------------------------------------------------------------------------------------- */

/** The plant this run was asked for (`--plant=<name>`), or null. */
function plantAsked(plants) {
  const name = process.argv.find((each) => each.startsWith('--plant='))?.slice('--plant='.length);
  if (name === undefined) return null;
  if (!Object.hasOwn(plants, name)) throw new Error(`no plant called ${name}`);
  return plants[name];
}

/** `--plants`: the check run once for each plant, each in a process of its own; every one must turn it red. */
function everyPlant(check, plants) {
  if (!process.argv.includes('--plants')) return false;
  // Green with nothing planted first: a check already red would "catch" every plant, whatever it was.
  const clean = spawnSync(process.execPath, [check], { encoding: 'utf8' });
  if (clean.status !== 0) {
    console.log(`the check is red with nothing planted, so its plants prove nothing:\n${clean.stderr}${clean.stdout}`);
    process.exit(1);
  }
  let missed = 0;
  for (const name of Object.keys(plants)) {
    const run = spawnSync(process.execPath, [check, `--plant=${name}`], { encoding: 'utf8' });
    const said = `${run.stderr}${run.stdout}`.split('\n').map((line) => line.trim()).find((line) => /^(AssertionError|\w*Error\b)/.test(line)) ?? 'no word';
    const broken = said.includes("the plant's line is not in");
    if (run.status === 0 || broken) missed += 1;
    console.log(`  ${run.status === 0 ? 'MISSED' : broken ? 'BROKEN' : 'caught'} ${name}${run.status === 0 ? '' : `: ${said.replace(/^AssertionError \[ERR_ASSERTION\]: /, '').slice(0, 170)}`}`);
  }
  console.log(missed === 0 ? `all ${Object.keys(plants).length} plants caught` : `${missed} plants not caught`);
  process.exit(missed === 0 ? 0 : 1);
}

module.exports = { siteCode, smallPage, plantAsked, everyPlant, ROOT };
