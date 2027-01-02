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
 *  12. WORLDS close up: their land by its warmth in HEAT, a lit slope never darker than one in shadow, an EYE world hottest under its sun; in GASES no
 *      world is gold (that is hydrogen's); snow and cloud are theirs too where the page hands over no white, as the built page doesn't.
 *  13. SWITCHED IS THE SAME AS COME IN: on the web, near enough to see the far light, a layer switched to is cell for cell the one there from the start
 *      (nothing kept from the layer before shows); the far galaxies bent round the web have each layer's colours, in the same places.
 *  14. WEIGHT, the web: the map is laid a slice a picture, slides with a hand at once, and thicker is never darker; no light from the far galaxies is in it. On a world's
 *      ground the horizon stays where it is, and its wind is heard. The opening and the end are on the map's own scale; your own hole is on it, and one
 *      just born is no bigger than it has grown.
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
/** Whether ONE BLACK HOLE ships on: its picture ends on a line of its own, and the plant "the opening lit" goes to the one that is used. */
const ONE_ON = /ONE_HOLE = \{ on: true \}/.test(fs.readFileSync(path.join(LIB, 'backdrops', 'cyclical', 'one-hole-switch.ts'), 'utf8'));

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

/** The whole universe's map, and how much of the web truly lies in each cell of it: its patches' own weights at their middles, added up here and not asked of the map. */
function heaviest(L, cycle, rails) {
  const R = L.of('cyclical/rails.ts');
  const D = L.of('cyclical/darksheet.ts');
  const [w, h] = [420, 210];
  const all = D.newSheet();
  for (const _ of D.layingSheet(all, w, h, w / R.W, h / R.H, 0, 0, cycle, rails, true)); // eslint-disable-line no-unused-vars
  const { cols, rows } = cycle.goo;
  const weight = new Float32Array(w * h);
  const round = (v, span) => v - span * Math.floor(v / span);
  for (let i = 0; i < cols * rows; i += 1) if (!(rails.gooIn[i] > 0)) weight[Math.floor(round(rails.gooY[i], R.H) * h / R.H) * w + Math.floor(round(rails.gooX[i], R.W) * w / R.W)] += 1;
  return { sheet: all.sheet, w, h, weight };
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
  const B = L.of('starfieldplus/terrain/biome.ts').BIOME;
  const X = L.of('starfieldplus/terrain/palette.ts');
  const ground = G.groundInks(palette);
  const day = (b, n = 3) => lum(ground[b * X.TONES + n]);
  claim(12, 'HEAT: burnt rock under an EYE world\'s sun is brighter than its sand, sand than its green ring, that than the sea, the sea than ice', [B.BASALT, B.DUNES, B.GRASS, B.SEA, B.ICE].every((b, i, all) => i === 0 || day(b) < day(all[i - 1])));
  claim(12, 'HEAT: on no kind of ground is a lit slope darker than one in shadow', Object.values(B).every((b) => [1, 2, 3, 4].every((n) => day(b, n) >= day(b, n - 1))));
  const { white: _, ...bare } = palette;
  const whites = ['gases', 'heat'].map((layer) => { Y.SEEING.layer = layer; return [G.landPalette(palette).white, G.landPalette(bare).white, G.worldWhite(bare, 0xffffffff)]; });
  claim(12, 'where the page hands over no white, snow and cloud are the layer\'s all the same', whites.every(([a, b, c]) => a === b && b === c && a !== 0xffffffff));
  Y.SEEING.layer = 'gases';
  const eyeWorld = { kind: 'eye', key: 'g:s1:p0', seed: 7, age: 0.6, thick: 0.6, water: 0.5, sunHeat: 0.05, locked: true, hasSea: true, light: 1 };
  const grey = X.huedPaletteOf(eyeWorld, G.landPalette(palette), { world: G.worldInk('gases', palette, 0.3), sun: G.landSun(palette, G.sunInk('gases', palette, 0.4)) });
  claim(12, 'GASES: no ground of an EYE world is gold', [...grey].every((c) => (c & 255) - ((c >>> 16) & 255) < 24));
  const cold = ['natural', 'gases', 'heat'].map((layer) => { Y.SEEING.layer = layer; return G.coldGas(palette, palette['light-blue']); });
  claim(12, 'gas before the first suns: its own in NATURAL, all but gone in GASES, deep red in HEAT', cold[0] === palette['light-blue'] && lum(cold[1]) < 0.35 * lum(cold[0]) && (cold[2] & 255) > 3 * ((cold[2] >>> 16) & 255));
  Y.SEEING.layer = 'natural';
  claim(12, 'in NATURAL a world\'s land is its own', G.landPalette(palette) === palette && G.groundInks(palette) === undefined && G.landSun(palette, 5) === 5 && G.worldWhite(palette, 5) === 5);
  Y.SEEING.layer = 'off';
  // 14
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
    const lookAt = (v = view) => { px.fill(0); Q.weighWeb(px, ww, wh, v, 2, cycle, rails, palette, 0, 1, false, () => {}); return px.join(); };
    const first = lookAt();
    let laid = 1;
    let now = first;
    let changed = 1;
    while (laid < 90) { const next = lookAt(); laid += 1; if (next !== now) changed = laid; now = next; }
    let some = 0;
    for (const c of px) if (c !== 0) some += 1;
    claim(14, `the map is laid a slice a picture and then stands still (its last change at picture ${changed} of ${laid}, ${((100 * some) / px.length).toFixed(0)}% of the cells)`, changed >= 8 && changed < 80 && first !== now && some > px.length * 0.02);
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
    claim(14, `a hand that slides the web slides the map at once (${(same / of).toFixed(2)} of it where it should be)`, same / of > 0.85);
    // Over the universe's edge (its places go round): the map goes with the view, and is not a whole universe behind.
    const edge = { ...view, cx: 2 / view.s, s: view.s * 2 };
    // (A few times: the first may only end what was begun for another view, the next lays the whole universe's.)
    Q.SLICE.now = () => 0;
    for (let k = 0; k < 4; k += 1) lookAt(edge);
    Q.SLICE.now = () => (ticks += 100);
    const before = Uint32Array.from(px);
    px.fill(0);
    lookAt({ ...edge, cx: RR.W - 1 / edge.s });
    // (Five cells on: cell for cell the same fine map, not the coarse one that lies under it.)
    const lit = (c) => c.reduce((n, one) => n + (one !== 0 ? 1 : 0), 0);
    let [on, both] = [0, 0];
    for (let y = 0; y < wh; y += 1) for (let x = 5; x < ww; x += 1) { const [a, b] = [before[y * ww + x - 5], px[y * ww + x]]; if (a === 0 && b === 0) continue; both += 1; if ((a === 0) === (b === 0)) on += 1; }
    claim(14, `sliding over the universe's edge slides the map (${(on / both).toFixed(2)} of it where it should be)`, lit(before) > 300 && on / both > 0.85);
    // Rolled out: what the view's own sheet has not come to yet is there all the same, from the whole universe's.
    const close = { ...view, s: view.s * 4 };
    Q.SLICE.now = () => 0;
    for (let k = 0; k < 4; k += 1) lookAt(close);
    Q.SLICE.now = () => (ticks += 100);
    lookAt(view);
    let sides = 0;
    for (let y = 0; y < wh; y += 1) for (let x = 0; x < ww; x += 1) if ((x < 30 || x >= ww - 30) && px[y * ww + x] !== 0) sides += 1;
    claim(14, `rolled out, the map fills the screen at once (${sides} cells at its sides)`, sides > 0.05 * 60 * wh);
    // Time run fast (the cycle a three-hundredth on each picture): the map goes on with it, never stuck behind the whole universe's.
    const swift = RR.newState(cycle);
    const looks = [];
    for (let k = 0; k <= 160; k += 1) { RR.advance(cycle, swift, 0.3 + k * 0.003); px.fill(0); Q.weighWeb(px, ww, wh, view, 2, cycle, swift, palette, 0, 1, false, () => {}); if (k % 40 === 0) looks.push(px.join()); }
    claim(14, `in fast time the map keeps up (${new Set(looks).size} of ${looks.length} pictures different)`, new Set(looks).size === looks.length);
    // And its sides are as thick as the rest: no dim line where it goes round. (Laid as it lies, every thread by its own thickness: with the light ones sunk most columns are all but empty.)
    const leads = L.of('cyclical/darksheet.ts').LEADS;
    const own = { ...leads };
    Object.assign(leads, { least: -30, most: -29, steep: 1, gain: 1 });
    const all = L.of('cyclical/darksheet.ts').newSheet();
    for (const _ of L.of('cyclical/darksheet.ts').layingSheet(all, 210, 105, 210 / RR.W, 105 / RR.H, 0, 0, cycle, rails, true)); // eslint-disable-line no-unused-vars
    Object.assign(leads, own);
    const column = (x) => { let sum = 0; for (let y = 0; y < 105; y += 1) sum += Math.max(0, all.sheet[y * 210 + x]); return sum; };
    const beside = (column(208) + column(0)) / 2;
    claim(14, `the map's last column is as thick as those beside it (${column(209).toFixed(1)}, they on average ${beside.toFixed(1)})`, beside > 0 && column(209) > beside * 0.7);
    // Where the weight is leads the eye: the light of the map lies in its heaviest places (squares of 7 cells), and a thread alone in the dark sinks.
    {
      const { sheet, w: sw, h: sh, weight } = heaviest(L, cycle, rails);
      const squares = [];
      for (let y = 0; y + 7 <= sh; y += 7) for (let x = 0; x + 7 <= sw; x += 7) { let [shown, weighs] = [0, 0]; for (let j = 0; j < 7; j += 1) for (let i = 0; i < 7; i += 1) { shown += Math.min(1, sheet[(y + j) * sw + x + i]); weighs += weight[(y + j) * sw + x + i]; } squares.push([weighs, shown]); }
      squares.sort((a, b) => b[0] - a[0]);
      const of = (from, to) => squares.slice(Math.floor(from * squares.length), Math.floor(to * squares.length)).reduce((sum, one) => sum + one[1], 0);
      const whole = of(0, 1);
      claim(14, `where the weight is leads the eye: the heaviest twentieth of the map has ${(100 * of(0, 0.05) / whole).toFixed(0)}% of its strength, the lighter half ${(100 * of(0.5, 1) / whole).toFixed(1)}%`, of(0, 0.05) > 0.4 * whole && of(0.5, 1) < 0.02 * whole);
    }
    // A galaxy too small to be round is one cell of its own small weight: on the empty dark it shows, and a cell of the map it never makes less.
    {
      const speck = (under) => { px.fill(under); Q.SLICE.now = () => (ticks += 100); Q.weighWeb(px, ww, wh, view, 90, cycle, rails, palette, 0, 1, false, (put) => put(50, 50, 0, false)); return px[50 * ww + 50]; };
      const top = Q.weightInks(palette, 0).at(-1);
      claim(14, 'a small galaxy is lighter than the web\'s knots, and never darkens one', lum(speck(0)) > 0 && lum(speck(0)) < 0.6 * lum(top) && speck(top) === top);
    }
    // Motion off, there is one picture: the map is whole in it.
    Q.SLICE.now = () => (ticks += 100);
    const only = RR.makeCycle(RR.CYCLICAL_SEED, 3, { detail: 'low' });
    const onlyRails = RR.advance(only, RR.newState(only), 0.4);
    px.fill(0);
    Q.weighWeb(px, ww, wh, view, 2, only, onlyRails, palette, 0, 1, true, () => {});
    claim(14, 'motion off: the one picture has the whole map', px.join() === now);
    const inks = Q.weightInks(palette, 0);
    claim(14, 'thicker is never darker', inks.every((c, n) => n === 0 || lum(c) >= lum(inks[n - 1]) - 1));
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
  const gold = (c) => (c & 255) - ((c >>> 16) & 255) > 40;
  if (scene === 'far') {
    const O = L.of('cyclical/dive.ts');
    const S = L.of('cyclical/sim.ts');
    const p = omega(L, { colours: 'true', detail: 'high' }, { into: false });
    const c = p.state.cosmos;
    let dot = 0;
    while (c.rails.matterIn[dot] === 1) dot += 1;
    S.centreOnDot(c, dot, 4);
    p.run(20, 5);
    const draw = (layer, times = 24) => { p.state.passage = undefined; for (let k = 0; k < times; k += 1) O.omegaEngine.render(p.state, { ...p.v, layer }, p.pixels, palette, p.env); return Uint32Array.from(p.pixels); };
    // (Each kind of thing kept is let go by a jump to another size and back, so a layer can be come to with nothing kept from the one before.)
    const w = p.env.w;
    const B = L.of('cyclical/darkweb.ts');
    const alone = (layer) => { B.SIGNS.bent = false; const none = draw(layer); B.SIGNS.bent = true; const all = draw(layer); const at = []; for (let i = 0; i < all.length; i += 1) if (all[i] !== none[i]) at.push(i); return { at, all }; };
    const [n, g, h] = ['natural', 'gases', 'heat'].map(alone);
    claim(13, `the far galaxies are there (${n.at.length} cells) and in the same places in each layer`, n.at.length > 200 && n.at.join() === g.at.join() && n.at.join() === h.at.join());
    const colour = (one) => one.at.reduce((sum, i) => sum + Math.abs((one.all[i] & 255) - ((one.all[i] >>> 16) & 255)), 0) / one.at.length;
    const bright = (one) => one.at.reduce((sum, i) => sum + (one.all[i] & 255) + ((one.all[i] >>> 8) & 255) + ((one.all[i] >>> 16) & 255), 0) / one.at.length;
    claim(13, `GASES: grey and fainter; HEAT: redder and brighter (colour ${colour(n).toFixed(0)}, ${colour(g).toFixed(0)}, ${colour(h).toFixed(0)}; light ${bright(n).toFixed(0)}, ${bright(g).toFixed(0)}, ${bright(h).toFixed(0)})`, colour(g) < 0.6 * colour(n) && bright(g) < 0.75 * bright(n) && colour(h) > 1.2 * colour(n) && bright(h) > 1.1 * bright(n));
    // (The map is laid a slice a picture: drawn till it stands, then with and without them.)
    draw('weight', 200);
    claim(14, 'WEIGHT has no light from the far galaxies in it', alone('weight').at.length === 0);
    // Your own black hole is on it (POINTER's BLACK HOLE).
    draw('weight', 60);
    const unheld = Uint32Array.from(p.pixels);
    const { cam } = c.root;
    c.root.pokes.push({ kind: 'hole', x: cam.x, y: cam.y, at: S.CYCLICAL_CLOCK.now() - 4000 });
    const held = draw('weight');
    c.root.pokes.length = 0;
    const mid = (p.env.h >> 1) * w + (w >> 1);
    claim(14, 'your own black hole is on the map, where you put it', held.some((one, i) => one !== unheld[i]) && held[mid] === Math.max(...held));
    // One step, so nothing but the layer differs: switched to from another, against come to after everything kept was let go.
    const fresh = (layer) => { const { w: ww, h: hh } = p.env; const was = p.pixels; const other = new Uint32Array((ww - 8) * hh); for (let k = 0; k < 3; k += 1) O.omegaEngine.render(p.state, { ...p.v, layer }, other, palette, { ...p.env, w: ww - 8 }); p.pixels = was; return draw(layer); };
    for (const [from, to] of [['natural', 'gases'], ['gases', 'heat'], ['heat', 'natural'], ['weight', 'natural']]) {
      const own = fresh(to);
      fresh(from);
      const switched = draw(to);
      let off = 0;
      for (let i = 0; i < own.length; i += 1) if (own[i] !== switched[i]) off += 1;
      claim(13, `${from} to ${to}: as if it had been ${to} all along (${off} cells off, of ${w} across)`, off === 0);
    }
    return out;
  }
  if (scene === 'clay') {
    // Ten minutes into the hour, in the dark ages: the solid dark matter is in WEIGHT, and in no other way of seeing before it or after it.
    const O = L.of('cyclical/dive.ts');
    const { SIGNS } = L.of('cyclical/darkweb.ts');
    const p = omega(L, { colours: 'true', at: 10 / 60 }, { into: false });
    p.run(4, 99);
    const draw = (layer, times = 6) => { p.state.passage = undefined; for (let k = 0; k < times; k += 1) O.omegaEngine.render(p.state, { ...p.v, layer }, p.pixels, palette, p.env); return Uint32Array.from(p.pixels); };
    const off = (a, b) => a.reduce((n, one, i) => n + (one !== b[i] ? 1 : 0), 0);
    const ways = ['natural', 'gases', 'heat'];
    // (Without it: as if its hours were over before they began, so that nothing can have drawn it.)
    const { CLAY } = L.of('cyclical/darkweb.ts');
    const { gone } = CLAY;
    CLAY.gone = 0;
    draw('natural', 12);
    const before = ways.map((way) => (draw(way, 12), draw(way)));
    const bare = draw('weight', 200);
    CLAY.gone = gone;
    const soon = ways.map((way) => (draw(way, 40), draw(way)));
    let weight = draw('weight', 1);
    let took = 1;
    while (took < 400 && off(weight, bare) < weight.length * 0.03) { weight = draw('weight', 1); took += 1; }
    weight = draw('weight', 160);
    const left = SIGNS.clay;
    const after = ways.map((way) => draw(way, 1));
    const later = ways.map((way) => (draw(way, 12), draw(way)));
    claim(14, `the solid dark matter is in no other layer, before WEIGHT or after it (${ways.map((way, n) => `${way} ${[soon, after, later].map((one) => off(before[n], one[n])).join(', ')}`).join('; ')} cells off)`, ways.every((way, n) => [soon, after, later].every((one) => off(before[n], one[n]) === 0)));
    claim(14, 'and no picture after WEIGHT\'s has it', left === false);
    claim(14, `in WEIGHT it is there soon after (${took} pictures)`, took <= 120);
    const lum = (c) => 0.3 * (c & 255) + 0.59 * ((c >>> 8) & 255) + 0.11 * ((c >>> 16) & 255);
    const more = weight.reduce((n, one, i) => n + (one !== bare[i] ? 1 : 0), 0);
    const less = weight.reduce((n, one, i) => n + (lum(one) < lum(bare[i]) - 1 ? 1 : 0), 0);
    claim(14, `in WEIGHT it is a part of the map: ${((100 * more) / weight.length).toFixed(0)}% of the cells are its body, and none of the map's own is hidden by it (${less})`, more > weight.length * 0.04 && less === 0);
    return out;
  }
  if (scene === 'ends') {
    const O = L.of('cyclical/dive.ts');
    const tones = new Set([...L.of('seeing/weigh-web.ts').weightInks(palette, E.pixel(0, 0, 0)), 0, E.pixel(0, 0, 0)]);
    for (const [at, what] of [[0.02, 'the opening'], [0.065, 'as the map comes over it'], [0.95, 'as it all shrinks'], [0.99, 'the last pinch']]) {
      const p = omega(L, { colours: 'true', at }, { into: false });
      p.run(4, 99);
      const draw = (layer) => { p.state.passage = undefined; for (let k = 0; k < 6; k += 1) O.omegaEngine.render(p.state, { ...p.v, layer }, p.pixels, palette, p.env); return Uint32Array.from(p.pixels); };
      const natural = draw('natural');
      const weight = draw('weight');
      const lit = weight.reduce((n, one) => n + ((one & 0xffffff) !== 0 ? 1 : 0), 0);
      // (HOME's own ring and name on the map are a mark, not light: the same cell for cell in both, close together.)
      const alike = [...weight.keys()].filter((i) => !tones.has(weight[i]) && weight[i] === natural[i]);
      const HOME_MARK = () => alike.length < 300;
      const other = weight.reduce((n, one, i) => n + (tones.has(one) || (one === natural[i] && HOME_MARK(i)) ? 0 : 1), 0);
      claim(14, `${what} (${at} of the cycle): there, and in WEIGHT's own inks alone (${lit} cells, ${other} of others)`, lit > 20 && other === 0 && natural.some((one) => !tones.has(one)));
    }
    // A hole just born is as small on the map as in every other way of seeing (`grownOf`): the biggest of them, looked at close to.
    {
      const S = L.of('cyclical/sim.ts');
      const { cycle, rails } = omega(L, { at: 0.4 }, { into: false }).state.cosmos;
      const k = rails.holeMass.reduce((best, mass, n) => (mass > rails.holeMass[best] ? n : best), 0);
      const p = omega(L, { colours: 'true', at: cycle.holes[k].born + 0.02 }, { into: false });
      p.run(4, 99);
      const c = p.state.cosmos;
      const { w, h } = p.env;
      // (The holes lie lowest of all, so they are seen from a little farther off than the galaxies.)
      const { refocus, LIFT } = L.of('cyclical/lift.ts');
      const whole = () => S.discOf(c.rails.holeMass[k], S.viewAt(w, h, { ...c.root.cam, z: refocus(c.root.cam.z, c.root.cam.lift ?? 0, LIFT.floor) }).s, h);
      Object.assign(c.root.cam, { x: c.rails.holeX[k], y: c.rails.holeY[k] });
      for (c.root.cam.z = 1; whole() < 16 && c.root.cam.z < 60; c.root.cam.z *= 1.1);
      const r = whole() * S.grownOf(c.cycle, c.rails.f, k);
      p.state.passage = undefined;
      for (let n = 0; n < 60; n += 1) O.omegaEngine.render(p.state, { ...p.v, layer: 'weight' }, p.pixels, palette, p.env);
      const top = L.of('seeing/weigh-web.ts').weightInks(palette, E.pixel(0, 0, 0)).at(-1);
      const row = (h >> 1) * w;
      let [left, right] = [w >> 1, w >> 1];
      while (left > 0 && p.pixels[row + left - 1] === top) left -= 1;
      while (right < w - 1 && p.pixels[row + right + 1] === top) right += 1;
      const across = p.pixels[row + (w >> 1)] === top ? right - left + 1 : 0;
      claim(14, `a hole just born is on the map no bigger than it has grown (${across} cells across, of ${(2 * r).toFixed(1)} now and ${(2 * whole()).toFixed(0)} grown)`, across > 0 && Math.abs(across - 2 * r) <= 2 && whole() > 3 * r);
    }
    return out;
  }
  if (scene === 'eye') {
    const T = L.of('starfieldplus/terrain/index.ts');
    const TU = L.of('starfieldplus/turns.ts');
    const G = L.of('seeing/looking.ts');
    // (Every sun there, born or not, as check-omega-unlit has it: what is asked is how a lit world looks in each layer. SUNS LIVE AND DIE has each born at its own
    // moment of its galaxy's life; the map that gathers gently takes galaxy 3610 later than today's, so there the sun of the world looked at was not born yet, and it was dark.)
    L.of('starfieldplus/sun-now.ts').SUNS_LIVE.on = false;
    let [p, at] = [null, null];
    for (let nth = 0; nth < 8 && at === null; nth += 1) {
      p = omega(L, { colours: 'true' }, { nth });
      const { systems, sb } = p.sky();
      for (let k = 0; k < systems.length && at === null; k += 1) for (let n = 0; n < systems[k].planets.length && at === null; n += 1) if (sb.how[k] === 0 && T.isEyeBody(TU.turnBody(systems, k, n))) at = [k, n];
    }
    if (at === null) return [[12, 'an EYE world to look at', false]];
    const g = p.sky();
    // (ONE WORLD CLOCK: a galaxy begins at the shared hour; what this looks at was chosen at hour nought, so it is put there.)
    { const from = p.state.line.orbit; g.t -= from; g.simT -= from; g.heldT += from; g.heldClock += from; }
    L.of('starfieldplus/sim.ts').goTo(g, at[0], p.gv(), at[1]);
    p.skip(700);
    const O = L.of('cyclical/dive.ts');
    const f = L.of('starfieldplus/framing.ts');
    // (To the side its sun lights, noon straight under him, wherever the flight has come to: it was half way round from there, and a flight may take its time: ROLL JUMP,
    // 2026-12-24.)
    {
      const noon = L.of('starfieldplus/universe.ts').placeOnOrbit(g.systems[at[0]].planets[at[1]], L.of('starfieldplus/sim.ts').simTime(g), { x: 0, y: 0, z: 0 });
      Object.assign(g.visit, { yaw: Math.atan2(noon.x, noon.z), pitch: 0.08 });
    }
    g.visit.zoom = g.visit.shown = f.skylineZoom(g, g.visit, p.gv()) * (4 / f.SKYLINE);
    p.skip(3);
    const draw = (layer) => { p.state.passage = undefined; for (let k = 0; k < 12; k += 1) O.omegaEngine.render(p.state, { ...p.v, layer }, p.pixels, palette, p.env); const px = p.pixels; const { w, h } = p.env; const got = []; for (let y = Math.floor(h * 0.4); y < h * 0.6; y += 1) for (let x = Math.floor(w / 2 - h * 0.1); x < w / 2 + h * 0.1; x += 1) got.push(px[y * w + x]); return got; };
    const [n, s, h] = ['natural', 'gases', 'heat'].map(draw);
    claim(12, 'an EYE world from orbit, the real picture: its middle in colour in NATURAL, and never gold in GASES', n.some((c) => Math.abs((c & 255) - ((c >>> 16) & 255)) > 40) && !s.some(gold));
    // (The site's own colours: under its sun it is pale orange, 586 of 765; its ground mixed from the dyes, as it first was, 259.)
    const light = h.map((c) => (c & 255) + ((c >>> 8) & 255) + ((c >>> 16) & 255)).sort((a, b) => a - b)[h.length >> 1];
    claim(12, `and in HEAT its middle glows by its warmth (${light} of 765)`, light > 420);
    // Coming down to its ground, still over it: the horizon is where it is, whatever it is seen through.
    const away = () => L.of('starfieldplus/sim.ts').terrainAway(g) ?? 9;
    for (let n = 0; n < 200 && !(away() < 1.3); n += 1) { p.act('zoom-in'); p.skip(1); }
    const over = away();
    const lum = (c) => 0.3 * (c & 255) + 0.59 * ((c >>> 8) & 255) + 0.11 * ((c >>> 16) & 255);
    // (In HEAT it is the first of four rows of ground right across: space is black there but for its stars, and the coldest ground is not. By the steepest step of light, as in
    // WEIGHT, a coast or a cloud took its place from ten sides of twelve, while the pictures had it in one place from all of them.)
    const ground = (from) => { const { w, h } = p.env; const all = (y) => { for (let x = from; x < from + 8; x += 1) if (lum(p.pixels[y * w + x]) < 1) return false; return true; }; for (let y = 0; y < h - 4; y += 1) if ([0, 1, 2, 3].every((n) => all(y + n))) return y; return 0; };
    const horizon = (layer) => { draw(layer); const { w, h } = p.env; return [0.2, 0.5, 0.8].map((a) => { const row = (y) => { let sum = 0; for (let x = Math.floor(w * a); x < w * a + 8; x += 1) sum += lum(p.pixels[y * w + x]); return sum; }; if (layer === 'heat') return ground(Math.floor(w * a)); let [at, most] = [0, -1]; for (let y = 3; y < h - 3; y += 1) { const step = Math.abs(row(y + 2) + row(y + 1) - row(y - 1) - row(y - 2)); if (step > most) [at, most] = [y, step]; } return at; }); };
    const [warm, heavy] = ['heat', 'weight'].map(horizon);
    claim(14, `over its ground (${over.toFixed(2)} radii from its middle) WEIGHT has the horizon where HEAT has it (rows ${warm.join(', ')} and ${heavy.join(', ')} of ${p.env.h})`, warm[1] > 5 && warm.every((y, n) => Math.abs(y - heavy[n]) <= 3));
    // Down on it: all one pull, so WEIGHT is what NATURAL is, cell for cell, and the corner says why.
    const S = L.of('seeing/switch.ts');
    const words = (layer) => S.seenIn({ colours: 'true', layer }, O.omegaEngine.meters(p.state, { ...p.v, layer }, p.env));
    const whole = (layer) => { draw(layer); return Uint32Array.from(p.pixels); };
    const unlike = () => { for (let k = 0; k < 6; k += 1) draw('natural'); const [a, b] = ['natural', 'weight'].map(whole); return a.reduce((n, c, i) => n + (c !== b[i] ? 1 : 0), 0) / a.length; };
    const above = [unlike(), words('weight')];
    for (let n = 0; n < 60 && !(away() < 1.045); n += 1) { p.act('zoom-in'); p.skip(6); }
    p.skip(40);
    const below = [unlike(), words('weight')];
    claim(14, `standing on it WEIGHT shows what NATURAL does (${(100 * below[0]).toFixed(1)}% of the cells other), and from over it its own map (${(100 * above[0]).toFixed(0)}%)`, below[0] === 0 && above[0] > 0.5);
    claim(14, `and the corner says why, there alone (${above[1]} / ${below[1]})`, /WHERE THE MASS IS/.test(above[1]) && /ALL ONE PULL/.test(below[1]) && words('natural') === S.WAYS.map((way) => `SEEN IN ${way.label}. ${way.line}`)[0]);
    // What you hear of its air is what you hear, whatever you look through.
    const hears = (layer) => { draw(layer); const { air, wind, storm } = g.hear; return JSON.stringify([air, wind, storm]); };
    const heard = ['natural', 'weight'].map(hears);
    claim(14, `down in its air (${away().toFixed(2)} radii) WEIGHT sounds as NATURAL does (${heard.join(' and ')})`, heard[0] === heard[1] && g.hear.air > 0.1);
    // (A little up and down again just there does not flick between the two.)
    const asked = [1.14, 1.16, 1.19, 1.21, 1.16, 1.14].map((radii) => O.onWorld({ ...p.state, get down() { return p.was; }, set down(is) { p.was = is; }, galaxy: { visit: { deck: radii } } }));
    claim(14, `down begins at one height and ends a little over it (${asked.join(' ')})`, asked.join() === 'true,true,true,false,false,true');
    return out;
  }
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
    // The galaxies about you, kept from the web as you came in: each layer's own inks, in the same places, and their own again after.
    const skyIs = (layer) => { draw(layer); return (p.state.sky ?? []).map((g) => ({ ink: g.ink, at: [g.dot, g.x, g.y, g.z, g.size, g.flat, g.lean].join() })); };
    const skies = [undefined, 'natural', 'gases', 'heat', undefined].map(skyIs);
    const inksOf = (sky) => sky.map((g) => g.ink).join();
    claim(7, `the ${skies[0].length} galaxies about you take each layer's inks, not the one you came in with, and give them back`, skies[0].length > 20 && inksOf(skies[2]) !== inksOf(skies[1]) && inksOf(skies[3]) !== inksOf(skies[1]) && inksOf(skies[3]) !== inksOf(skies[2]) && inksOf(skies[4]) === inksOf(skies[0]) && skies.every((sky) => sky.map((g) => g.at).join() === skies[0].map((g) => g.at).join()));
    // WHOLE, the chart of the universe (`cyclical/survey.ts`), from inside this galaxy: looked at another way there, the picture of the way back is of that way.
    {
      const V = L.of('cyclical/survey.ts');
      const shown = (layer) => { const v = { ...p.v, layer, colours: 'true' }; V.surveyEngine.render(p.state, v, p.pixels, palette, p.env); return Buffer.from(Uint32Array.from(p.pixels).buffer); };
      const go = (n) => { for (let k = 0; k < n; k += 1) { L.tick(16); V.surveyEngine.step(p.state, p.v, p.env); } };
      const taken = [];
      const { render } = O.omegaEngine;
      O.omegaEngine.render = (state, v, ...rest) => { taken.push(v.layer); return render(state, v, ...rest); };
      p.state.passage = undefined;
      V.surveyEngine.action(p.state, 'survey', p.v, p.env);
      go(1); shown('natural'); go(200);
      const chart = shown('natural');
      const began = shown('heat');
      p.state.passage = undefined;
      const heat = shown('heat');
      claim(7, 'on the chart of the WHOLE universe a layer shows, and one passes into the next there too', !chart.equals(heat) && chart.equals(began));
      taken.length = 0;
      V.surveyEngine.action(p.state, 'survey', p.v, p.env);
      go(2); shown('heat'); go(2); shown('heat');
      claim(7, 'and the way back into the galaxy is by a picture of it taken in the way you see now, once', taken.join() === 'heat');
      go(200);
      O.omegaEngine.render = render;
      claim(7, 'back, no layer is left on', (shown('heat'), Y.SEEING.layer === 'off') && !V.surveying(p.state));
    }
    // WEIGHT marks every far sun a click finds.
    {
      const lists = L.of('starfieldplus/draw-lists.ts');
      draw('weight');
      const px = Uint32Array.from(p.pixels);
      const suns = lists.farStarsDrawn();
      // (The one ink most of them have, and next to nothing else has: a chart's own tone would be all over it.)
      const inks = suns.map(([, x, y]) => px[(y | 0) * p.env.w + (x | 0)]);
      const ink = inks.reduce((best, c) => (inks.filter((o) => o === c).length > inks.filter((o) => o === best).length ? c : best), inks[0]);
      const marked = suns.filter(([, x, y]) => px[(y | 0) * p.env.w + (x | 0)] === ink).length;
      const cells = px.reduce((n, c) => n + (c === ink ? 1 : 0), 0);
      claim(14, `WEIGHT has a mark where a far sun can be clicked (${marked} of ${suns.length}, ${cells} cells of that ink)`, suns.length > 20 && marked > suns.length * 0.7 && cells <= suns.length);
    }
    // The rings of a hand that pulls (POWERS) are where NATURAL has them, but on a sun's bright cells: there they darken nothing (`on-page.ts`), so NATURAL shows none.
    {
      const g = p.sky();
      const SIMS = L.of('starfieldplus/sim.ts');
      SIMS.goTo(g, 1, p.gv(), -1);
      p.skip(700);
      const { x, y, z } = g.systems[g.visit.system];
      const cellsOf = (layer) => { g.sb.well = null; g.sb.touched = true; for (let k = 0; k < 10; k += 1) draw(layer); const bare = Uint32Array.from(p.pixels); g.sb.well = { x, y, z }; draw(layer); g.sb.well = null; const at = []; for (let i = 0; i < bare.length; i += 1) if (bare[i] !== p.pixels[i]) at.push(i); return { at, bare, with: Uint32Array.from(p.pixels) }; };
      const [plain, heavy] = ['natural', 'weight'].map(cellsOf);
      const [seen, weighed] = [plain.at, heavy.at];
      const over = (i) => [0, 8, 16].every((by) => ((plain.bare[i] >>> by) & 255) >= ((heavy.with[i] >>> by) & 255));
      const there = weighed.filter((i) => seen.includes(i)).length;
      claim(14, `the pulling hand's rings are in WEIGHT where NATURAL has them (${weighed.length} cells: ${there} among NATURAL's ${seen.length}, the rest on cells brighter than they are)`, seen.length > 0 && there > 0 && weighed.every((i) => seen.includes(i) || over(i)));
    }
    // At the galaxy's great hole, whose light and streams keep colours of their own.
    p.act(O.TO_HEART ?? 'toheart');
    const g = p.sky();
    if (!g.visit?.heart) L.of('starfieldplus/sim.ts').goToHeart(g, 0, p.gv());
    // (ONE WORLD CLOCK: at hour nought, as this was chosen; at the shared hour one cell of 36,864 comes back 1 of 255 lighter, a rounding.)
    { const h = p.state.line.orbit; g.t -= h; g.simT -= h; g.heldT += h; g.heldClock += h; g.heldAir += h; }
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
  { name: 'far light laid over the map', part: 14, file: 'cyclical/sim.ts', from: '    weighed(state, pixels, palette, w, h, view, low, seen, cycle, rails, calm, momentOf(state) / Math.max(1, speed), main, env.still === true);\n', to: '    weighed(state, pixels, palette, w, h, view, low, seen, cycle, rails, calm, momentOf(state) / Math.max(1, speed), main, env.still === true);\n    drawBent(pixels, w, h, { ...low, tick: state.tick }, cycle, rails, palette, state.ground, 1);\n', scene: 'far' },
  { name: 'the ground a ball straight ahead', part: 14, file: 'seeing/weigh.ts', from: 'const down = terrainNow === null ? null : terrainNow.basis;', to: 'const down = terrainNow === null || drawn >= 0 ? null : terrainNow.basis;', scene: 'eye' },
  { name: 'the universe\'s edge not gone round', part: 14, file: 'seeing/weigh-web.ts', from: 'const near = (d: number, span: number): number => d - span * Math.round(d / span);', to: 'const near = (d: number, span: number): number => d + span * 0;' },
  { name: 'one slice of the map with motion off', part: 14, file: 'seeing/weigh-web.ts', from: 'while (still && ', to: 'while (still && w < 0 && ' },
  { name: 'your own hole left off the map', part: 14, file: 'cyclical/sim.ts', from: "poke.kind === 'hole' ? pokeMass(CYCLICAL_CLOCK.now() - poke.at) : 0", to: '0', scene: 'far' },
  { name: 'the end lit', part: 14, file: 'cyclical/sim.ts', from: '    if (weighs) weighLight(', to: '    if (weighs && w < 0) weighLight(', scene: 'ends' },
  { name: 'a hole full grown as it is born', part: 14, file: 'cyclical/sim.ts', from: 'const r = holeDisc(cycle, rails, k, s / low.k, h);\n      if (!(r > 0))', to: 'const r = discOf(rails.holeMass[k], s / low.k, h);\n      if (!(r > 0))', scene: 'ends' },
  { name: 'the opening lit', part: 14, file: 'cyclical/sim.ts', ...(ONE_ON ? { from: "    if (SEEING.layer !== 'weight') return;\n    weighLight(", to: "    return;\n    weighLight(" } : { from: "  if (SEEING.layer === 'weight') weighLight(", to: "  if (SEEING.layer === 'weight' && w < 0) weighLight(" }), scene: 'ends' },
  { name: 'nothing past the view\'s own sheet', part: 14, file: 'seeing/weigh-web.ts', from: '      const { base } = kept;', to: '      const base = null as Laid | null;' },
  { name: 'far suns not marked', part: 14, file: 'seeing/weigh.ts', from: 'n < farPick.n; n += 1) put', to: 'n < 0; n += 1) put', scene: 'galaxy' },
  { name: 'the whole universe\'s map again and again in fast time', part: 14, file: 'seeing/weigh-web.ts', from: '!kept.baseLast && ', to: '' },
  { name: 'marks through the galaxy\'s camera', part: 14, file: 'starfieldplus/sim.ts', from: '    state.camera = all.realCamera;', to: '', scene: 'galaxy' },
  { name: 'the map\'s sides left thin', part: 14, file: 'cyclical/darksheet.ts', from: 'if (x > -1 && y > -1 && x < w && y < h) atSide(', to: 'if (x > w) atSide(' },
  { name: 'the solid dark matter left on', part: 14, file: 'cyclical/dive.ts', from: '    showClay(false);\n', to: '', scene: 'clay' },
  { name: 'the solid dark matter in every layer', part: 14, file: 'cyclical/dive.ts', from: "showClay(SEEING.layer === 'weight');", to: 'showClay(true);', scene: 'clay' },
  { name: 'the ground two flat browns', part: 14, file: 'cyclical/dive.ts', from: "values.layer === 'weight' && !web && onWorld(state) ? { ...values, layer: 'natural' } : values", to: 'values', scene: 'eye' },
  { name: 'WEIGHT is NATURAL over the ground too', part: 14, file: 'cyclical/dive.ts', from: '{ down: 1.15, up: 1.2 }', to: '{ down: 2.4, up: 2.5 }', scene: 'eye' },
  { name: 'the corner says nothing of it', part: 14, file: 'seeing/switch.ts', from: 'if (nothingToWeigh(values, meters)) return', to: 'if (nothingToWeigh(values, [])) return', scene: 'eye' },
  { name: 'no solid dark matter in WEIGHT', part: 14, file: 'cyclical/dive.ts', from: "showClay(SEEING.layer === 'weight');", to: '', scene: 'clay' },
  { name: 'its body over the map', part: 14, file: 'seeing/weigh-web.ts', from: 'if (tone > sheet[i]) sheet[i] = tone;', to: 'sheet[i] = tone;', scene: 'clay' },
  { name: 'every thread as strong as a knot', part: 14, file: 'cyclical/darksheet.ts', from: 'const up = Math.min(1, (weighs - LEADS.least) * rises);', to: 'const up = 1;' },
  { name: 'every galaxy the top of the scale', part: 14, file: 'seeing/weigh-web.ts', from: 'const SPECK = Math.round(TONES * 0.36);', to: 'const SPECK = TONES - 1;' },
  { name: 'a galaxy over a knot darkens it', part: 14, file: 'seeing/weigh-web.ts', from: 'if (weighsLess(tones, pixels[at], SPECK)) pixels', to: 'pixels' },
  { name: 'the map laid in one go', part: 14, file: 'seeing/weigh-web.ts', from: '} while (SLICE.now() - from < SLICE.ms);', to: '} while (true);' },
  { name: 'the map left behind by a hand', part: 14, file: 'seeing/weigh-web.ts', from: '(near(view.cx - shown.cx, W) * shown.s) / shown.of + gw / 2', to: 'gw / 2' },
  { name: 'cold gas blue in every layer', part: 12, file: 'seeing/looking.ts', from: "SEEING.layer === 'heat' ? inked(eyeOf('heat', palette).scale[0], 0.7) : own", to: 'own' },
  { name: 'snow hot', part: 12, file: 'seeing/looking.ts', from: 'white: 0.16, vellum', to: 'white: 0.9, vellum' },
  { name: 'burnt rock cold', part: 12, file: 'seeing/looking.ts', from: 'BASALT: 0.94', to: 'BASALT: 0.2' },
  { name: 'slopes the wrong way up', part: 12, file: 'seeing/looking.ts', from: 'const SLOPES = [0.6, 0.74, 0.87, 0.95, 1];', to: 'const SLOPES = [1, 0.95, 0.87, 0.74, 0.6];' },
  { name: 'no white of its own', part: 12, file: 'seeing/looking.ts', from: '{ white: 0xffffffff, ...palette }', to: 'palette' },
  { name: 'GASES\' gold sun on the land', part: 12, file: 'seeing/looking.ts', from: "(SEEING.layer === 'gases' ? inked(eyeOf('gases', palette).suns[0], 0.6) : sun)", to: 'sun' },
  { name: 'the gold sun handed to the ground', part: 12, file: 'starfieldplus/draw-bodies.ts', from: 'sun: landSun(palette, ', to: 'sun: ((_: Palette, c: number) => c)(palette, ', scene: 'eye' },
  { name: 'HEAT\'s ground mixed from dyes', part: 12, file: 'starfieldplus/draw-bodies.ts', from: '          inks: groundInks(palette),\n', to: '', scene: 'eye' },
  { name: 'the far light keeps the layer before', part: 13, file: 'cyclical/darkmatter.ts', from: 'let key = `${SEEING.layer} ', to: 'let key = `', scene: 'far' },
  { name: 'the bent galaxies keep the layer before', part: 13, file: 'cyclical/darkweb.ts', from: ' && seen.way === SEEING.layer;', to: ';', scene: 'far' },
  { name: 'the bent galaxies NATURAL in every layer', part: 13, file: 'cyclical/darkweb.ts', from: '  const way = SEEING.layer;', to: "  const way: string = 'natural';", scene: 'far' },
  { name: 'the galaxies about you keep the layer you came in with', part: 7, file: 'cyclical/dive.ts', from: 'if (state.sky) state.sky = skyIn(', to: 'if (state.sky && state.sky.length < 0) state.sky = skyIn(', scene: 'galaxy' },
  { name: 'the way back in the layer you left in', part: 7, file: 'cyclical/survey.ts', from: 'survey.shotIn !== layerOfValues(values)', to: 'survey.shotIn === undefined', scene: 'galaxy' },
  { name: 'the chart jumps to the next layer', part: 7, file: 'cyclical/survey.ts', from: '  seen(state, values, pixels, env, () => {', to: '  state.passage = undefined;\n  seen(state, values, pixels, env, () => {', scene: 'galaxy' },
  { name: 'the layer left on', part: 7, file: 'cyclical/dive.ts', from: 'seeThrough(null);', to: '', scene: 'galaxy' },
  { name: 'the hole keeps the layer\'s colours', part: 9, file: 'starfieldplus/around.ts', from: ' || sourcesIn !== SEEING.layer', to: '' },
  { name: 'one memory for every pane', part: 8, file: 'cyclical/sim.ts', from: "(state.seenIn ?? 'off') === SEEING.layer", to: "((globalThis.__one ??= 'off') === SEEING.layer || ((globalThis.__one = SEEING.layer), false))", scene: 'web' },
];

// A picture is played in a process of its own, all of them side by side: --picture <scene> [plant's name] says its claims as JSON.
// (`--only pure,far`: those scenes' claims and plants alone, while working on them; `pure`: the ones that draw no OMEGA picture. The whole of it is the proof.)
const ONLY = process.argv[2] === '--only' ? process.argv[3].split(',') : null;
const wanted = (scene) => ONLY === null || ONLY.includes(scene ?? 'pure');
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
  const pure = wanted() ? claimsOf(loader()) : [];
  const scenes = {};
  [scenes.galaxy, scenes.web, scenes.far, scenes.eye, scenes.ends, scenes.clay] = await Promise.all(['galaxy', 'web', 'far', 'eye', 'ends', 'clay'].map((scene) => (wanted(scene) ? played(scene) : [])));
  const clean = [...pure, ...(scenes.galaxy ?? [[7, 'the galaxy was never drawn', false]]), ...(scenes.web ?? [[8, 'the web was never drawn', false]]), ...(scenes.far ?? [[13, 'the web close to was never drawn', false]]), ...(scenes.eye ?? [[12, 'the EYE world was never drawn', false]]), ...(scenes.ends ?? [[14, 'the ends of a cycle were never drawn', false]]), ...(scenes.clay ?? [[14, 'the dark ages were never drawn', false]])];
  for (const [part, words, holds] of clean) {
    if (!holds) bad += 1;
    console.log(`${holds ? 'ok  ' : 'RED '} ${part}. ${words}`);
  }
  const plants = PLANTS.filter((plant) => wanted(plant.scene));
  const tried = await Promise.all(plants.map(async (plant) => (plant.scene === undefined ? claimsOf(loader(plant)) : await played(plant.scene, plant.name))));
  plants.forEach((plant, i) => {
    // (Only a claim that held in the clean run counts: one that is red anyway catches nothing.)
    const was = plant.scene === undefined ? pure : (scenes[plant.scene] ?? []);
    if (tried[i] === null) console.log(`plant "${plant.name}": its picture was never drawn (the machine too full?)`);
    const red = (tried[i] ?? []).filter(([, , holds], n) => !holds && was[n]?.[2] === true).map(([part]) => part);
    const caught = red.includes(plant.part);
    if (!caught) bad += 1;
    console.log(`${caught ? 'ok  ' : 'RED '} plant "${plant.name}": ${caught ? `caught by ${plant.part}` : `not caught (red: ${red.join(', ') || 'none'})`}`);
  });
  console.log(bad === 0 ? `omega-seeing: ${clean.length} claims and ${plants.length} plants ran${ONLY === null ? '' : ` (only ${ONLY.join(', ')})`}` : `omega-seeing: ${bad} RED`);
  process.exit(bad === 0 ? 0 : 1);
})();
