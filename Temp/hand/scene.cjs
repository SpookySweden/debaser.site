// A hand on a real world, seen: the site's own drawing (world.cjs) with the hand's land under it, the laws run in step with the pictures.
const path = require('node:path');
const bench = require('./world.cjs');
const { TERRAIN } = bench;
function open({ kind = 'temperate', nth = 3, plants = [], W = 480, H = 270, white = true } = {}) {
  const L = bench.load({ plants });
  const H1 = {}; for (const n of ['places', 'ground', 'land', 'step', 'hands', 'look', 'shown', 'pick']) H1[n] = L.get(path.join(TERRAIN, 'hand', `${n}.ts`));
  L.FIN.READ.on = true; L.get(path.join(TERRAIN, 'hand', 'switch.ts')).HAND.on = true;
  const { w, system, planet, body } = bench.worldOf(L, kind, nth);
  const net = L.get(path.join(TERRAIN, 'rivers.ts')).makeRivers(w); L.get(path.join(TERRAIN, 'rivers.ts')).bakeRiversSome(net, Infinity);
  const land = H1.land.makeLand(H1.ground.groundsOf(w, net), w.seed | 0);
  const eye = H1.look.makeEye(), shown = H1.shown.makeShown();
  const ts = Object.assign(L.T.makeTerrainState(), { riversAtOnce: true });
  L.TL.handOn.came = (wt, t) => H1.shown.came(shown, t);
  let list = [];
  L.TL.handOn.before = (wt, frame) => { if (list.length > 0) { H1.shown.take(shown, wt, list); list = []; } return H1.shown.lay(shown, frame, 1e9, () => 0); };
  const palette = bench.paletteOf(L, white), focal = Math.max(W, H) * 0.55, fov = Math.atan(H / 2 / focal), px = new Uint32Array(W * H);
  const pick = (l, at) => palette[l[Math.min(l.length - 1, Math.floor(at * l.length))]] ?? 0xffffffff;
  const basis = { px: 0, py: 0, pz: 0, rx: 0, ry: 0, rz: 0, dx: 0, dy: 0, dz: 0, fx: 0, fy: 0, fz: 0 };
  const S = { dir: path.join(TERRAIN, 'hand'), L, H: H1, w, net, land, eye, shown, ts, W, H1, px, clock: 1000, sun: [0, 1, 0], cam: null, fov };
  S.look = (g, t, away) => { S.cam = L.T.makeCamera(...g, ...t, away, 0.003); S.cam.idle = -1e9; for (let k = 0; k < 90; k += 1) L.T.cameraStep(S.cam, 1 / 60, fov); };
  S.tell = (all = false) => { H1.look.looks(land, eye, list, all); };
  S.run = (n, each) => { for (let k = 0; k < n; k += 1) { each?.(k); H1.step.step(land); if (k % 3 === 2) { S.tell(); if (list.length > 400) S.settleList(); } } };
  // (Only the newest look of a tile matters.)
  S.settleList = () => { list = [...new Map(list.map((l) => [l.key, l])).values()]; };
  S.draw = () => {
    L.T.cameraBasis(S.cam, basis); px.fill(0);
    return L.T.terrainDraw(ts, w, px, W, H, { cx: W / 2, cy: H / 2, r: H / 2, away: Infinity, lx: S.sun[0], ly: S.sun[1], lz: S.sun[2], spin: 0, tilt: 0, frame: [1, 0, 0, 0, 1, 0, 0, 0, 1], colour: pick(L.dyes.PLANET_DYES, L.systems[system].planets[planet].tone % 1), sun: pick(L.dyes.SUN_HEAT, L.systems[system].heat), airHeight: body.air, palette, clock: S.clock, airClock: S.air ?? S.clock, manmade: false, fovHalf: fov, camera: { ...basis }, bakeMs: 1e6, now: () => 0, crispStep: 0, weather: null });
  };
  /** The tool's own ring and drops over the picture just drawn. */
  S.overlay = (door) => { L.T.cameraBasis(S.cam, basis); const seen = [...ts.seen.values()][0]; if (door.draw !== null && L.T.awayOf(S.cam) < 1.05 && seen) door.draw(px, W, H, { tiles: seen.tiles, basis, fovHalf: fov, frame: ts.frame, clock: S.clock, palette }); };
  /** The place under a cell of the picture: { key, x, y }, or null for the sky. */
  S.under = (cx, cy) => { L.T.cameraBasis(S.cam, basis); const out = new Float64Array(3); if (!H1.pick.pickGround([...ts.seen.values()][0].tiles, basis, fov, (cx - W / 2) / (H / 2), (cy - H / 2) / (H / 2), ts.frame, S.clock, out)) return null; H1.places.placeAt(...out); const [key, x, y] = H1.places.AT; return { key, x, y, at: [...out] }; };
  S.hand = (what, p, width = 12, take = false) => H1.hands.act(land, what, p.key, p.x, p.y, width, take);
  /** Drawn till every tile is there. */
  S.whole = () => { let s = null; for (let k = 0; k < 60; k += 1) { S.clock += 0.5; s = S.draw(); if (s.wanted === 0 && k > 17) break; } return s; };
  return S;
}
const unit = (v) => { const l = Math.hypot(...v); return v.map((c) => c / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** A good stretch of river: the net's cell with flow in reach, low hills about it, and the way it runs. */
function riverSpot(S, nth = 0) {
  const { net } = S; const found = [];
  for (let c = 0; c < net.cells; c += 1) if (net.down[c] >= 0 && net.height[c] > 0.03 && net.flow[c] > net.maxFlow * 0.12) found.push(c);
  found.sort((a, b) => net.flow[b] - net.flow[a]);
  const c = found[nth], d = net.down[c]; const g = unit([...net.P.subarray(c * 3, c * 3 + 3)]), to = unit([...net.P.subarray(d * 3, d * 3 + 3)]);
  let t = to.map((v, i) => v - g[i]); const k = t.reduce((s, v, i) => s + v * g[i], 0); t = unit(t.map((v, i) => v - k * g[i]));
  return { g, t, side: cross(g, t), many: found.length };
}
/** Looking up a river from the middle of one of the net's own steps (cell `c`), `away` radii out. */
function overCell(S, c, away) { const { net } = S, d = net.down[c]; const p = unit([0, 1, 2].map((i) => net.P[c * 3 + i] * 0.5 + net.P[d * 3 + i] * 0.5)); let t = [0, 1, 2].map((i) => net.P[c * 3 + i] - net.P[d * 3 + i]); const k = t.reduce((s, v, i) => s + v * p[i], 0); t = unit(t.map((v, i) => v - k * p[i])); const side = cross(p, t); S.sun = unit(p.map((v, i) => v * 0.55 + side[i] * 0.75 + t[i] * 0.3)); const back = unit(p.map((v, i) => v - t[i] * (away - 1) * 2.2)); S.look(back, t, away); return { p, t, side }; }
module.exports = { overCell, open, riverSpot, unit, cross, bench };
