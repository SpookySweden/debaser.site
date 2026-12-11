/*
 * THE HEART, GRAND (OMEGA's; Luke, 2026-12-11: "So grand like when you look into it's direction and get close to it it's all
 * encompassing and warping the lens"): a galaxy's giant hole (app/lib/backdrops/starfieldplus/grand.ts, drawn by sim.ts).
 * Held: TO THE HEART comes to it already huge, and fifteen to seventeen rolls of the wheel take it past every edge of the
 * screen without its ever shrinking; the whole sky is bent round it (outward, everywhere on the screen, with rings and second
 * pictures of what is behind); its hot disc is seen over the top and under the bottom, brighter where it comes toward you;
 * what is behind its dark does not show and what is in front does; the quick ways it is worked out agree with the slow ones;
 * STARFIELDPLUS, RUSH and a galaxy with no heart know nothing of it; and a frame of it is drawn inside 17 ms.
 * (`check-starfieldplus-heart.cjs` holds the heart as it was and as it is still seen from outside its galaxy.)
 *   npx tsc app/lib/backdrops/starfieldplus/sim.ts app/lib/backdrops/starfieldplus/def.ts app/lib/backdrops/starfieldplus/grand.ts app/lib/backdrops/cyclical/structure.ts app/lib/backdrops/cyclical/places.ts app/lib/backdrops/engine.ts app/lib/backdrops/knobs.ts --outDir Temp/starfieldplus-grand-out --rootDir app/lib --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop
 * Alone (`node Temp/check-starfieldplus-grand.cjs [out]`, the mutation proofs): `out` is a compiled copy's folder.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const given = path.resolve(process.argv[2] ?? path.join(__dirname, 'starfieldplus-grand-out'));
const OUT = fs.existsSync(path.join(given, 'backdrops', 'starfieldplus', 'sim.js')) ? path.join(given, 'backdrops') : given;
const at = (file) => require(path.join(OUT, file));
const ST = at('starfieldplus/sim.js');
const G = at('starfieldplus/grand.js');
const D = at('starfieldplus/def.js');
const E = at('engine.js');
const K = at('knobs.js');
const SC = at('cyclical/structure.js');
const P = at('cyclical/places.js');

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
const picture = (state, values = V) => {
  const pixels = new Uint32Array(W * H);
  // (Twice: what is bent a frame behind, or kept from the last, has settled.)
  engine.render(state, values, pixels, palette, env);
  pixels.fill(0);
  engine.render(state, values, pixels, palette, env);
  return pixels;
};
const heartOf = (state) => state.holes.find((hole) => hole.giant === true);
const away = (state) => {
  const [c, g] = [state.camera, heartOf(state)];
  return Math.hypot(c.x - g.x, c.y - g.y, c.z - g.z);
};
const light = (p) => (p & 255) + ((p >>> 8) & 255) + ((p >>> 16) & 255);
/** How big its dark looks from there, in cells from its middle (its true edge; 999 for past a right angle). */
const darkOf = (state) => {
  const far = away(state) / (G.grandRadius(heartOf(state).r) / (Math.sqrt(27) / 2));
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
  };
  toward(far);
  ok(darkOf(state) >= 12, `FAR: from ${gap(far).toFixed(0)} its dark is ${darkOf(state).toFixed(1)} cells in radius (at least 12)`);
  toward(court);
  ok(darkOf(state) >= H * 0.15, `COURT: from the system beside it, ${darkOf(state).toFixed(0)} cells`);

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
  ok(Math.abs(drawnOf(picture(state)) - arrived) <= 3, `ARRIVE: drawn as big as it truly looks (${drawnOf(picture(state))} for ${arrived.toFixed(0)})`);
  let rolls = 0;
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
    if (now < was - 0.01) shrank += 1;
    if (now - was < 1 && now < 999) idle += 1;
    if (fills === 0 && now > H / 2) fills = rolls;
    if (now < H * 0.37) {
      const drawn = drawnOf(picture(state));
      ok(Math.abs(drawn - now) <= 3, `ROLL ${rolls}: drawn as big as it truly looks (${drawn} for ${now.toFixed(0)})`);
    }
    was = now;
  }
  ok(rolls >= 15 && rolls <= 17, `ROLLS: ${rolls} from arriving to the nearest (15 to 17)`);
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
  ST.goToHeart(state, court, V);
  step(state, 700);
  const on = picture(state);
  const g = { hx: G.grand.hx, hy: G.grand.hy, edge: state.camera.focal * Math.tan(G.grand.edge), ring: state.camera.focal * Math.tan(G.grand.ring) };
  ok(Math.abs(g.hx - W / 2) < 2 && Math.abs(g.hy - H / 2) < 2, 'PICTURE: the hole in the middle of it');
  // All over the sky, against the same sky with the hole's bend left off (as with BLACK HOLES 0).
  const off = picture(state, { ...V, holes: 0 });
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
  const sum = (x0, x1, y0, y1, of = on) => {
    let all = 0;
    for (let y = Math.max(0, Math.floor(y0)); y < Math.min(H, y1); y += 1) for (let x = Math.max(0, Math.floor(x0)); x < Math.min(W, x1); x += 1) all += light(of[y * W + x]);
    return all;
  };
  const e = g.edge;
  const over = sum(g.hx - e * 0.6, g.hx + e * 0.6, g.hy - e * 2, g.hy - e * 1.05);
  const past = sum(g.hx - e * 0.6, g.hx + e * 0.6, g.hy - e * 4, g.hy - e * 3.05);
  ok(over > past * 3 && over > 10000, `DISC: its far half is lifted over the top (${over} of light there, ${past} in the sky past it)`);
  const under = sum(g.hx - e * 0.6, g.hx + e * 0.6, g.hy + e * 0.5, g.hy + e * 1.6);
  ok(under > over * 0.5, `DISC: and it goes by in front and under (${under})`);
  // (Its own light, without what the suns near it give the sky round them: bloom.ts.)
  const { BLOOM } = require(path.join(OUT, 'starfieldplus/bloom.js'));
  BLOOM.on = false;
  const own = picture(state);
  BLOOM.on = true;
  const left = sum(g.hx - e * 3, g.hx - e * 1.1, g.hy - e, g.hy + e, own);
  const right = sum(g.hx + e * 1.1, g.hx + e * 3, g.hy - e, g.hy + e, own);
  ok(Math.max(left, right) > Math.min(left, right) * 2, `DISC: the side coming toward you is far brighter (${left} and ${right})`);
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
    for (let i = 0; i < quick.length; i += 1) if ((quick[i] === 7) !== (slow[i] === 7)) lost += 1;
    ok(wrong <= shown * 0.03 + 4, `QUICK at ${state.visit.zoom.toFixed(2)}: as bright as drawn cell by cell (${wrong} of ${shown} blocks not)`);
    ok(lost <= W * H * 0.015, `QUICK at ${state.visit.zoom.toFixed(2)}: covers what it should (${lost} cells not)`);
  }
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
    return picture(one, { ...V, systems: 320 });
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
  ok(dark(put(away(one) * 0.3)) > 20, `IN FRONT: one in front of it shows (${dark(put(away(one) * 0.3))} cells)`);
}

/* ---- 5. NOBODY ELSE'S */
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
  ok(pair({}, look) > 500, 'OMEGA: there is something of it to see');
  ok(pair({ features: { omega: false } }, (one) => ST.goToHeart(one, court, V)) === 0, 'STARFIELDPLUS: nor at a heart');
}

/* ---- 6. HOW LONG IT TAKES */
{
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
  ok(process.env.GRAND_TIMING === '0' || Math.max(...times) < 17, `SPEED: a frame under 17 ms all the way in (${times.map((t) => t.toFixed(1))})`);
}

if (bad.length > 0) assert.fail(`${bad.length} of ${count} failed:\n${bad.join('\n')}`);
console.log(`check-starfieldplus-grand: ${count} passed`);
