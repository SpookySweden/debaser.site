/**
 * FOUR WAYS OF SEEING (`app/lib/backdrops/seeing/`): one description of what is there, and layers that look at it.
 *
 *   1. THE DESCRIPTION: of nothing a layer sees nothing, and everything behind comes through. Gas glows only where it is stripped.
 *   2. NATURAL: thin gas is red; hydrogen outshines oxygen in a star-birth cloud's skin, oxygen in the hardest light; dust in front dims
 *      blue more than red; dust lit from the side is bluer than its sun; a wall in shadow is well under half as bright as a lit one.
 *   3. GASES: each gas has its own colour where it is alone.
 *   4. HEAT: a sun behind five magnitudes of dust is gone in NATURAL and there in HEAT; warm dust is brighter and paler than cool.
 *   5. WHAT COOLS OR IS STRETCHED leaves NATURAL first and HEAT long after; an even sky leaves no mark in WEIGHT.
 *   6. THE COLOURS ARE TRUE ON EVERY THEME: no theme repaints a dye a layer uses in OMEGA.
 *   7. THE PICTURE (a real galaxy): the layers differ; no value, or one that is no layer, is the old picture cell for cell; a layer moves no
 *      camera and no body; after OMEGA's picture no layer is left on for another background.
 *   8. THE WEB, two universes side by side: each pane takes the layer, and gives it back.
 *   9. ROUND A GREAT HOLE the colours kept between pictures are made again when the layer changes.
 *  10. THE SWITCH goes through every layer and home again; OMEGA comes in NATURAL; COLOURS of the reader's own go before NATURAL alone. It is the
 *      reader's own on anybody's page: no worn look, PARTY or saved setting moves it, and no copy of the settings holds it.
 *  11. ONE PASSES INTO THE NEXT: the old picture goes dot by dot, never back, and is gone in 0.7 s; at once with motion off.
 *  12. WORLDS close up: their land by its warmth in HEAT.
 *  13. WEIGHT, the web: the map is laid a slice a picture, slides with a hand at once, and thicker is never darker.
 * The old picture itself is held against main by `Temp/SPLIT-OMEGA/same-sky.cjs`; here switched off is held against never switched on.
 * Run: node Temp/check-omega-seeing.cjs (the clean run, then each plant: it must turn its own claim red).
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const ts = require('typescript');
const { omega } = require('./SPLIT-OMEGA/same-sky.cjs');
const LIB = path.join(__dirname, '..', 'app', 'lib');

/** The TypeScript as it is on disk, one line of one file changed when a plant asks. */
function loader(plant) {
  let t = 1000;
  const performance = { now: () => (t += 0.001), mark() {}, measure() {} };
  const cache = new Map();
  let planted = plant === undefined;
  const load = (file) => {
    if (cache.has(file)) return cache.get(file).exports;
    let code = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
    if (plant !== undefined && file.replace(/\\/g, '/').endsWith(plant.file)) {
      if (code.split(plant.from).length !== 2) throw new Error(`plant "${plant.name}": its line is not in ${plant.file} once`);
      code = code.replace(plant.from, () => plant.to);
      planted = true;
    }
    const js = ts.transpileModule(code, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
    const mod = { exports: {} };
    cache.set(file, mod);
    const req = (spec) => {
      if (!spec.startsWith('.')) return require(spec);
      const base = path.resolve(path.dirname(file), spec);
      for (const f of [base + '.ts', base + '.tsx', path.join(base, 'index.ts'), base]) if (fs.existsSync(f) && fs.statSync(f).isFile()) return load(f);
      throw new Error(`cannot resolve ${spec} from ${file}`);
    };
    new Function('module', 'exports', 'require', 'performance', js)(mod, mod.exports, req, performance);
    return mod.exports;
  };
  return { of: (rel) => load(path.join(LIB, 'backdrops', ...rel.split('/'))), lib: (rel) => load(path.join(LIB, ...rel.split('/'))), tick: (ms) => (t += ms), planted: () => planted };
}

/** Every claim, as [number, words, holds]. */
function claimsOf(L) {
  const out = [];
  const claim = (part, words, holds) => out.push([part, words, holds === true]);
  const E = L.of('engine.ts');
  const M = L.of('seeing/matter.ts');
  const Y = L.of('seeing/layers.ts');
  const { DYES } = L.lib('ui/themes.ts');
  const camel = (name) => name.replace(/-(\w)/g, (_, c) => c.toUpperCase());
  const palette = Object.fromEntries(E.DYES.map((name) => [name, E.pixelFromHex(DYES[camel(name)] ?? '') ?? 0]));
  const seen = (layer, what) => ({ ...Y.see({ ...M.nothing(), ...what }, Y.eyeOf(layer, palette), Y.newSeen()) });
  const light = (s) => s.r + s.g + s.b;

  // 1
  for (const layer of Y.LAYERS) {
    const s = seen(layer, {});
    claim(1, `${layer}: of nothing it sees nothing, and all behind it`, light(s) === 0 && s.passR === 1 && s.passG === 1 && s.passB === 1);
  }
  claim(1, 'only hot suns strip gas', M.strips(5800) === 0 && M.strips(9000) === 0 && M.strips(14080) === 1 && M.strips(11000) > 0 && M.strips(11000) < 1);

  // 2
  const thin = seen('natural', { glow: 0.5, hard: 0.1 });
  claim(2, 'thin gas is red', thin.r > 2 * thin.g && thin.r > 2 * thin.b);
  const core = seen('natural', { glow: 0.5, hard: 1 });
  claim(2, 'the hardest light is oxygen\'s, green-blue', core.g > 1.2 * core.r && core.b > 1.2 * core.r);
  const birth = seen('natural', { glow: 0.5, hard: 0.75 });
  claim(2, 'a star-birth heart is pale: no channel under half the brightest', Math.min(birth.r, birth.g, birth.b) > 0.5 * Math.max(birth.r, birth.g, birth.b));
  const lane = seen('natural', { dust: 1 });
  claim(2, 'dust in front dims blue more than green and green more than red', lane.passR > lane.passG && lane.passG > lane.passB);
  const lit = seen('natural', { dust: 1, lit: 1000, by: 6000 });
  const sun = seen('natural', { shine: 1, kelvin: 6000 });
  claim(2, 'dust lit from the side is bluer than its sun', lit.b / lit.r > sun.b / sun.r);
  const dim = light(seen('natural', { dust: 1, lit: 100, by: 9000 })) / light(seen('natural', { dust: 1, lit: 10000, by: 9000 }));
  claim(2, `a wall with a hundredth of the light is under 0.4 as bright (${dim.toFixed(2)})`, dim > 0.05 && dim < 0.4);

  // 3
  const gases = [0, 0.4, 1].map((hard) => seen('gases', { glow: 0.5, hard }));
  const eye = Y.eyeOf('gases', palette);
  const off = (s, ink) => { const k = Math.max(s.r, s.g, s.b) / Math.max(...ink); return Math.abs(s.r - ink[0] * k) + Math.abs(s.g - ink[1] * k) + Math.abs(s.b - ink[2] * k); };
  const reads = (s) => ['sulphur', 'hydrogen', 'oxygen'].sort((a, b) => off(s, eye[a]) - off(s, eye[b]))[0];
  claim(3, `from the skin to the hardest light it reads as sulphur, hydrogen, oxygen (${gases.map(reads).join(', ')})`, gases.map(reads).join() === 'sulphur,hydrogen,oxygen');

  // 4
  const behind = (layer) => { const s = seen(layer, { dust: 5 }); return (s.passR + s.passG + s.passB) / 3; };
  claim(4, `a sun behind a black lane: ${behind('natural').toFixed(2)} of it through in NATURAL, ${behind('heat').toFixed(2)} in HEAT`, behind('natural') < 0.05 && behind('heat') > 0.6);
  const cool = seen('heat', { dust: 2, lit: 30, by: 9000 });
  const warm = seen('heat', { dust: 2, lit: 30000, by: 9000 });
  claim(4, 'warm dust is brighter and paler than cool', light(warm) > 1.5 * light(cool) && warm.b / warm.r > cool.b / cool.r - 1e-6 && warm.g / warm.r > cool.g / cool.r);

  // 5
  const at = (layer, kelvin) => light({ ...Y.seeSky({ shine: 1, kelvin }, Y.eyeOf(layer, palette), Y.newSeen()) });
  claim(5, 'at 600 kelvin HEAT sees it and NATURAL does not; at 3,000 both; at 3 neither', at('heat', 600) > 0.5 && at('natural', 600) === 0 && at('natural', 3000) > 0.5 && at('heat', 3) === 0);
  claim(5, 'WEIGHT never sees the empty sky', [3, 600, 3000].every((k) => at('weight', k) === 0));

  // 6
  const T = L.of('theme.ts');
  const used = new Set(Object.values(Y.LAYER_DYES).flatMap((d) => [d.hydrogen, d.oxygen, d.sulphur, ...d.suns, ...d.scale]).flatMap((name) => name.split('+')));
  claim(6, `each of the ${used.size} dyes a layer uses is one a background may ask for`, [...used].every((name) => E.DYES.includes(name)));
  claim(6, `no theme (${Object.keys(T.THEME_TUNES).length}) repaints one in OMEGA`, Object.keys(T.THEME_TUNES).every((theme) => { const p = T.themePalette(theme, 'cyclical', palette, true); return [...used].every((name) => p[name] === palette[name]); }));

  // 9
  const A = L.of('starfieldplus/around.ts');
  const suns = Array.from({ length: 9 }, (_, n) => ({ x: 20 + n * 9, y: n, z: n * 5 - 20 }));
  let asked = 0;
  const askIn = (layer) => { Y.SEEING.layer = layer; asked = 0; A.setSources(suns, () => (asked += 1), 0, 0, 0, 1); Y.SEEING.layer = 'off'; return asked; };
  claim(9, 'round a great hole the colours are asked for once, kept, and asked for again in another layer', askIn('off') > 0 && askIn('off') === 0 && askIn('gases') > 0 && askIn('gases') === 0 && askIn('off') > 0);
  // 10
  const S = L.of('seeing/switch.ts');
  const G = L.of('seeing/looking.ts');
  const def = L.of('cyclical/def.ts').CYCLICAL_DEF;
  const on = (values) => { G.seeThrough(values); const is = Y.SEEING.layer; G.seeThrough(null); return is; };
  claim(10, 'OMEGA comes in NATURAL', on(def.defaults) === 'natural' && S.wayOf(def.defaults).id === 'natural');
  let round = def.defaults;
  const met = S.WAYS.map(() => { const at = on(round); round = { ...round, layer: S.nextWay(round).id }; return at; });
  claim(10, `the switch goes through ${met.join(', ')} and home`, new Set(met).size === S.WAYS.length && on(round) === 'natural');
  claim(10, 'each has a line of its own, and colours of the reader\'s own claim none', new Set(S.WAYS.map((way) => S.seenIn({ ...def.defaults, layer: way.id }))).size === S.WAYS.length && !/HYDROGEN/.test(S.seenIn({ ...def.defaults, colours: 'rainbow' })) && S.wayTip({ ...def.defaults, colours: 'rainbow' }) !== S.WAYS[0].tip && S.wayTip({ ...def.defaults, colours: 'rainbow', layer: 'heat' }) === S.WAYS[2].tip);
  claim(10, 'NATURAL in colours of the reader\'s own is no layer', on({ ...def.defaults, colours: 'rainbow' }) === 'off');
  // Beside OMEGA's settings and not one of them: laid over whoever's they are, never stored with them.
  const memory = new Map();
  const before = global.window;
  global.window = { localStorage: { getItem: (k) => memory.get(k) ?? null, setItem: (k, v) => void memory.set(k, String(v)), removeItem: (k) => void memory.delete(k) }, addEventListener() {}, removeEventListener() {}, setTimeout, clearTimeout };
  const store = L.of('store.ts');
  const mine = L.of('seeing/seen-in.ts');
  let heard = 0;
  const stop = store.subscribeToBackdropScenes(() => (heard += 1));
  mine.seeIn('heat');
  const laid = store.backdropValues('cyclical');
  claim(10, 'the choice is heard, laid over OMEGA\'s values, and the same object till it changes', heard === 1 && laid.layer === 'heat' && store.backdropValues('cyclical') === laid && store.backdropValues('starfieldplus').layer === undefined);
  const slot = L.lib('ui/backdrop-slot.ts');
  slot.wearBackdrop('cyclical');
  store.wearBackdropValues('cyclical', { ...def.defaults, sky: 35, layer: 'gases' });
  claim(10, 'a profile\'s worn look puts nobody else\'s on you, and the key works there', store.backdropValues('cyclical').sky === 35 && store.backdropValues('cyclical').layer === 'heat' && (mine.seeIn('gases'), store.backdropValues('cyclical').layer === 'gases' && store.backdropKnobsWorn()));
  store.wearBackdropValues(null, null);
  slot.wearBackdrop(null);
  store.setBackdropValues('cyclical', { ...store.backdropValues('cyclical'), sky: 70 });
  store.setBackdropValues('cyclical', L.of('knobs.ts').partyValues(def, () => 0.4, store.backdropValues('cyclical'), []));
  claim(10, 'PARTY leaves it, and no copy of the settings holds it', store.backdropValues('cyclical').layer === 'gases' && ![...memory].some(([k, v]) => k !== 'debaser.omega.seen-in.v1' && /"layer"/.test(v)));
  stop();
  global.window = before;
  if (before === undefined) delete global.window;
  claim(10, 'GASES and HEAT go before COLOURS', on({ ...def.defaults, layer: 'heat', colours: 'rainbow' }) === 'heat');

  // 11
  const W = L.of('seeing/passage.ts');
  const [w, h] = [40, 24];
  const pass = W.newPassage();
  const frame = (value, seen, at, still = false) => { const px = pass.px; W.passageBegins(pass, px, seen, at, still); px.fill(value); W.passageOver(pass, px, w, h, at, still); let old = 0; for (const c of px) if (c !== value) old += 1; return old / px.length; };
  pass.px = new Uint32Array(w * h);
  claim(11, 'the first picture comes whole', frame(1, 'natural', 100) === 0);
  const shares = [0, 0.1, 0.25, 0.45, 0.65, 0.71].map((t) => frame(2, 'gases', 101 + t));
  claim(11, `the old picture is all there, goes a little more each frame, and is gone (${shares.map((s) => s.toFixed(2)).join(' ')})`, shares[0] === 1 && shares.every((s, i) => i === 0 || s < shares[i - 1] || s === 0) && shares.at(-1) === 0);
  claim(11, 'motion off: at once', frame(3, 'heat', 110, true) === 0 && frame(3, 'heat', 110.1, true) === 0);

  // 12
  Y.SEEING.layer = 'heat';
  const land = G.landPalette(palette);
  const lum = (c) => 0.3 * (c & 255) + 0.59 * ((c >>> 8) & 255) + 0.11 * ((c >>> 16) & 255);
  claim(12, 'in HEAT sand is brighter than sea, sea than snow, lava than all', lum(land['sepia-paper']) > lum(land['royal-blue']) && lum(land['royal-blue']) > lum(land.white) && lum(land.rose) > lum(land['sepia-paper']));
  claim(12, 'a world near its sun is brighter in HEAT than one far out', lum(G.worldWarm(palette, 700)) > 1.5 * lum(G.worldWarm(palette, 80)));
  Y.SEEING.layer = 'natural';
  claim(12, 'in NATURAL a world\'s land is its own', G.landPalette(palette) === palette);
  Y.SEEING.layer = 'off';
  // 13
  {
    const Q = L.of('seeing/weigh-web.ts');
    const RR = L.of('cyclical/rails.ts');
    const cycle = RR.makeCycle(RR.CYCLICAL_SEED, 3, { detail: 'low' });
    const rails = RR.advance(cycle, RR.newState(cycle), 0.4);
    const [ww, wh] = [240, 130];
    const view = { s: 2 * Math.max(ww / RR.W, wh / RR.H), cx: RR.W / 2, cy: RR.H / 2 };
    const px = new Uint32Array(ww * wh);
    let ticks = 0;
    Q.SLICE.now = () => (ticks += 1);
    const lookAt = (v = view) => { px.fill(0); Q.weighWeb(px, ww, wh, v, 2, cycle, rails, palette, 0, 1, () => {}); return px.join(); };
    const first = lookAt();
    let laid = 1;
    let now = first;
    let changed = 1;
    while (laid < 90) { const next = lookAt(); laid += 1; if (next !== now) changed = laid; now = next; }
    let some = 0;
    for (const c of px) if (c !== 0) some += 1;
    claim(13, `the map is laid a slice a picture and then stands still (its last change at picture ${changed} of ${laid}, ${((100 * some) / px.length).toFixed(0)}% of the cells)`, changed >= 8 && changed < 80 && first !== now && some > px.length * 0.05);
    Q.SLICE.now = () => 0;
    const slid = { ...view, cx: view.cx + 20 / view.s };
    px.fill(0);
    Q.SLICE.now = () => (ticks += 100);
    lookAt(slid);
    const moved = Uint32Array.from(px);
    lookAt(view);
    let same = 0;
    let of = 0;
    for (let y = 0; y < wh; y += 1) for (let x = 0; x < ww - 20; x += 1) { if (px[y * ww + x + 20] === 0 && moved[y * ww + x] === 0) continue; of += 1; if ((px[y * ww + x + 20] === 0) === (moved[y * ww + x] === 0)) same += 1; }
    claim(13, `a hand that slides the web slides the map at once (${(same / of).toFixed(2)} of it where it should be)`, same / of > 0.85);
    const inks = Q.weightInks(palette, 0);
    claim(13, 'thicker is never darker', inks.every((c, n) => n === 0 || lum(c) >= lum(inks[n - 1]) - 1));
  }
  return out;
}

/** The claims on a real picture: `galaxy` or `web`. */
function pictured(L, scene) {
  const out = [];
  const claim = (part, words, holds) => out.push([part, words, holds === true]);
  const E = L.of('engine.ts');
  const Y = L.of('seeing/layers.ts');
  const { DYES } = L.lib('ui/themes.ts');
  const palette = Object.fromEntries(E.DYES.map((name) => [name, E.pixelFromHex(DYES[name.replace(/-(\w)/g, (_, c) => c.toUpperCase())] ?? '') ?? 0]));
  if (scene === 'web') {
    const O = L.of('cyclical/dive.ts');
    const p = omega(L, { parallel: '2', colours: 'mix' }, { into: false });
    p.run(4, 99);
    const draw = (layer) => { p.state.passage = undefined; for (let k = 0; k < 3; k += 1) O.omegaEngine.render(p.state, layer === undefined ? p.v : { ...p.v, layer }, p.pixels, palette, p.env); return Uint32Array.from(p.pixels); };
    // (Each pane's own table of its galaxies' colours: the threads' light is another file's.)
    const inks = (side) => (side === 0 ? p.state.cosmos : p.state.cosmos.panes[side - 1]).matterLut.join();
    const half = (px, side) => { const w = p.env.w; const got = []; for (let i = 0; i < px.length; i += 1) if ((i % w < w / 2 ? 0 : 1) === side) got.push(px[i]); return got.join(); };
    draw();
    const plain = draw();
    const own = [inks(0), inks(1)];
    const heat = draw('heat');
    const lent = [inks(0), inks(1)];
    const back = draw();
    for (const side of [0, 1]) {
      claim(8, `pane ${side + 1} takes the layer, its galaxies too`, half(heat, side) !== half(plain, side) && lent[side] !== own[side]);
      claim(8, `pane ${side + 1} gives it back cell for cell`, half(back, side) === half(plain, side) && inks(side) === own[side]);
    }
    return out;
  }
  {
    const O = L.of('cyclical/dive.ts');
    // (In the free colours it had before: TRUE, as it comes, is a layer.)
    const p = omega(L, { colours: 'mix' });
    p.skip(20);
    // The last few pictures are drawn over and over from one moment; the first of each is thrown away (what it remembers settles).
    // (The clock stands here, so one layer passing into the next, claim 11's, would never be over: each is begun afresh.)
    // (NATURAL by its COLOURS, as on the site; any other by its name.)
    const draw = (layer) => { const v = layer === undefined ? p.v : layer === 'natural' ? { ...p.v, layer, colours: 'true' } : { ...p.v, layer }; p.state.passage = undefined; for (let k = 0; k < 5; k += 1) O.omegaEngine.render(p.state, v, p.pixels, palette, p.env); return Buffer.from(Uint32Array.from(p.pixels).buffer); };
    const where = () => { const g = p.sky(); const s = L.of('starfieldplus/draw-lists.ts').scratch; const c = g.camera; const n = L.of('starfieldplus/draw-bodies.ts').drawnLast?.is ?? 40; return JSON.stringify([c.x, c.y, c.z, c.yaw, c.pitch, c.focal, g.visit, Array.from(s.sx.slice(0, n)), Array.from(s.sy.slice(0, n)), Array.from(s.rad.slice(0, n))]); };
    draw();
    const plain = draw();
    const stood = where();
    claim(7, 'the same moment drawn twice is one picture', plain.equals(draw()));
    claim(7, 'no value that is no layer changes a cell', plain.equals(draw('rust')) && plain.equals(draw('off')));
    claim(7, 'NATURAL in colours of the reader\'s own is their colours, cell for cell', plain.equals((p.v.layer = 'natural', draw())));
    delete p.v.layer;
    const each = ['natural', 'gases', 'heat', 'weight'].map((layer) => { const px = draw(layer); return { px, stood: where() }; });
    const apart = (a, b) => { const x = new Uint32Array(a.buffer, a.byteOffset, a.length / 4); const y = new Uint32Array(b.buffer, b.byteOffset, b.length / 4); let n = 0; let lit = 0; for (let i = 0; i < x.length; i += 1) { if (((x[i] | y[i]) & 0xffffff) !== 0) lit += 1; if (x[i] !== y[i]) n += 1; } return n / Math.max(1, lit); };
    claim(7, `the four differ from the old picture and from each other (${apart(each[0].px, each[1].px).toFixed(2)}, ${apart(each[1].px, each[2].px).toFixed(2)} of the lit cells)`, each.every((e) => apart(e.px, plain) > 0.2) && apart(each[0].px, each[1].px) > 0.2 && apart(each[1].px, each[2].px) > 0.2 && apart(each[2].px, each[3].px) > 0.2);
    claim(7, 'a layer moves no camera and no body', each.every((e) => e.stood === stood));
    claim(7, 'after OMEGA\'s picture no layer is left on', Y.SEEING.layer === 'off');
    draw();
    claim(7, 'and switched off again, the old picture is back cell for cell', plain.equals(draw()));
    // At the galaxy's great hole, whose light and streams keep colours of their own.
    p.act(O.TO_HEART ?? 'toheart');
    const g = p.sky();
    if (!g.visit?.heart) L.of('starfieldplus/sim.ts').goToHeart(g, 0, p.gv());
    p.skip(400);
    // (The old picture itself eases on there for some twenty drawings: till it stands still.)
    for (let k = 0; k < 10; k += 1) draw();
    const hole = draw();
    claim(7, 'at the great hole the old picture stands still', hole.equals(draw()));
    claim(7, 'at the great hole a layer shows', !hole.equals(draw('gases')));
    draw();
    claim(7, 'and switched off there, the old picture is back cell for cell', hole.equals(draw()));
  }
  return out;
}

const PLANTS = [
  { name: 'gas glows round any sun', part: 1, file: 'seeing/matter.ts', from: '(kelvin - 9000) / 4500', to: '(kelvin - 3000) / 4500' },
  { name: 'oxygen as faint as it first was', part: 2, file: 'seeing/layers.ts', from: 'glow * 1.05 * hard * hard', to: 'glow * 0.2 * hard * hard' },
  { name: 'lit dust flat', part: 2, file: 'seeing/layers.ts', from: 'falls * Math.sqrt(falls)', to: 'falls ** 0.2' },
  { name: 'dust grey', part: 2, file: 'seeing/layers.ts', from: 'natural: [0.78, 1, 1.32]', to: 'natural: [1, 1, 1]' },
  { name: 'sulphur in hydrogen\'s dye', part: 3, file: 'seeing/layers.ts', from: 'r += sulphur[0] * skin;', to: 'r += hydrogen[0] * skin; g += 0.7 * skin;' },
  { name: 'HEAT stopped by dust', part: 4, file: 'seeing/layers.ts', from: 'heat: [0.078, 0.041, 0.078]', to: 'heat: [0.78, 1, 1.32]' },
  { name: 'NATURAL sees the cold', part: 5, file: 'seeing/layers.ts', from: "layer === 'heat' ? [120, 500] : [900, 2600]", to: '[120, 500]' },
  { name: 'a theme repaints OMEGA', part: 6, file: 'backdrops/theme.ts', from: '            : {};\n  return { ...base, ...paint };', to: '            : { rose: ink[0] };\n  return { ...base, ...paint };' },
  { name: 'NATURAL whatever the COLOURS', part: 10, file: 'seeing/looking.ts', from: "values?.colours === 'true' ? 'natural' : 'off'", to: "'natural'" },
  { name: 'the old picture kept too long', part: 11, file: 'seeing/passage.ts', from: 'if (turn > along)', to: 'if (turn > Math.min(along, 0.5))' },
  { name: 'a worn look brings its owner\'s layer', part: 10, file: 'backdrops/store.ts', from: '  if (values[WAY_KEY] === way) return values;', to: '  if (values[WAY_KEY] !== undefined) return values;' },
  { name: 'the map laid in one go', part: 13, file: 'seeing/weigh-web.ts', from: '} while (SLICE.now() - from < SLICE.ms);', to: '} while (true);' },
  { name: 'the map left behind by a hand', part: 13, file: 'seeing/weigh-web.ts', from: '((view.cx - shown.cx) * shown.s) / shown.of + gw / 2', to: 'gw / 2' },
  { name: 'snow hot', part: 12, file: 'seeing/looking.ts', from: 'white: 0.16, vellum', to: 'white: 0.9, vellum' },
  { name: 'the layer left on', part: 7, file: 'cyclical/dive.ts', from: 'seeThrough(null);', to: '', scene: 'galaxy' },
  { name: 'the hole keeps the layer\'s colours', part: 9, file: 'starfieldplus/around.ts', from: ' || sourcesIn !== SEEING.layer', to: '' },
  { name: 'one memory for every pane', part: 8, file: 'cyclical/sim.ts', from: "(state.seenIn ?? 'off') === SEEING.layer", to: "((globalThis.__one ??= 'off') === SEEING.layer || ((globalThis.__one = SEEING.layer), false))", scene: 'web' },
];

// A picture is played in a process of its own, all of them side by side: --picture <scene> [plant's name] says its claims as JSON.
if (process.argv[2] === '--picture') {
  const plant = PLANTS.find((one) => one.name === process.argv[4]);
  const L = loader(plant);
  process.stdout.write('CLAIMS ' + JSON.stringify(pictured(L, process.argv[3]).map((c) => (L.planted() ? c : [c[0], c[1], true]))) + '\n');
  process.exit(0);
}
const played = (scene, name) => new Promise((done) => {
  const child = spawn(process.execPath, [__filename, '--picture', scene, ...(name === undefined ? [] : [name])], { stdio: ['ignore', 'pipe', 'inherit'] });
  let text = '';
  child.stdout.on('data', (piece) => (text += piece));
  child.on('close', () => { const line = text.split('\n').find((one) => one.startsWith('CLAIMS ')); done(line === undefined ? null : JSON.parse(line.slice(7))); });
});
(async () => {
  let bad = 0;
  const pure = claimsOf(loader());
  const scenes = {};
  [scenes.galaxy, scenes.web] = await Promise.all([played('galaxy'), played('web')]);
  const clean = [...pure, ...(scenes.galaxy ?? [[7, 'the galaxy was never drawn', false]]), ...(scenes.web ?? [[8, 'the web was never drawn', false]])];
  for (const [part, words, holds] of clean) {
    if (!holds) bad += 1;
    console.log(`${holds ? 'ok  ' : 'RED '} ${part}. ${words}`);
  }
  const tried = await Promise.all(PLANTS.map(async (plant) => (plant.scene === undefined ? claimsOf(loader(plant)) : await played(plant.scene, plant.name))));
  PLANTS.forEach((plant, i) => {
    // (Only a claim that held in the clean run counts: one that is red anyway catches nothing.)
    const was = plant.scene === undefined ? pure : (scenes[plant.scene] ?? []);
    if (tried[i] === null) console.log(`plant "${plant.name}": its picture was never drawn (the machine too full?)`);
    const red = (tried[i] ?? []).filter(([, , holds], n) => !holds && was[n]?.[2] === true).map(([part]) => part);
    const caught = red.includes(plant.part);
    if (!caught) bad += 1;
    console.log(`${caught ? 'ok  ' : 'RED '} plant "${plant.name}": ${caught ? `caught by ${plant.part}` : `not caught (red: ${red.join(', ') || 'none'})`}`);
  });
  console.log(bad === 0 ? `omega-seeing: ${clean.length} claims and ${PLANTS.length} plants ran` : `omega-seeing: ${bad} RED`);
  process.exit(bad === 0 ? 0 : 1);
})();
