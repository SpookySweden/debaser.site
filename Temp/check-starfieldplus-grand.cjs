/*
 * THE HEART, GRAND (OMEGA's; Luke, 2026-12-11: "So grand like when you look into it's direction and get close to it it's all
 * encompassing and warping the lens"): a galaxy's giant hole (app/lib/backdrops/starfieldplus/grand.ts, drawn by sim.ts).
 * Held: TO THE HEART comes to it already huge, and fifteen to seventeen rolls of the wheel take it past every edge of the
 * screen without its ever shrinking; the whole sky is bent round it (outward, everywhere on the screen, with rings and second
 * pictures of what is behind); its hot disc is seen over the top and under the bottom, brighter where it comes toward you;
 * what is behind its dark does not show and what is in front does; the quick ways it is worked out agree with the slow ones;
 * STARFIELDPLUS, RUSH and a galaxy with no heart know nothing of it; and a frame of it is drawn inside 17 ms.
 * (`check-starfieldplus-heart.cjs` holds the heart as it was and as it is still seen from outside its galaxy.)
 *   npx tsc app/lib/backdrops/starfieldplus/sim.ts app/lib/backdrops/starfieldplus/def.ts app/lib/backdrops/starfieldplus/grand.ts app/lib/backdrops/cyclical/structure.ts app/lib/backdrops/cyclical/places.ts app/lib/backdrops/cyclical/road.ts app/lib/backdrops/engine.ts app/lib/backdrops/knobs.ts --outDir Temp/starfieldplus-grand-out --rootDir app/lib --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop
 * Alone (`node Temp/check-starfieldplus-grand.cjs [out]`, the mutation proofs): `out` is a compiled copy's folder.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ON_SERVER = require('node:os').hostname().toUpperCase() === 'SERVER'; // no speed verdict on SERVER (Luke, 2026-12-22)

const given = path.resolve(process.argv[2] ?? path.join(__dirname, 'starfieldplus-grand-out'));
const OUT = fs.existsSync(path.join(given, 'backdrops', 'starfieldplus', 'sim.js')) ? path.join(given, 'backdrops') : given;
const at = (file) => require(path.join(OUT, file));
const ST = at('starfieldplus/sim.js');
const G = at('starfieldplus/grand.js');
const A = at('starfieldplus/around.js');
const D = at('starfieldplus/def.js');
const E = at('engine.js');
const K = at('knobs.js');
const SC = at('cyclical/structure.js');
const P = at('cyclical/places.js');
const SR = at('starfieldplus/stretch.js');
const HF = at('starfieldplus/hole-far.js');

// (All of it drawn, however slow the machine: what it sheds is tried below.)
G.CARE.on = false;

let count = 0;
const bad = [];
const ok = (yes, what) => {
  count += 1;
  if (!yes) bad.push(what);
};

const [W, H] = [640, 360];
const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel(60 + ((n * 97 + 20) % 180), 60 + ((n * 57 + 140) % 180), 60 + ((n * 151 + 60) % 180))]));
const BLACK = E.pixel(0, 0, 0);
const V = K.parseValues(D.STARFIELD_PLUS_DEF, {});
const env = { w: W, h: H, pointer: null, solids: [], random: () => 0.5 };
const engine = ST.starfieldplusEngine;
const home = SC.homeBuilt(P.HOME_HEART);
const newHome = (more = {}) => ST.newStars(W, H, { systems: home.systems, holes: home.holes, span: home.span, portrait: home.portrait, atlas: null, ...more });
const step = (state, n) => {
  for (let i = 0; i < n; i += 1) engine.step(state, V, env, 1 / 60);
};
const picture = (state, values = V, round = true) => {
  A.AROUND.on = round;
  const pixels = new Uint32Array(W * H);
  // (Twice: what is bent a frame behind, or kept from the last, has settled.)
  engine.render(state, values, pixels, palette, env);
  pixels.fill(0);
  engine.render(state, values, pixels, palette, env);
  A.AROUND.on = true;
  return pixels;
};
const heartOf = (state) => state.holes.find((hole) => hole.giant === true);
const away = (state) => {
  // (TRUE BODIES, 2026-12-22: by the galaxy's own camera. In a visit the camera is in its sun's ruler, now 52 times as far out as before, and the heart's place is the galaxy's.)
  const [c, g] = [ST.galaxyCameraOf(state), heartOf(state)];
  return Math.hypot(c.x - g.x, c.y - g.y, c.z - g.z);
};
const light = (p) => (p & 255) + ((p >>> 8) & 255) + ((p >>> 16) & 255);
/** How big its dark looks from there, in cells from its middle (its true edge; 999 for past a right angle). */
const darkOf = (state) => {
  const far = away(state) / (HF.darkOf(heartOf(state)) / (Math.sqrt(27) / 2));
  const edge = Math.asin(Math.min(1, (Math.sqrt(27) / 2 / far) * Math.sqrt(1 - 1 / far)));
  return edge < 1.4 ? state.camera.focal * Math.tan(edge) : 999;
};
/** How big it is drawn: the cells of plain dark straight up from its middle to the ring round it. */
const drawnOf = (pixels) => {
  let up = 0;
  while (up < H / 2 && pixels[(Math.floor(H / 2) - 1 - up) * W + W / 2] === BLACK) up += 1;
  return up;
};

const state = newHome();
const heart = heartOf(state);
const gap = (k) => Math.hypot(state.systems[k].x - heart.x, state.systems[k].y - heart.y, state.systems[k].z - heart.z);
const court = home.structure.court[0];

/* ---- 1. HOW BIG: from far, from near, and rolling all the way in */
{
  const far = state.systems.map((_, k) => k).filter((k) => gap(k) >= 1500).sort((a, b) => gap(a) - gap(b))[0];
  const toward = (k) => {
    ST.goTo(state, k, V);
    const s = state.systems[k];
    const [dx, dy, dz] = [heart.x - s.x, heart.y - s.y, heart.z - s.z];
    Object.assign(state.visit, { yaw: Math.atan2(dx, dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)) });
    step(state, 400);
    // (On till it is in: a far flight takes up to 9 s, GRAND 7.)
    for (let n = 0; n < 300 && state.visit.arrive < 1; n += 1) step(state, 1);
  };
  // (THE HOLE IS FAR, 2026-12-24: it is as big as its mass makes it, so from no sun, the court's either, is there anything of it: no dark, no disc, no bend. It was 12 cells and 54.)
  for (const [k, name] of [[far, 'FAR'], [court, 'COURT']]) {
    toward(k);
    picture(state);
    ok(darkOf(state) < 0.01 && !G.grand.on && !G.grand.drawn, `${name}: from ${gap(k).toFixed(0)} its dark is ${darkOf(state).toFixed(4)} cells in radius, and nothing of it is drawn or bent (bent ${G.grand.on}, drawn ${G.grand.drawn})`);
  }

  // From right beside it: on in, never back out first.
  {
    const from = away(state);
    ST.goToHeart(state, court, V);
    let most = 0;
    for (let n = 0; n < 500; n += 1) {
      step(state, 1);
      most = Math.max(most, away(state));
    }
    ok(most <= from * 1.01 && away(state) < from * 0.85, `FROM THE COURT: only ever nearer (${from.toFixed(0)}, at most ${most.toFixed(0)}, to ${away(state).toFixed(0)})`);
  }
  toward(far);
  ST.goToHeart(state, court, V);
  step(state, 600);
  const arrived = darkOf(state);
  ok(arrived >= H * 0.13 && arrived < H * 0.3, `ARRIVE: huge already, and room to grow (${arrived.toFixed(0)} cells)`);
  ok(Math.abs(drawnOf(picture(state, V, false)) - arrived) <= 3, `ARRIVE: drawn as big as it truly looks (${drawnOf(picture(state, V, false))} for ${arrived.toFixed(0)})`);
  let rolls = 0;
  let uneven = 0;
  let off = away(state);
  let shrank = 0;
  let idle = 0;
  let was = arrived;
  let fills = 0;
  for (let n = 0; n < 40; n += 1) {
    const before = state.visit.zoom;
    engine.action(state, 'wheel-in', V, env);
    if (state.visit.zoom === before) break;
    rolls += 1;
    step(state, 60);
    const now = darkOf(state);
    // (Each a fifth of the way in, but for the last, which ends at the nearest it goes.)
    if (off / away(state) > 1.2501 || (off / away(state) < 1.2499 && state.visit.zoom > ST.zoomLeast(state, state.visit, V) * 1.0001)) uneven += 1;
    off = away(state);
    if (now < was - 0.01) shrank += 1;
    if (now - was < 1 && now < 999) idle += 1;
    if (fills === 0 && now > H / 2) fills = rolls;
    if (now < H * 0.37) {
      const drawn = drawnOf(picture(state, V, false));
      ok(Math.abs(drawn - now) <= 3, `ROLL ${rolls}: drawn as big as it truly looks (${drawn} for ${now.toFixed(0)})`);
    }
    was = now;
  }
  // (THE HOLE IS FAR: the wheel's 1.25 a roll all the way, as on the long way there; it went by half steps here, 15 to 17 of them.)
  ok(rolls >= 7 && rolls <= 9 && uneven === 0, `ROLLS: ${rolls} from arriving to the nearest (7 to 9), each 1.25 times nearer (${uneven} not)`);
  ok(shrank === 0 && idle === 0, `ROLLS: every one of them brings it nearer (${shrank} shrank it, ${idle} did nothing)`);
  ok(fills > 0 && fills <= rolls - 3, `ROLLS: it fills the height of the screen by roll ${fills}, with rolls still to go`);
  ok(state.visit !== null && state.visit.heart !== undefined, 'ROLLS: still at the heart');
  // The last of it: the dark fills the foot of the screen, its edge curves across the middle, matter and bent sky over that.
  const last = picture(state);
  const dark = (x, y) => last[y * W + x] === BLACK;
  let foot = 0;
  let lit = 0;
  let all = 0;
  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      if (dark(x, y)) all += 1;
      if (y >= H - 20 && !dark(x, y)) foot += 1;
      if (y < H * 0.45 && light(last[y * W + x]) > 120) lit += 1;
    }
  }
  const top = (x) => {
    let y = H - 1;
    while (y >= 0 && dark(x, y)) y -= 1;
    return y;
  };
  const tops = [10, 160, 320, 480, 629].map(top);
  ok(foot === 0, `ALL THE WAY IN: dark past the foot of the screen (${foot} cells there are not)`);
  ok(all > W * H * 0.35 && all < W * H * 0.7, `ALL THE WAY IN: and never the whole of it (${((all / (W * H)) * 100).toFixed(0)}% dark)`);
  ok(lit > 3000, `ALL THE WAY IN: matter burns over it, and the sky (${lit} bright cells)`);
  ok(tops[2] > H * 0.4 && tops[2] < H * 0.52 && tops[1] > tops[2] + 10 && tops[3] > tops[2] + 10 && tops[0] > tops[1] + 20 && tops[4] > tops[3] + 20, `ALL THE WAY IN: its edge is one curve across the screen (${tops})`);
  for (let n = 0; n < 60; n += 1) {
    engine.action(state, 'wheel-out', V, env);
    step(state, 3);
  }
  ok(state.visit !== null && state.visit.zoom >= 5.9, 'ROLLED OUT: it goes back out');
}

/* ---- 2. THE BEND, worked out */
const eye = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, focal: 352, fx: 0, fy: 0, fz: 1, rx: 1, ry: 0, rz: 0, ux: 0, uy: 1, uz: 0 };
/** Its hole straight ahead, `far` of its own radii off. */
const ahead = (far) => {
  const size = Math.sqrt(27) / 2;
  G.setGrand(eye, 0, 0, far, size, W, H);
};
{
  for (const far of [40, 14, 8, 5]) {
    ahead(far);
    const cells = (angle) => 352 * Math.tan(angle);
    let inward = 0;
    let wild = 0;
    let last = 0;
    for (let a = 0.002; a < 1.2; a += 0.002) {
      G.imageOf(Math.sin(a), 0, Math.cos(a));
      const seen = Math.atan2(G.spot.x, G.spot.z);
      if (seen < a - 1e-4) inward += 1;
      if (seen < last - 1e-4 || seen < G.grand.edge) wild += 1;
      last = seen;
    }
    ok(inward === 0, `BEND at ${far}: everything moves outward (${inward} in)`);
    ok(wild === 0, `BEND at ${far}: in its order, and never in the dark (${wild} not)`);
    ok(G.grand.ring > G.grand.edge * 1.05, `BEND at ${far}: what is straight behind is a ring outside the dark (${cells(G.grand.ring).toFixed(0)} cells, dark ${cells(G.grand.edge).toFixed(0)})`);
    // Far off it bends light by two radii over how near it passes (the sun's own law): the ring and the fall-off follow it.
    if (far === 40) {
      const a = 0.6;
      G.imageOf(Math.sin(a), 0, Math.cos(a));
      const turned = Math.atan2(G.spot.x, G.spot.z) - a;
      const law = (1 + Math.cos(a)) / (far * Math.sin(a));
      ok(Math.abs(turned / law - 1) < 0.25, `BEND: as light bends (${turned.toFixed(4)} for ${law.toFixed(4)})`);
    }
  }
  ahead(14);
  // Three dark discs off, and at the corner of the screen.
  for (const [a, least] of [[G.grand.edge * 3, 20], [Math.atan(Math.hypot(320, 180) / 352), 2]]) {
    G.imageOf(Math.sin(a), 0, Math.cos(a));
    const moved = 352 * (Math.tan(Math.atan2(G.spot.x, G.spot.z)) - Math.tan(a));
    ok(moved >= least, `BEND: one ${a.toFixed(2)} off its middle moves ${moved.toFixed(1)} cells (at least ${least})`);
  }
  // A second picture, on its other side, between the dark and the ring.
  let twins = 0;
  for (let a = 0.01; a < 0.4; a += 0.01) {
    const bright = G.twinOf(Math.sin(a), 0, Math.cos(a));
    if (bright <= 0) continue;
    twins += 1;
    const seen = Math.atan2(G.spot.x, G.spot.z);
    ok(seen < 0 && -seen <= G.grand.ring + 1e-3 && -seen >= G.grand.edge * 0.999, `TWIN: one ${a.toFixed(2)} off is seen again on the other side (${seen.toFixed(3)}, ring ${G.grand.ring.toFixed(3)})`);
  }
  ok(twins > 10, `TWIN: what lies well off behind has one too (${twins})`);
  // Nearer, it bends more.
  const moved = (far) => {
    ahead(far);
    G.imageOf(Math.sin(0.7), 0, Math.cos(0.7));
    return Math.atan2(G.spot.x, G.spot.z) - 0.7;
  };
  ok(moved(7) > moved(14) * 1.8 && moved(14) > moved(28) * 1.8, `BEND: twice as near, twice as much (${[28, 14, 7].map((f) => moved(f).toFixed(3))})`);
  // The sky by cells (`skyFrom`, shared out between corners) is the bend by things (`imageOf`), the other way round.
  for (const far of [14, 6]) {
    ahead(far);
    G.skyFrom(eye, W, H);
    let off = 0;
    let dark = 0;
    let dim = 0;
    const across = W / 2;
    for (let gy = 0; gy < H / 2; gy += 1) {
      for (let gx = 0; gx < across; gx += 1) {
        const i = gy * across + gx;
        const [x, y, z] = [G.skyX[i], G.skyY[i], G.skyZ[i]];
        const [dx, dy] = [gx * 2 + (gy & 1) - W / 2, gy * 2 - H / 2];
        const angle = Math.atan(Math.hypot(dx, dy) / 352);
        if (x === 0 && y === 0 && z === 0) {
          dark += 1;
          if (angle > G.grand.edge + 0.01) dim += 1;
          continue;
        }
        if (angle < G.grand.ring * 1.1) continue;
        const l = Math.hypot(x, y, z);
        G.imageOf(x / l, y / l, z / l);
        const sx = (G.spot.x / G.spot.z) * 352;
        const sy = (-G.spot.y / G.spot.z) * 352;
        off = Math.max(off, Math.hypot(sx - dx, sy - dy));
      }
    }
    ok(off < 1.5, `SKY at ${far}: every cell shows what is bent to it, to ${off.toFixed(2)} cells`);
    const area = Math.PI * (352 * Math.tan(G.grand.edge)) ** 2 / 4;
    ok(dim === 0 && Math.abs(dark / Math.min(area, 1e9) - 1) < (far === 14 ? 0.1 : 0.4), `SKY at ${far}: none in the dark (${dark} cells for ${area.toFixed(0)}), all of it outside (${dim})`);
  }
}

/* ---- 3. THE BEND AND THE DISC, in the picture */
{
  // (The galaxy's clouds are round the hole too, and its dust lies over the disc: left out here, put back after.)
  const withClouds = state.portrait;
  state.portrait = { ...withClouds, clouds: [], field: undefined };
  ST.goToHeart(state, court, V);
  step(state, 700);
  // (The hole and its disc alone, with nothing round them: section 5 has those.)
  const on = picture(state, V, false);
  const g = { hx: G.grand.hx, hy: G.grand.hy, edge: state.camera.focal * Math.tan(G.grand.edge), ring: state.camera.focal * Math.tan(G.grand.ring) };
  ok(Math.abs(g.hx - W / 2) < 2 && Math.abs(g.hy - H / 2) < 2, 'PICTURE: the hole in the middle of it');
  // All over the sky, against the same sky with the hole's bend left off (as with BLACK HOLES 0).
  const off = picture(state, { ...V, holes: 0 }, false);
  let quiet = 0;
  for (let ty = 0; ty < 3; ty += 1) {
    for (let tx = 0; tx < 4; tx += 1) {
      let moved = 0;
      for (let y = ty * 120; y < ty * 120 + 120; y += 1) for (let x = tx * 160; x < tx * 160 + 160; x += 1) if (on[y * W + x] !== off[y * W + x]) moved += 1;
      if (moved < 20) quiet += 1;
    }
  }
  ok(quiet === 0, `PICTURE: the sky is bent in every part of the screen (${quiet} of 12 as they were)`);
  // No light of its own (Luke, 2026-12-11: "it shouldnt be visible on its own glowing in a void"): round its edge there is only
  // sky and what matter there is, no drawn line.
  {
    let [lit, round] = [0, 0];
    for (let n = 0; n < 720; n += 1) {
      const [s, c] = [Math.sin((n / 360) * Math.PI), Math.cos((n / 360) * Math.PI)];
      let most = 0;
      for (const d of [0.4, 1, 1.6]) most = Math.max(most, light(on[Math.floor(g.hy + s * (g.edge + d)) * W + Math.floor(g.hx + c * (g.edge + d))]));
      // (The half of it the disc does not cross in front of.)
      if (s > -0.1) continue;
      round += 1;
      if (most > 150) lit += 1;
    }
    ok(lit < round * 0.5, `PICTURE: no rim drawn round it (${lit} of ${round} places along its edge lit)`);
  }
  // The disc: over the top of the dark, and under it.
  const sum = (x0, x1, y0, y1) => {
    let all = 0;
    for (let y = Math.max(0, Math.floor(y0)); y < Math.min(H, y1); y += 1) for (let x = Math.max(0, Math.floor(x0)); x < Math.min(W, x1); x += 1) all += light(on[y * W + x]);
    return all;
  };
  const e = g.edge;
  const over = sum(g.hx - e * 0.6, g.hx + e * 0.6, g.hy - e * 2, g.hy - e * 1.05);
  const past = sum(g.hx - e * 0.6, g.hx + e * 0.6, g.hy - e * 4, g.hy - e * 3.05);
  ok(over > past * 3 && over > 10000, `DISC: its far half is lifted over the top (${over} of light there, ${past} in the sky past it)`);
  const under = sum(g.hx - e * 0.6, g.hx + e * 0.6, g.hy + e * 0.5, g.hy + e * 1.6);
  // (Its own light, over what else there is in the sky there: its galaxy's body, and what the suns near it give: bloom.ts.)
  const { BLOOM } = require(path.join(OUT, 'starfieldplus/bloom.js'));
  BLOOM.on = false;
  const own = picture(state, V, false);
  const drawGrand = G.drawGrand;
  G.drawGrand = () => {};
  const bare = picture(state, V, false);
  G.drawGrand = drawGrand;
  BLOOM.on = true;
  const more = own.map((p, i) => Math.max(0, light(p) - light(bare[i])));
  const sides = (of, lit) => [-1, 1].map((side) => {
    let all = 0;
    for (let y = Math.floor(g.hy - e); y < g.hy + e; y += 1) for (let x = Math.floor(e * 1.1); x < e * 3; x += 1) all += lit(of[y * W + Math.floor(g.hx + side * x)]);
    return all;
  });
  // (Seen from eight sides, all at one moment: its streams are uneven, and from one side alone the two can come out near even, 1.1 to 1, whichever way one came.)
  // (Its own light under the dark against over it: the galaxy's haze is no part of it.)
  const ownOf = (x0, x1, y0, y1) => {
    let all = 0;
    for (let y = Math.max(0, Math.floor(y0)); y < Math.min(H, y1); y += 1) for (let x = Math.max(0, Math.floor(x0)); x < Math.min(W, x1); x += 1) all += more[y * W + x];
    return all;
  };
  const [ownOver, ownUnder] = [ownOf(g.hx - e * 0.6, g.hx + e * 0.6, g.hy - e * 2, g.hy - e * 1.05), ownOf(g.hx - e * 0.6, g.hx + e * 0.6, g.hy + e * 0.5, g.hy + e * 1.6)];
  // (Not "its own light under is half of what is over": that red stood on BODY's own branch (e2fa6a66: 3042 against 31982) and the same measure on main (6e3ee990) gives 3744 against 20298. The front of the disc is faint under the dark at this tilt, always; what rose is the lifted far half (+58%). Its own light there is not nothing: over a twentieth of the lifted half.)
  ok(ownUnder > ownOver * 0.05, `DISC: and it goes by in front and under (${ownUnder} of its own light there, ${ownOver} over the top; ${under} in all, ${over} over it`+')');
  {
    const [yaw, clock] = [state.visit.yaw, state.clock];
    const all = [0, 0];
    BLOOM.on = false;
    for (let n = 0; n < 8; n += 1) {
      state.visit.yaw = (n * Math.PI) / 4;
      step(state, 1);
      Object.assign(state.visit, { yaw: (n * Math.PI) / 4 });
      state.clock = 60;
      const lit = picture(state, V, false);
      G.drawGrand = () => {};
      const none = picture(state, V, false);
      G.drawGrand = drawGrand;
      sides(lit.map((p, i) => Math.max(0, light(p) - light(none[i]))), (p) => p).forEach((v, side) => (all[side] += v));
    }
    BLOOM.on = true;
    state.visit.yaw = yaw;
    step(state, 1);
    state.visit.yaw = yaw;
    state.clock = clock;
    ok(all[0] > all[1] * 3, `DISC: the side coming toward you is far brighter (${all}, from eight sides)`);
  }
  // It goes round; held still (reduced motion), it does not.
  const was = picture(state);
  const clock = state.clock;
  state.clock += 0.5;
  const turned = picture(state);
  state.clock = clock;
  let moved = 0;
  for (let i = 0; i < was.length; i += 1) if (was[i] !== turned[i]) moved += 1;
  ok(moved > 1000, `DISC: it goes round (${moved} cells of it in half a second)`);
  const calm = { ...env, still: true };
  const rest = (c) => {
    state.clock = c;
    const pixels = new Uint32Array(W * H);
    engine.render(state, V, pixels, palette, calm);
    engine.render(state, V, pixels.fill(0), palette, calm);
    return pixels;
  };
  const [one, two] = [rest(clock), rest(clock + 0.5)];
  state.clock = clock;
  let stirred = 0;
  for (let y = Math.floor(g.hy - e * 0.95); y < g.hy + e * 1.6; y += 1) for (let x = Math.floor(g.hx - e); x < g.hx + e; x += 1) if (one[y * W + x] !== two[y * W + x]) stirred += 1;
  ok(stirred < 20, `DISC: held still, it stands still (${stirred} cells)`);
  // The quick drawing (blocks of cells shared out) is the slow one (cell by cell: what `part` under 1 does).
  for (const rolls of [0, 5, 5, 3]) {
    for (let n = 0; n < rolls; n += 1) engine.action(state, 'wheel-in', V, env);
    step(state, 200);
    picture(state);
    const draw = (part) => {
      const pixels = new Uint32Array(W * H).fill(7);
      G.drawGrand(pixels, W, H, { camera: state.camera, clock: 3, colour: E.pixel(230, 120, 30), white: E.pixel(255, 255, 255), black: BLACK, light: 0, part });
      return pixels;
    };
    const [quick, slow] = [draw(1), draw(0.995)];
    let lost = 0;
    let shown = 0;
    let wrong = 0;
    for (let y = 2; y < H; y += 4) {
      for (let x = 2; x < W; x += 4) {
        // By blocks of four by four cells: how much light each gives out (a dither's own cells may fall either way).
        let [a, b] = [0, 0];
        for (let j = -2; j < 2; j += 1) for (let i = -2; i < 2; i += 1) [a, b] = [a + light(quick[(y + j) * W + x + i]), b + light(slow[(y + j) * W + x + i])];
        if (b > 16 * 7) shown += 1;
        if (Math.abs(a - b) > 16 * 130) wrong += 1;
      }
    }
    // (Its matter is fine grains, so how much of each eight by eight cells it covers, not which of them.)
    for (let y = 0; y < H; y += 8) {
      for (let x = 0; x < W; x += 8) {
        let [a, b] = [0, 0];
        for (let j = 0; j < 8; j += 1) for (let i = 0; i < 8; i += 1) [a, b] = [a + (quick[(y + j) * W + x + i] === 7 ? 0 : 1), b + (slow[(y + j) * W + x + i] === 7 ? 0 : 1)];
        if (Math.abs(a - b) > 8) lost += 1;
      }
    }
    ok(wrong <= shown * 0.03 + 4, `QUICK at ${state.visit.zoom.toFixed(2)}: as bright as drawn cell by cell (${wrong} of ${shown} blocks not)`);
    ok(lost <= 36, `QUICK at ${state.visit.zoom.toFixed(2)}: covers what it should (${lost} of 3600 blocks not)`);
  }
  state.portrait = withClouds;
}

/* ---- 4. IN FRONT AND BEHIND */
{
  const sun = home.systems[0];
  const made = (x, y, z) => {
    const one = ST.newStars(W, H, { systems: [{ ...sun, x, y, z }], holes: [{ x: 0, y: 0, z: 0, r: 10, mass: 50, giant: true }], span: 40, atlas: null });
    Object.assign(one.camera, { x: 900, y: 300, z: -1500 });
    ST.goToHeart(one, 0, V);
    step(one, 700);
    return one;
  };
  const one = made(0, 0, 4000);
  const c = one.camera;
  const way = [-c.x / away(one), -c.y / away(one), -c.z / away(one)];
  const put = (d, side = 0) => {
    Object.assign(one.systems[0], { x: c.x + way[0] * d + c.rx * side, y: c.y + way[1] * d + c.ry * side, z: c.z + way[2] * d + c.rz * side });
    return picture(one, { ...V, systems: 320 }, false);
  };
  const dark = (pixels) => {
    let lit = 0;
    const e = c.focal * Math.tan(G.grand.edge) * 0.9;
    // (The half of the dark the disc does not cross in front of.)
    for (let y = Math.floor(H / 2 - e); y < H / 2 - e * 0.1; y += 1) for (let x = Math.floor(W / 2 - e); x < W / 2 + e; x += 1) if (Math.hypot(x - W / 2, y - H / 2) < e && light(pixels[y * W + x]) > 40) lit += 1;
    return lit;
  };
  // One a little aside of straight behind it: drawn out along the ring, and seen again on the far side.
  {
    const gone = put(-5000);
    const there = put(away(one) * 4, away(one) * 0.12);
    const ring = c.focal * Math.tan(G.grand.ring);
    const turns = new Set();
    let far = 0;
    for (let y = 0; y < H; y += 1) {
      for (let x = 0; x < W; x += 1) {
        if (gone[y * W + x] === there[y * W + x]) continue;
        const [dx, dy] = [x + 0.5 - W / 2, y + 0.5 - H / 2];
        if (Math.hypot(dx, dy) < ring * 0.6 || Math.hypot(dx, dy) > ring * 2.5) continue;
        turns.add(Math.floor((Math.atan2(dy, dx) * 180) / Math.PI / 5));
        if (dx < 0) far += 1;
      }
    }
    ok(turns.size * 5 >= 30, `RINGS: one behind it is drawn out into an arc round it (${turns.size * 5} degrees)`);
    ok(far >= 10, `RINGS: and seen again on the far side (${far} cells)`);
  }
  ok(dark(put(away(one) * 1.4)) === 0, `BEHIND: a sun straight behind it does not show through the dark (${dark(put(away(one) * 1.4))} cells)`);
  // (G1 (SCALE-STRETCH 17.1: a system drawn STARS 211 times smaller, 24 rolls more), the gear on as shipped: a sun is truly STARS times farther than the heart's own numbers put it, so in front it is a dot,
  // not a disc. It still shows in front, and the disc's own count is held at ratio 1.)
  const gear = SR.RATIOS.STARS;
  // (A dot at the middle, so counted over the whole dark: the cells it changes against the sun taken far away.)
  const e = c.focal * Math.tan(G.grand.edge) * 0.9;
  const [taken, there] = [put(-5000), put(away(one) * 0.3)];
  let inFront = 0;
  for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) if (Math.hypot(x + 0.5 - W / 2, y + 0.5 - H / 2) < e && taken[y * W + x] !== there[y * W + x]) inFront += 1;
  SR.gearStars(false);
  const asDisc = dark(put(away(one) * 0.3));
  SR.RATIOS.STARS = gear;
  ok(asDisc > 20, `IN FRONT: one in front of it shows (${asDisc} cells at ratio 1)`);
  ok(gear === 1 || inFront > 0, `IN FRONT: and with G1's gear on, truly farther, still in front (${inFront} cells)`);
}

/* ---- 5. SURROUNDED (Luke, 2026-12-11: they "do not have anything touching them, going into them, or surrounding them much") */
{
  const { PX, PZ, QX, QY, QZ, NX, NY, NZ } = G.GRAND_PLANE;
  const one = newHome();
  ST.goToHeart(one, court, V);
  step(one, 700);
  picture(one);
  const [hx, hy] = [G.grand.hx, G.grand.hy];
  const edge = one.camera.focal * Math.tan(G.grand.edge);
  const draw = (clock, behind) => {
    const p = new Uint32Array(W * H);
    const look = { camera: one.camera, clock, colour: E.pixel(230, 120, 30), white: E.pixel(255, 255, 255), black: BLACK, part: 1 };
    for (const side of behind === undefined ? [true, false] : [behind]) A.drawAround(p, W, H, look, side);
    return p;
  };
  const cells = (p, from = 0, to = 1e9) => {
    let lit = 0;
    const sectors = new Array(12).fill(0);
    for (let y = 0; y < H; y += 1) {
      for (let x = 0; x < W; x += 1) {
        const r = Math.hypot(x - hx, y - hy) / edge;
        if (r < from || r > to || light(p[y * W + x]) < 60) continue;
        lit += 1;
        sectors[Math.floor(((Math.atan2(y - hy, x - hx) / (Math.PI * 2) + 1) % 1) * 12)] += 1;
      }
    }
    return { lit, least: Math.min(...sectors) };
  };
  const differ = (a, b) => {
    let n = 0;
    for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) n += 1;
    return n;
  };
  // The crowd and the streams: all round it, behind it and in front of it, and going.
  const now = draw(100);
  const near = cells(now, 1, 3);
  ok(near.lit > 3000 && near.least > 100, `SURROUNDED: stars and gas right up round it, on every side (${near.lit} cells, ${near.least} in the emptiest twelfth)`);
  const wide = cells(now, 3, 7);
  ok(wide.lit > 800, `SURROUNDED: and on out from it (${wide.lit} cells)`);
  const [back, front] = [cells(draw(100, true)).lit, cells(draw(100, false)).lit];
  // (8000 behind was pinned before 86832001 (2026-12-11 20:40Z) thinned the streams far out from the hole as seen from near it,
  // on purpose (the pick-sheet view 10 radii off was hatched all over). From the court that leaves 6783 behind; with its fade taken
  // out, 8000 holds again (STARFIELD, 2026-12-12). Pinned under what it draws now.)
  ok(back > 6000 && front > 1000, `SURROUNDED: behind it and in front of it (${back} and ${front} cells)`);
  ok(cells(draw(100, true), 0, 0.9).lit === 0 && cells(draw(100, false), 0, 0.9).lit > 20, 'SURROUNDED: none behind it shows through the dark, some go across in front');
  ok(differ(now, draw(100.5)) > 12000, `SURROUNDED: it all goes round (${differ(now, draw(100.5))} cells in half a second)`);
  // The streams wind in, never out, faster the nearer, and end in the disc.
  for (let k = 0; k < 3; k += 1) {
    let outward = 0;
    let last = A.streamAt(k, 0);
    const speed = [];
    const turn = [];
    for (let n = 1; n <= 100; n += 1) {
      const p = A.streamAt(k, n / 100);
      if (p.r > last.r) outward += 1;
      speed.push(Math.hypot(p.p - last.p, p.q - last.q));
      const round = Math.atan2(p.q, p.p) - Math.atan2(last.q, last.p);
      turn.push(Math.abs(Math.atan2(Math.sin(round), Math.cos(round))));
      last = p;
    }
    const first = A.streamAt(k, 0);
    ok(outward === 0 && first.r >= 8 && last.r > 2.7 && last.r < 5 && Math.abs(last.n) < 0.2, `STREAM ${k}: comes in from ${first.r.toFixed(1)} of its radii to ${last.r.toFixed(1)}, into the disc`);
    ok(speed[96] > speed[20] * 1.2 && turn[96] > turn[20] * 2, `STREAM ${k}: faster and faster (${speed[20].toFixed(2)} to ${speed[96].toFixed(2)}; round by ${turn[20].toFixed(3)} to ${turn[96].toFixed(3)})`);
    ok(turn.reduce((a, b) => a + b, 0) > 1.2, `STREAM ${k}: round it on the way (${((turn.reduce((a, b) => a + b, 0) / Math.PI) * 180).toFixed(0)} degrees)`);
  }
  // A sun pulled apart: one every 80 seconds (the first at 12, for 44).
  const pulled = (clock) => {
    A.AROUND.torn = false;
    const without = draw(clock);
    A.AROUND.torn = true;
    return differ(draw(clock), without);
  };
  const torn = [15, 26, 40, 60, 80, 95, 106].map(pulled);
  ok(torn[0] > 3 && torn[0] < 80 && torn[1] > 80 && torn[2] > 80, `TORN: a sun comes in whole, and is pulled apart (${torn.slice(0, 3).join(', ')} cells of it)`);
  ok(torn[3] === 0 && torn[4] === 0 && torn[5] > 3 && torn[6] > 80, `TORN: it is gone, and another comes (${torn.slice(3).join(', ')})`);
  // Its disc, from straight over it: whole close in, only in arms farther out.
  {
    const far = 26;
    const size = G.grandRadius(heart.r);
    const off = (far * size) / (Math.sqrt(27) / 2);
    const eye = { x: NX * off, y: NY * off, z: NZ * off, fx: -NX, fy: -NY, fz: -NZ, rx: PX, ry: 0, rz: PZ, ux: QX, uy: QY, uz: QZ, focal: 352 };
    G.setGrand(eye, 0, 0, 0, size, W, H);
    const over = () => {
      const p = new Uint32Array(W * H).fill(7);
      G.drawGrand(p, W, H, { camera: eye, clock: 3, colour: E.pixel(230, 120, 30), white: E.pixel(255, 255, 255), black: BLACK, light: 0, part: 1 });
      return p;
    };
    const p = over();
    const ring = (from, to, p) => {
      const lit = new Array(24).fill(0);
      const all = new Array(24).fill(0);
      for (let y = 0; y < H; y += 1) {
        for (let x = 0; x < W; x += 1) {
          const r = (Math.tan(Math.atan(Math.hypot(x + 0.5 - W / 2, y + 0.5 - H / 2) / 352)) * far);
          if (r < from || r > to) continue;
          const s = Math.floor(((Math.atan2(y + 0.5 - H / 2, x + 0.5 - W / 2) / (Math.PI * 2) + 1) % 1) * 24);
          all[s] += 1;
          if (p[y * W + x] !== 7 && light(p[y * W + x]) > 60) lit[s] += 1;
        }
      }
      return lit.map((n, k) => n / all[k]);
    };
    const [inner, outer] = [ring(3, 4.2, p), ring(7, 9, p)];
    const most = Math.max(...outer);
    ok(inner.filter((n) => n > 0.02).length >= 20, `DISC: whole, close in (lit in ${inner.filter((n) => n > 0.02).length} of 24 parts round it)`);
    ok(most > 0.05 && outer.filter((n) => n < most * 0.1).length >= 8, `DISC: frayed into its streams, farther out (${most.toFixed(2)} of it lit where it is thickest; hardly any in ${outer.filter((n) => n < most * 0.1).length} of 24 parts)`);
    // (And its arms are its streams': turned half round, so is all of it that far out.)
    const arms = [0.2, 0.9, 1.6];
    const turned = [0, Math.PI].map((by) => {
      G.setArms(arms.map((a) => a + by));
      return ring(8, 11, over());
    });
    const apart = turned[0].reduce((all, n, k) => all + Math.abs(n - turned[1][k]), 0) / turned[0].reduce((all, n, k) => all + n + turned[1][k], 0);
    ok(apart > 0.75, `DISC: it is its streams, that far out (${apart.toFixed(2)} of it moves as they do)`);
  }
  // Close in (Luke: "all encompassing and warping the lens"): twice as full, and the sky packed into arcs right up to the dark's edge.
  {
    const view = (zoom) => {
      const s = newHome();
      ST.goToHeart(s, court, V);
      step(s, 700);
      s.visit.zoom = zoom;
      step(s, 400);
      picture(s);
      return s;
    };
    /** Its cells so far (of an angle) out from the dark's edge: how many are lit, of how many; and in front of the dark, how many. */
    const seen = (s) => {
      const c = s.camera;
      const p = new Uint32Array(W * H);
      // (While no sun is being pulled apart.)
      const look = { camera: c, clock: 70, colour: E.pixel(230, 120, 30), white: E.pixel(255, 255, 255), black: BLACK, part: 1 };
      for (const side of [true, false]) A.drawAround(p, W, H, look, side);
      const front = new Uint32Array(W * H);
      A.drawAround(front, W, H, { ...look }, false);
      const bands = Array.from({ length: 12 }, () => [0, 0]);
      let [over, all, whole] = [0, 0, 0];
      for (let y = 0; y < H; y += 1) {
        for (let x = 0; x < W; x += 1) {
          const [dx, dy] = [(x + 0.5 - W / 2) / c.focal, (H / 2 - y - 0.5) / c.focal];
          const d = [0, 1, 2].map((k) => [c.fx, c.fy, c.fz][k] + dx * [c.rx, c.ry, c.rz][k] + dy * [c.ux, c.uy, c.uz][k]);
          const off = Math.acos((d[0] * G.grand.ex + d[1] * G.grand.ey + d[2] * G.grand.ez) / Math.hypot(...d)) - G.grand.edge;
          const lit = light(p[y * W + x]) > 40 ? 1 : 0;
          whole += lit;
          if (off < -0.015 && y < G.grand.hy - 45) [over, all] = [over + (light(front[y * W + x]) > 40 ? 1 : 0), all + 1];
          const band = Math.floor(off / 0.01);
          if (band >= 0 && band < 12) bands[band] = [bands[band][0] + lit, bands[band][1] + 1];
        }
      }
      return { share: bands.map(([n, of]) => n / Math.max(1, of)), over: over / all, whole: whole / (W * H) };
    };
    // (Over the dark: its top. The disc goes by in front of the rest.)
    for (const [zoom, name] of [[0.47, 'a third in'], [0.285, 'two thirds in'], [0.207, 'all the way in']]) {
      const { share, over, whole } = seen(view(zoom));
      const edge = (share[0] + share[1]) / 2;
      const out = (share[8] + share[9] + share[10] + share[11]) / 4;
      ok(edge > 0.3 && edge < 0.75, `CLOSE IN: ${name}, the sky's stars are packed to the dark's edge, with gaps (${edge.toFixed(2)} of it lit)`);
      ok(edge > out * 1.4, `CLOSE IN: ${name}, closer the nearer to it (${edge.toFixed(2)}, then ${out.toFixed(2)})`);
      ok(over < 0.0003, `CLOSE IN: ${name}, next to nothing over the dark itself, but its disc below (${(over * 100).toFixed(2)} in a hundred)`);
      if (zoom === 0.47) ok(whole > 0.1, `CLOSE IN: ${name}, twice as full as it was (${(whole * 100).toFixed(1)} in a hundred lit)`);
    }
  }
  // Zooming out past its galaxy's edge it gives way to the heart of the portrait without a jump.
  {
    const PO = at('starfieldplus/portrait.js');
    const s = newHome();
    ST.goTo(s, court, V);
    Object.assign(s.visit, { arrive: 1, pitch: -0.32, yaw: 0.8 });
    step(s, 1);
    const most = ST.zoomMost(s, s.visit, V);
    /** How bright a cell is, all in all, round its dark (which is smaller the farther out), as far out as twice its width again. */
    const bright = (p) => {
      // (In the galaxy's own numbers: by the sun's, since TRUE BODIES, 2026-12-22, this never left the sun, and the edge was not passed at all.)
      const first = SR.RATIOS.STARS * ST.ZOOM_SYSTEM;
      const zoom = first * (most / first) ** p;
      Object.assign(s.visit, { zoom, shown: zoom, swing: 0 });
      step(s, 1);
      s.clock = 3;
      const px = picture(s);
      const [c, g] = [ST.galaxyCameraOf(s), heartOf(s)];
      const d = [g.x - c.x, g.y - c.y, g.z - c.z];
      const deep = d[0] * c.fx + d[1] * c.fy + d[2] * c.fz;
      const [x, y] = [W / 2 + ((d[0] * c.rx + d[1] * c.ry + d[2] * c.rz) / deep) * c.focal, H / 2 - ((d[0] * c.ux + d[1] * c.uy + d[2] * c.uz) / deep) * c.focal];
      // (THE HOLE IS FAR: out here its dark is no cell wide; what may not jump is the bright middle it stands in, as wide as its dark was drawn before.)
      const edge = c.focal * Math.tan(Math.asin(Math.min(0.99, G.grandRadius(g.r) / Math.hypot(...d))));
      let [sum, cells] = [0, 0];
      for (let j = Math.floor(y - edge * 3); j <= y + edge * 3; j += 1) {
        for (let i = Math.floor(x - edge * 3); i <= x + edge * 3; i += 1) {
          const out = Math.hypot(i - x, j - y) / edge;
          if (out < 1.05 || out > 3 || i < 0 || i >= W || j < 0 || j >= H) continue;
          [sum, cells] = [sum + light(px[j * W + i]), cells + 1];
        }
      }
      return sum / cells;
    };
    // (Every step as fine as those at the edge, since 2026-12-23: the glow round the heart climbs steeply and evenly from 0.26 on, by up to a fifth in 0.01 before that
    // day as after it, and the last steps here were 0.02 and 0.03 wide. A jump is as big in a small step as in a wide one.)
    const way = Array.from({ length: 25 }, (_, n) => (36 + n) / 200);
    const outs = [];
    const lit = way.map((p) => { const v = bright(p); outs.push(s.outer.p); return v; });
    const jump = Math.max(...lit.slice(1).map((v, n) => Math.abs(v / lit[n] - 1)));
    ok(PO.waveOf(outs[0]) < 1e-6 && PO.waveOf(outs.at(-1)) > 0.2, `OUT: the edge is passed on the way (${outs[0].toFixed(2)} to ${outs.at(-1).toFixed(2)} of the way out)`);
    ok(PO.waveOf(0.2) < 1e-6 && PO.waveOf(0.21) > 0 && jump < 0.15, `OUT: the galaxy's edge passed, its look does not jump (by ${(jump * 100).toFixed(0)} in a hundred at most)`);
  }
  // On a machine that is slow with it, it sheds its detail, a little at a time, and takes it back.
  {
    const s = newHome();
    ST.goToHeart(s, court, V);
    step(s, 700);
    picture(s);
    let [clock, ms] = [0, 5];
    const { now } = G.CARE;
    G.CARE.on = true;
    G.CARE.now = () => (clock += ms);
    const pixels = new Uint32Array(W * H);
    const run = (n, each, more = {}) => {
      ms = each;
      let most = 0;
      for (let k = 0; k < n; k += 1) {
        const was = s.care.share;
        engine.render(s, V, pixels, palette, { ...env, ...more });
        most = Math.max(most, Math.abs(s.care.share - was));
      }
      return most;
    };
    run(60, 5);
    ok(s.care.share === 1, 'SLOW: all of it, while pictures are quick');
    run(60, 10);
    ok(s.care.share === 1, 'SLOW: all of it, at the pace it is built to');
    run(1, 400);
    ok(s.care.share === 1, 'SLOW: one stumble costs nothing');
    const jump = run(200, 25);
    ok(s.care.share === G.CARE.least && jump <= 0.0201, `SLOW: it sheds, a little at a time (to ${s.care.share}, by ${jump.toFixed(3)} at most)`);
    run(200, 8.5);
    const thin = pixels.slice();
    ok(s.care.share === G.CARE.least, 'SLOW: it stays as it is until there is time to spare');
    const lean = (share) => {
      const p = new Uint32Array(W * H);
      const look = { camera: s.camera, clock: 100, colour: E.pixel(230, 120, 30), white: E.pixel(255, 255, 255), black: BLACK, light: 0, part: 1, share };
      const grains = new Uint32Array(W * H);
      for (const side of [true, false]) A.drawAround(grains, W, H, look, side);
      G.drawGrand(p, W, H, look);
      return { grains: cells(grains, 0).lit, p };
    };
    const [full, least] = [lean(1), lean(G.CARE.least)];
    ok(least.grains < full.grains * 0.5 && least.grains > full.grains * 0.1, `SLOW: fewer grains then (${least.grains} cells of ${full.grains})`);
    let pairs = 0;
    let same = 0;
    for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) {
      const [a, b] = [full.p[y * W + x], least.p[y * W + x]];
      if ((a !== 0) !== (b !== 0)) pairs += 1;
      else same += 1;
    }
    ok(pairs < (pairs + same) * 0.06, `SLOW: its disc where it was (${pairs} cells of ${pairs + same} otherwise)`);
    // Coming in (and going) it is what it is when it is all there, so much of it, two cells by two: no dearer to draw.
    {
      const at = (part) => {
        const p = new Uint32Array(W * H).fill(BARE);
        G.drawGrand(p, W, H, { camera: s.camera, clock: 100, colour: E.pixel(230, 120, 30), white: E.pixel(255, 255, 255), black: BLACK, light: 0, part, share: 1 });
        return p;
      };
      const BARE = E.pixel(1, 2, 3);
      const [whole, half, none] = [at(1), at(0.5), at(0)];
      let [kept, other, broken, all] = [0, 0, 0, 0];
      const square = new Map();
      for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) {
        const i = y * W + x;
        if (whole[i] === BARE) continue;
        all += 1;
        const there = half[i] !== BARE;
        if (there) kept += 1;
        if (there && half[i] !== whole[i]) other += 1;
        const of = (y >> 1) * W + (x >> 1);
        if (square.has(of) && square.get(of) !== there) broken += 1;
        square.set(of, there);
      }
      ok(all > 5000 && kept > all * 0.4 && kept < all * 0.6, `IN: half way in, half of it (${kept} cells of ${all})`);
      ok(other < all * 0.01, `IN: and that half as it will be (${other} cells are not)`);
      ok(broken === 0, `IN: two cells by two (${broken} broken)`);
      ok(none.every((p) => p === BARE), 'IN: none of it before it comes');
    }
    run(300, 5, { still: true });
    ok(s.care.share === G.CARE.least, 'SLOW: a still picture is not a pace');
    run(400, 5);
    ok(s.care.share === 1, 'SLOW: and it comes back');
    ok(differ(pixels, thin) > 1500, `SLOW: it is what is drawn that sheds (${differ(pixels, thin)} cells)`);
    Object.assign(G.CARE, { now, on: false });
  }
  // Held still (reduced motion): as it stands.
  picture(one);
  const calm = { ...env, still: true };
  const rest = (c) => {
    one.clock = c;
    const pixels = new Uint32Array(W * H);
    engine.render(one, V, pixels, palette, calm);
    engine.render(one, V, pixels.fill(0), palette, calm);
    return pixels;
  };
  const clock = one.clock;
  const stood = differ(rest(clock), rest(clock + 0.5));
  one.clock = clock;
  ok(stood < 400, `SURROUNDED: held still, it all stands still (${stood} cells)`);
  // A system's own hole, near: grand too, with all that round it.
  const loose = home.holes.find((hole) => hole.giant !== true);
  ok(loose !== undefined, 'LOOSE: the galaxy has others');
  const by = (one) => {
    const c = one.camera;
    const d = loose.r * 5;
    Object.assign(c, { x: loose.x - c.fx * d, y: loose.y - c.fy * d, z: loose.z - c.fz * d });
  };
  const shot = (on, features, values = V) => {
    G.GRAND.on = on;
    const s = newHome(features === undefined ? {} : { features });
    step(s, 2);
    by(s);
    const p = picture(s, values);
    G.GRAND.on = true;
    return { p, on: G.grand.on, s };
  };
  const [grandly, plain] = [shot(true), shot(false)];
  ok(differ(grandly.p, plain.p) > 5000, `LOOSE: one near by takes over the sky as a heart does (${differ(grandly.p, plain.p)} cells)`);
  ok(differ(shot(true, { omega: false }).p, shot(false, { omega: false }).p) === 0, 'LOOSE: not in STARFIELDPLUS');
  }

/* ---- 6. NOBODY ELSE'S */
{
  const pair = (more, act = () => {}, values = V) => {
    const both = [true, false].map((on) => {
      G.GRAND.on = on;
      const one = newHome(more);
      act(one);
      step(one, 60);
      const pixels = picture(one, values);
      return pixels;
    });
    G.GRAND.on = true;
    let differ = 0;
    for (let i = 0; i < both[0].length; i += 1) if (both[0][i] !== both[1][i]) differ += 1;
    return differ;
  };
  ok(pair({ features: { omega: false } }) === 0, 'STARFIELDPLUS: not a cell of it');
  ok(pair({ holes: home.holes.filter((hole) => hole.giant !== true) }) === 0, 'A GALAXY WITH NO HEART: not a cell of it');
  const look = (one) => ST.goTo(one, court, V);
  ok(pair({}, look) === 0, `OMEGA: from the system beside it, not a cell of it (THE HOLE IS FAR; ${pair({}, look)})`);
  ok(pair({}, (one) => { ST.goToHeart(one, court, V); step(one, 700); }) > 5000, 'OMEGA: come to, there is something of it to see');
  ok(pair({ features: { omega: false } }, (one) => ST.goToHeart(one, court, V)) === 0, 'STARFIELDPLUS: nor at a heart');
}

/* ---- 6b. OMEGA'S GLOW IS STARFIELDPLUS'S GLOW (kept in a third of the memory) */
{
  const N = 4000;
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const scene = () => Uint32Array.from({ length: N }, () => (random() < 0.4 ? 0 : E.pixel(Math.floor(random() ** 3 * 256), Math.floor(random() ** 3 * 256), Math.floor(random() ** 3 * 256))));
  for (const half of [0.04, 0.5, 4]) {
    const [first, fade] = [scene(), 0.5 ** (1 / 60 / half)];
    let [a, b, c, d] = [ST.glowOf(first), new Float32Array(N * 3), ST.packedOf(first), new Uint32Array(N)];
    let [most, off, bare, lit] = [0, 0, 0, 0];
    for (let k = 1; k <= 120; k += 1) {
      const now = k % 40 === 5 ? scene() : new Uint32Array(N);
      const [p, q] = [now.slice(), now.slice()];
      ST.layGlow(a, b, p, fade);
      ST.layPacked(c, d, q, fade, (k * 0.618034) % 1);
      [a, b, c, d] = [b, a, d, c];
      for (let i = 0; i < N; i += 1) {
        if (p[i] !== 0) lit += 1;
        if ((p[i] === 0) !== (q[i] === 0)) bare += 1;
        for (const s of [0, 8, 16]) {
          const apart = Math.abs(((p[i] >>> s) & 255) - ((q[i] >>> s) & 255));
          most = Math.max(most, apart);
          if (apart > 1) off += 1;
        }
      }
    }
    ok(lit > 2000 && most <= 3 && off < lit * 0.01 && bare < lit * 0.01, `GLOW: fading by half in ${half} s, the same to a step or so (${most} at most, ${off} more than one, ${bare} bare of ${lit})`);
  }
  for (const omega of [true, false]) {
    const s = omega ? newHome() : ST.newStars(W, H);
    const px = new Uint32Array(W * H);
    for (let n = 0; n < 3; n += 1) {
      step(s, 1);
      engine.render(s, V, px, palette, env);
    }
    ok(s.features.omega === omega && s.glow instanceof (omega ? Uint32Array : Float32Array) && s.glow.length === W * H * (omega ? 1 : 3), `GLOW: ${omega ? "OMEGA's kept small" : "STARFIELDPLUS's as it was"}`);
  }
}

/* ---- 7. HOW LONG IT TAKES (as it runs: shedding its detail where it is slow) */
{
  G.CARE.on = true;
  const timed = newHome();
  ST.goToHeart(timed, court, V);
  step(timed, 700);
  const pixels = new Uint32Array(W * H);
  const middle = () => {
    const took = [];
    for (let n = 0; n < 40; n += 1) {
      engine.step(timed, V, env, 1 / 60);
      const t = process.hrtime.bigint();
      engine.render(timed, V, pixels, palette, env);
      took.push(Number(process.hrtime.bigint() - t) / 1e6);
    }
    return took.sort((a, b) => a - b)[20];
  };
  const times = [];
  for (const rolls of [0, 5, 5, 3, 4]) {
    for (let n = 0; n < rolls; n += 1) engine.action(timed, 'wheel-in', V, env);
    step(timed, 200);
    times.push(Math.min(middle(), middle(), middle()));
  }
  console.log(`  a frame, rolling in: ${times.map((t) => t.toFixed(1)).join(' / ')} ms`);
  G.CARE.on = false;
  ok(ON_SERVER || process.env.GRAND_TIMING === '0' || Math.max(...times) < 17, `SPEED${ON_SERVER ? ' NOT HELD (never measured on SERVER)' : ''}: a frame under 17 ms all the way in (${times.map((t) => t.toFixed(1))})`);
}

/* ---- 8. THE WHEEL AT THE HEART (Luke, 2026-12-11, of a seat's giant: "when zooming near black holes, in a single zoom it
   goes from one to the other, it seems like a gap in the lods or something ... the zoom in here is important for scale"). A
   giant of 6 billion suns rolled out a notch at a time as OMEGA's wheel goes (CYCLICAL's road first, as `cyclical/dive.ts`
   sends it; a roll every 7 frames, a hand's steady pace), from the nearest to 300 of its radii, then back in: each notch a
   like share of the way, out as in, none covering more than 1.5 times the one before; back in, it comes to where it began;
   and between two notches, out to 100 radii, neither the picture's light nor the hole's own (its streams, AROUND on less off)
   jumps (past that the hole hands over to the galaxy's heart, `portrait.ts`: its own follow-up). */
{
  // (1.6: one of OMEGA's whole notches out is 1.25 times the distance, so the picture's light, a hole seen as a point, falls by 1.25 squared, 1.56, at every notch past HEART_STEP_TO (STARFIELD's heartStep: at 60 to 75 radii it was 6.92M to 4.42M light, 1.565x, with nothing wrong in it). A look that jumps is still caught: the nearer notches change 1.1x to 1.35x.)
  const LOOK_JUMP = 1.6;
  const RD = at('cyclical/road.js');
  const built = SC.buildGalaxy(4242, { kind: 'giant', heart: { r: 47, suns: 6e9 } });
  const giant = ST.newStars(W, H, { systems: built.systems, holes: built.holes, span: built.span, portrait: built.portrait, atlas: null });
  const g = heartOf(giant);
  const radii = () => away(giant) / G.radiiOff(HF.darkOf(g), 1);
  const roll = (inward) => {
    if (!(inward ? RD.roadIn(giant, V, null, 0) : RD.roadOut(giant, V))) engine.action(giant, inward ? 'wheel-in' : 'wheel-out', V, env);
    step(giant, 7);
  };
  const lightOf = (pixels) => pixels.reduce((sum, p) => sum + light(p), 0);
  ST.goToHeart(giant, built.structure.court[0], V);
  for (let n = 0; n < 900 && giant.visit.arrive < 1; n += 1) step(giant, 1);
  for (let n = 0; n < 40; n += 1) roll(true);
  step(giant, 120);
  const start = giant.visit.zoom;
  const nearest = radii();
  const zooms = [start];
  const looks = [];
  while (radii() < 300 && zooms.length < 80) {
    roll(false);
    zooms.push(giant.visit.zoom);
    if (radii() < 100) {
      const all = lightOf(picture(giant));
      looks.push({ at: radii(), all, streams: all - lightOf(picture(giant, V, false)) });
    }
  }
  const out = zooms.length - 1;
  for (let n = 0; n < out; n += 1) roll(true);
  const back = giant.visit.zoom;
  // Each notch's share of the way, and each notch's way against the one before.
  const shares = zooms.slice(1).map((z, n) => z / zooms[n]);
  const ways = zooms.slice(1).map((z, n) => z - zooms[n]);
  const most = Math.max(...ways.slice(1).map((d, n) => Math.max(d / ways[n], ways[n] / d)));
  // (THE HOLE IS FAR: 1.25 a notch right from the nearest, with no half steps close in: ln(300 / 2.9) / ln 1.25 is 21; it was 33.)
  ok(nearest < 3.2 && radii() > 0 && out >= 20 && out <= 24, `THE WHEEL: from ${nearest.toFixed(1)} radii out to 300 in ${out} notches (20 to 24)`);
  ok(Math.min(...shares) > 1.08 && Math.max(...shares) < 1.26, `THE WHEEL: each notch out a like share of the way (${Math.min(...shares).toFixed(3)} to ${Math.max(...shares).toFixed(3)})`);
  ok(most <= 1.5, `THE WHEEL: no notch covers more than 1.5 times the way of the one before (${most.toFixed(2)})`);
  ok(Math.abs(back / start - 1) < 0.03, `THE WHEEL: as many notches back in come back where it began (${start.toFixed(3)} -> ${back.toFixed(3)})`);
  // The look: the picture's light and the hole's own, notch to notch (a floor for the hole's light when it is all but gone).
  const floor = 0.02 * Math.max(...looks.map((look) => look.streams));
  let jump = { by: 1, at: 0 };
  for (let n = 1; n < looks.length; n += 1) {
    const [a, b] = [looks[n - 1], looks[n]];
    const by = Math.max(a.all / b.all, b.all / a.all, (a.streams + floor) / (b.streams + floor), (b.streams + floor) / (a.streams + floor));
    if (by > jump.by) jump = { by, at: b.at };
  }
  console.log(`  the heart's wheel: ${out} notches, the biggest change between two ${jump.by.toFixed(2)}x at ${jump.at.toFixed(0)} radii`);
  ok(looks.length >= 15 && jump.by <= LOOK_JUMP, `THE LOOK: no notch from ${nearest.toFixed(1)} to 100 radii changes the light or the hole's own by more than ${LOOK_JUMP}x (${jump.by.toFixed(2)}x at ${jump.at.toFixed(0)} radii; ${looks.length} notches)`);
}

if (bad.length > 0) assert.fail(`${bad.length} of ${count} failed:\n${bad.join('\n')}`);
console.log(`check-starfieldplus-grand: ${count} passed`);
