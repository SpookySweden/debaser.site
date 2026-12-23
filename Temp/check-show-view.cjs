/**
 * SHOW VIEW (docs/lanes/show-and-true/), in node, on the real sky and the real themes:
 *   1. with SHOW down, a hole a reader dropped is in the picture; with it up (`showing` among the values) the picture is, cell for
 *      cell, the one with no hole dropped; the hole itself is still there, and drawn again when SHOW goes;
 *   2. with SHOW up a press drops no hole; with it down it does;
 *   3. with SHOW down the values change nothing: a picture with `showing: false` is the picture without the word;
 *   4. on every theme the large words (ink-bar on the hardware panel) stand at 7 to 1 or better;
 *   5. the stylesheet puts the page out of sight by `data-omega-show`, and an act's line under its name is the rest of its line.
 * The browser half is scripts/drive-show-view.cjs. `node Temp/check-show-view.cjs --plants`: each plant must be seen red.
 * Run: node Temp/check-show-view.cjs
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const ROOT = path.join(__dirname, '..');
const BD = path.join(ROOT, 'app', 'lib', 'backdrops');
const SIM = fs.readFileSync(path.join(BD, 'cyclical', 'sim.ts'), 'utf8').replace(/\r\n/g, '\n');
const THEMES = fs.readFileSync(path.join(ROOT, 'app', 'lib', 'ui', 'themes.ts'), 'utf8').replace(/\r\n/g, '\n');
const CSS = fs.readFileSync(path.join(ROOT, 'app', 'globals.css'), 'utf8').replace(/\r\n/g, '\n');

const made = new Map();
const resolve = (from, spec) => {
  const base = path.resolve(path.dirname(from), spec);
  return [`${base}.ts`, path.join(base, 'index.ts')].find((each) => fs.existsSync(each)) ?? base;
};
function load(file, instead) {
  if (made.has(file)) return made.get(file).exports;
  const name = path.relative(BD, file).replace(/\\/g, '/');
  const text = instead[name] ?? fs.readFileSync(file, 'utf8');
  const js = ts.transpileModule(text, { fileName: file, compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const mod = { exports: {} };
  made.set(file, mod);
  new Function('module', 'exports', 'require', js)(mod, mod.exports, (spec) => (spec.startsWith('.') ? load(resolve(file, spec), instead) : require(spec)));
  return mod.exports;
}

const W = 480;
const H_ = 270;
function sky(instead) {
  made.clear();
  const of = (name) => load(path.join(BD, name), instead);
  const [S, C, DEF, E, K, A] = ['cyclical/sim.ts', 'cyclical/cycle.ts', 'cyclical/def.ts', 'engine.ts', 'knobs.ts', 'cyclical/cosmology.ts'].map(of);
  S.AUTO.on = false;
  const tokens = fs.readFileSync(path.join(ROOT, 'app', 'theme', 'tokens.css'), 'utf8');
  const palette = {};
  for (const name of E.DYES) palette[name] = E.pixelFromHex(new RegExp(`--dye-${name}:\\s*(#[0-9a-fA-F]{6})`).exec(tokens)[1]);
  const real = C.CYCLE_EPOCH + (1169 + 0.45) * 3_600_000;
  S.CYCLICAL_CLOCK.now = () => real;
  S.CYCLICAL_CLOCK.perf = () => 1000;
  const values = { ...K.parseValues(DEF.CYCLICAL_DEF, {}), detail: 'low', pointer: 'hole' };
  const env = { w: W, h: H_, pointer: null, solids: [], random: () => 0.5, ground: E.pixelFromHex('#000000') };
  const state = S.cyclicalEngine.init(env, values);
  S.cyclicalEngine.step(state, values, env);
  const draw = (more) => {
    const pixels = new Uint32Array(W * H_);
    S.cyclicalEngine.render(state, { ...values, ...more }, pixels, palette, env);
    return pixels;
  };
  // (Twice before anything is compared: what the first picture keeps, the next ones use.)
  draw({});
  draw({});
  return { S, A, state, values, env, real, draw };
}

const differ = (a, b) => a.reduce((n, p, i) => n + (p !== b[i] ? 1 : 0), 0);
const luminance = (hex) => {
  const c = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};

/** Every claim; the text of a file may be swapped for a plant. */
function run({ sim = SIM, themes = THEMES, css = CSS, galaxy = {} } = {}) {
  const s = sky({ 'cyclical/sim.ts': sim });
  const bare = s.draw({});
  assert.equal(differ(bare, s.draw({})), 0, '3: the same moment is the same picture');
  assert.equal(differ(bare, s.draw({ showing: false })), 0, '3: SHOW down changes nothing');
  s.state.root.pokes.push({ kind: 'hole', x: s.state.root.cam.x, y: s.state.root.cam.y, at: s.real - 20_000 });
  const holed = s.draw({});
  assert.ok(differ(bare, holed) > 5, `1: a dropped hole is in the picture (${differ(bare, holed)} cells)`);
  assert.equal(differ(bare, s.draw({ showing: true })), 0, '1: with SHOW up the picture is the one with no hole');
  assert.equal(s.state.root.pokes.length, 1, '1: the hole is still there');
  assert.equal(differ(holed, s.draw({})), 0, '1: and drawn again when SHOW goes');
  s.state.root.pokes.length = 0;
  s.S.cyclicalEngine.press(s.state, 100, 100, { ...s.values, showing: true }, s.env);
  assert.equal(s.state.root.pokes.length, 0, '2: with SHOW up a press drops no hole');
  s.state.root.drag = null;
  s.S.cyclicalEngine.press(s.state, 100, 100, s.values, s.env);
  assert.equal(s.state.root.pokes.length, 1, '2: with SHOW down it does');

  // 6: inside a galaxy too, neither the press nor the key drops a hole while SHOW is up.
  {
    const of = (name) => load(path.join(BD, name), { 'cyclical/sim.ts': sim, ...galaxy });
    const [G, H, Ks, K] = ['starfieldplus/sim.ts', 'starfieldplus/hands.ts', 'starfieldplus/keys.ts', 'knobs.ts'].map(of);
    const DEF = of('starfieldplus/def.ts');
    const values = K.parseValues(DEF.STARFIELD_PLUS_DEF, {});
    let seed = 7;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const env = { w: W, h: H_, pointer: null, solids: [], random, ground: 0xff000000 };
    const state = G.starfieldplusEngine.init(env, values);
    G.starfieldplusEngine.step(state, values, env);
    const holes = () => state.sb.free.filter((b) => b.kind === 2).length;
    H.pressPower(state, 20, 20, { ...values, showing: true }, 'hole', random);
    Ks.actOn(state, 'hole', { ...values, showing: true }, env);
    assert.equal(holes(), 0, '6: in a galaxy, SHOW up: no hole from a press or the key');
    state.sb.grab = null;
    Ks.actOn(state, 'hole', values, env);
    assert.equal(holes(), 1, '6: SHOW down: the key drops one');
  }

  const dyes = Object.fromEntries([...themes.matchAll(/^ {2}(\w+): '(#[0-9a-fA-F]{6})',/gm)].map((m) => [m[1], m[2]]));
  const pairs = [...themes.matchAll(/'ink-bar': DYES\.(\w+),[\s\S]*?\bhardware: DYES\.(\w+),/g)];
  assert.equal(pairs.length, [...themes.matchAll(/'ink-bar': DYES\./g)].length, '4: every theme was read');
  assert.ok(pairs.length > 10, '4: themes found');
  for (const [, ink, ground] of pairs) {
    const [a, b] = [luminance(dyes[ink]), luminance(dyes[ground])];
    const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    assert.ok(ratio >= 7, `4: ${ink} on ${ground} is ${ratio.toFixed(1)} to 1`);
  }

  assert.match(css, /html\[data-omega-show\] body > :not\([\s\S]*?visibility: hidden !important;/, '5: the page is put out of sight');
  return { themes: pairs.length };
}

if (process.argv.includes('--plants')) {
  const sub = (text, from, to) => {
    assert.ok(text.includes(from), `the plant's line is there: ${from}`);
    return text.replace(from, () => to);
  };
  const keys = fs.readFileSync(path.join(BD, 'starfieldplus', 'keys.ts'), 'utf8').replace(/\r\n/g, '\n');
  const plants = {
    'the key drops a hole in a galaxy in SHOW': { galaxy: { 'starfieldplus/keys.ts': sub(keys, 'if (values.showing === true) return;', '') } },
    'the dropped hole is drawn in SHOW': { sim: sub(SIM, 'if (main && !dropsHidden) {', 'if (main) {') },
    'a press drops a hole in SHOW': { sim: sub(SIM, 'if (values.showing === true) return;', '') },
    'a theme with words under 7 to 1': { themes: sub(THEMES, "'ink-bar': DYES.white,", "'ink-bar': DYES.black,") },
    'the page stays in sight': { css: sub(CSS, 'visibility: hidden !important;\n}\n\n.omega-show', 'opacity: 1;\n}\n\n.omega-show') },
  };
  let missed = 0;
  for (const [name, plant] of Object.entries(plants)) {
    try {
      run(plant);
      console.log(`NOT CAUGHT: ${name}`);
      missed += 1;
    } catch (error) {
      console.log(`caught: ${name} (${error.message.split('\n')[0]})`);
    }
  }
  process.exit(missed === 0 ? 0 : 1);
}

const got = run();
console.log(`check-show-view: all passed (${got.themes} themes at 7 to 1 or better)`);
