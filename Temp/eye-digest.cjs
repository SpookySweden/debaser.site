// EYE WORLDS: a fingerprint of the worlds that are NOT eye worlds (what they are, their ground, climate and tiles), for one
// copy of the source. `node Temp/eye-digest.cjs [folder holding app/lib]`; check-terrain-eye.cjs holds it to main's own.
const crypto = require('node:crypto');
const path = require('node:path');
const { makeLoader, ROOT } = require('./terrain-bake2/loader.cjs');
const NEWER = new Set(['shattered', 'drowned', 'salt']);
/** Every world's first facts; then, for `per` worlds of each kind: 700 places' height, slope, heat, wet and biome, and four baked tiles. */
function digest(root = ROOT, per = 3, load = makeLoader()) {
  const SF = path.join(root, 'app', 'lib', 'backdrops', 'starfieldplus');
  const T = load(path.join(SF, 'terrain', 'index.ts'));
  const TL = load(path.join(SF, 'terrain', 'tiles.ts'));
  const P = load(path.join(SF, 'terrain', 'planet.ts'));
  const U = load(path.join(SF, 'universe.ts'));
  const B = load(path.join(SF, 'bodies.ts'));
  const E = load(path.join(root, 'app', 'lib', 'backdrops', 'engine.ts'));
  const themes = load(path.join(root, 'app', 'lib', 'ui', 'themes.ts'));
  const palette = {};
  // (The engine's own dyes, all a visitor's page hands the sky, CanvasBackdrop.tsx: a theme's new dye must not move a world here.)
  for (const [name, hex] of Object.entries(themes.DYES)) if (E.DYES.includes(name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`))) palette[name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)] = E.pixelFromHex(hex);
  TL.bakeHand.start = null;
  const NOW = makeLoader()(path.join(ROOT, 'app', 'lib', 'backdrops', 'starfieldplus', 'terrain', 'planet.ts'));
  const out = {};
  const facts = crypto.createHash('sha1');
  const left = {};
  let counted = 0;
  const r = (v) => Math.round(v * 1e6);
  for (const e of B.makeBodies(U.makeUniverse())) for (const b of e.bodies) {
    // (A locked world with air and ground is the one kind that changes.)
    if (b.locked === true && b.kind === 'rocky' && b.air > 0) continue;
    // (Nor the kinds made after it, by this copy's own rule, whichever copy is read: SHATTERED, DROWNED and SALT WORLDS: terrain/shattered.ts, drowned.ts, salt.ts.)
    if (NEWER.has(NOW.worldBasics(b, e.suns[0]).kind)) continue;
    counted += 1;
    const q = P.worldBasics(b, e.suns[0]);
    facts.update(`${b.id} ${q.kind} ${q.seed} ${r(q.light)} ${r(q.water)} ${r(q.thick)};`);
    if (q.kind === 'gas' || q.kind === 'anomaly') continue;
    const n = (left[q.kind] = (left[q.kind] ?? 0) + 1);
    if (n > per && !(b.locked === true && n < 400 && b.kind === 'metal')) continue;
    const w = T.makeWorld(b, e.suns[0]);
    const h = crypto.createHash('sha1');
    const pts = T.fibonacci(700);
    for (let k = 0; k < 700; k += 1) {
      const [x, y, z] = [pts[k * 3], pts[k * 3 + 1], pts[k * 3 + 2]];
      const v = T.sample(w, x, y, z, 0.004, true);
      const s = T.slopeOfOut();
      const biome = T.biomeAt(w, x, y, z, v, s, 0.5);
      h.update(`${r(v)} ${r(s)} ${r(T.CLIMATE[0])} ${r(T.CLIMATE[1])} ${biome};`);
    }
    const wt = T.makeWorldTiles(w, true);
    for (const [face, level] of [[1, 0], [0, 0], [4, 0], [1, 3]]) {
      const t = T.finest(wt, face, 0.1, 0.1, level, 1);
      T.bakeSome(wt, 0, 1e9, () => 0, 1);
      const got = level === 0 ? wt.roots[face] : T.finest(wt, face, 0.1, 0.1, level, 2);
      void t;
      h.update(Buffer.from(got.biome));
      h.update(Array.from(got.height, r).join());
    }
    // Two frames as the site draws them: the whole disc, and low over the ground.
    if (n === 1) for (const near of [false, true]) {
      const W = near ? 152 : 96;
      const H = near ? 86 : 96;
      const px = new Uint32Array(W * H);
      const cam = T.makeCamera(0.3, 0.2, 0.93, 0.9, 0.1, -0.3, 1.02, 0.00005);
      const camera = near ? { camera: T.cameraBasis(cam, { px: 0, py: 0, pz: 0, rx: 0, ry: 0, rz: 0, dx: 0, dy: 0, dz: 0, fx: 0, fy: 0, fz: 0 }), fovHalf: 0.5 } : {};
      const ts = Object.assign(T.makeTerrainState(), { riversAtOnce: true });
      const weather = { rows: 16, cols: 32, sunAt: 1, cloud: Float32Array.from({ length: 512 }, (_, k) => (k % 7) / 8), storm: new Float32Array(512) };
      for (let k = 0; k < 60; k += 1) {
        px.fill(0);
        if (T.terrainDraw(ts, w, px, W, H, { cx: W / 2, cy: H / 2, r: near ? H / 2 : 42, away: near ? Infinity : 6, lx: -0.6, ly: -0.3, lz: near ? 0.74 : -0.74, spin: 0.9, tilt: 0.2, colour: 0xffc0a070, sun: 0xffa0e0ff, airHeight: w.thick > 0 ? 0.04 : 0, palette, clock: 100, manmade: false, weather: w.thick > 0 ? weather : null, bakeMs: 1e6, ...camera }).wanted === 0) break;
      }
      h.update(Buffer.from(px.buffer));
    }
    out[`${b.id} ${q.kind}`] = h.digest('hex').slice(0, 12);
  }
  return { counted, facts: facts.digest('hex').slice(0, 16), worlds: out };
}
module.exports = { digest };
// The pins, from a checkout of the branch before one's own:  node Temp/eye-digest.cjs <folder> [--read-off] > Temp/...
// terrain-others.json: the ground as it is shown; terrain-eye-others.json: with `--read-off`: TERRAIN READABLE and the new EVENING off, as
// check-terrain-eye.cjs draws them. Without it the evening is in the frames and every pin of a world with air is a wrong one.
if (require.main === module) {
  const load = makeLoader();
  // (Its full path: by a short one, such as '.', the ground's files were loaded twice, and the switches set in the copy nobody draws with.)
  const root = path.resolve(process.argv.slice(2).find((one) => !one.startsWith('--')) ?? ROOT);
  if (process.argv.includes('--read-off')) {
    const T = path.join(root, 'app', 'lib', 'backdrops', 'starfieldplus', 'terrain');
    load(path.join(T, 'finish.ts')).READ.on = false;
    load(path.join(T, 'sunair.ts')).EVENING.on = false;
  }
  console.log(JSON.stringify(digest(root, 3, load), null, 1));
}
