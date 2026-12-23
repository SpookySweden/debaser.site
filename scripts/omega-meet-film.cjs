#!/usr/bin/env node
/**
 * GALAXIES MEET ON THE MAP, for Luke's eyes (docs/lanes/galaxies-meet-map/BRIEF.md): films from the site's own engine (the omega engine the page
 * runs: its steps, its clicks, its picture), with the switch on. Window 1920 x 1080, DOT SIZE 4, DETAIL HIGH. Nothing is put in by hand but the clock's pace.
 *   node scripts/omega-meet-film.cjs map [out.mp4]    40 s: a real meeting on the map, its mark, the click, the ride to its end
 *   node scripts/omega-meet-film.cjs near [out.mp4]   20 s: the same ride, begun on the two and a roll nearer
 *   --hour N --pick N   which meeting     --stills   a sheet of twelve frames (JPG) instead
 */
const path = require('node:path');
const fs = require('node:fs');
const K = require('./omega-pair-kit.cjs');

const argv = process.argv.slice(2);
const mode = argv[0] === 'near' ? 'near' : 'map';
const opt = (n, d) => { const i = argv.indexOf(`--${n}`); return i < 0 ? d : argv[i + 1]; };
const stills = argv.includes('--stills');
const out = argv[1] && !argv[1].startsWith('--') ? argv[1] : path.join(K.ROOT, 'docs', 'lanes', 'galaxies-meet-map', `film-${mode === 'map' ? '1-map' : '2-near'}.${stills ? 'jpg' : 'mp4'}`);
const L = K.loader();
const E = L('engine.ts');
const S = L('cyclical/sim.ts');
const O = L('cyclical/dive.ts');
const M = L('cyclical/pair-map.ts');
const C = L('cyclical/cycle.ts');
const { CYCLICAL_DEF } = L('cyclical/def.ts');
const { parseValues } = L('knobs.ts');
const palette = K.paletteOf(E);
const [W, H] = [480, 270];
const FPS = 30;
const SECONDS = mode === 'map' ? 40 : 20;
const HOUR = 3_600_000;
const ease = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

async function main() {
  M.MEET.on = true;
  S.AUTO.on = false;
  // (The film runs the event about 13 times too fast: its grains get as much of the making as they would in that much of the event.)
  M.MEET.budget *= 13;
  let now = 0;
  S.CYCLICAL_CLOCK.now = () => now;
  const start = C.CYCLE_EPOCH + Number(opt('hour', 414)) * HOUR;
  const values = parseValues(CYCLICAL_DEF, { detail: 'high', cell: 4, readout: 'off' });
  const env = { w: W, h: H, pointer: null, solids: [], random: () => 0.5, ground: palette.nigrosine };
  now = start + 0.8 * HOUR;
  const state = O.omegaEngine.init(env, values);
  const c = state.cosmos;
  O.omegaEngine.step(state, values, env);
  const meet = M.pairsAt(c).list[Number(opt('pick', 5))];
  const at = (f) => start + (meet.m.start + f * meet.m.len) * HOUR;
  const moments = meet.plan.swing.moments;
  /** The meeting's moment at second `s`: the map at rest, then the event about 13 times too fast. */
  const momentOf = mode === 'map'
    ? (s) => (s < 8 ? 0.04 + s * 0.002 : s < 12 ? 0.056 + 0.124 * ease((s - 8) / 4) : s < 36 ? 0.18 + ((s - 12) / 24) * 0.84 : 1.02 + ((s - 36) / 4) * 0.27)
    : (s) => (s < 2 ? 0.1 + 0.07 * ease(s / 2) : s < 17 ? 0.17 + ((s - 2) / 15) * 0.85 : 1.02 + ((s - 17) / 3) * 0.27);
  const px = new Uint32Array(W * H);
  now = at(momentOf(0));
  O.omegaEngine.step(state, values, env);
  if (mode === 'near') { M.rideArm(c, meet); M.rideTake(c, true, env); env.still = true; O.omegaEngine.step(state, values, env); env.still = false; M.RIDE.say = 0; M.rideRoll(c, true); }
  // (The map as somebody has it who dragged it there: the meeting right of the middle.)
  if (mode === 'map') { const cam = S.camForDot(c, meet.host, 2.2, W * 0.62, H * 0.4, env); c.root.cam = { ...cam }; c.root.camTo = { ...cam }; c.root.roamed = true; }
  // The hand: it comes over to the mark, waits on it, clicks.
  const click = 6.5;
  const from = { x: W * 0.3, y: H * 0.8 };
  let to = null;
  const [cols, rows] = [3, 4];
  const sheet = stills ? new Uint32Array(W * cols * H * rows) : null;
  const o = K.writer(out, stills ? W * cols : W, stills ? H * rows : H, stills ? 1 : 4, FPS, stills ? [] : ['-crf', opt('crf', '22')]);
  const frames = FPS * SECONDS;
  let ridden = 0;
  const TICK = 1000 / 60;
  for (let i = 0; i < frames; i += 1) {
    const s = i / FPS;
    // (Two of the engine's steps a picture, as on the page; the marks breathe by the film's own seconds.)
    const goal = at(momentOf(s));
    for (const q of [0, 1]) {
      now = goal - (1 - q) * TICK;
      if (mode === 'map' && s > 3) {
        const mark = M.marksShown(c).find((m) => m.meet === meet);
        if (mark) to = { x: mark.x + mark.r * 0.6, y: mark.y + mark.r * 0.4 };
        const u = ease((s - 3) / 2.2);
        const p = to === null ? from : { x: Math.round(from.x + (to.x - from.x) * u), y: Math.round(from.y + (to.y - from.y) * u) };
        const k = Math.round((s - click) * 60) + q;
        env.pointer = s < click + 1.5 ? { ...(s < click ? p : env.pointer), down: k >= 0 && k < 4 } : null;
        if (k === 0) O.omegaEngine.press(state, p.x, p.y, values, env, false);
      }
      O.omegaEngine.step(state, values, env);
    }
    if (M.riding(c)) ridden += 1;
    O.omegaEngine.render(state, values, px, palette, env);
    const pic = px.slice();
    if (mode === 'map' && env.pointer && s < click + 1.5) {
      const words = s > 5.4 && s < click ? O.omegaEngine.probe(state, env.pointer.x, env.pointer.y, values, env) : null;
      const said = words === null ? null : words.split('\n').find((line) => /COLLISION/.test(line))?.split(' · ').slice(0, 2) ?? null;
      // (The page's own hover words and arrow are its own, over the sky: said here in plain letters, a cross for the arrow.)
      for (let q = -3; q <= 3; q += 1) for (const [x, y] of [[env.pointer.x + q, env.pointer.y], [env.pointer.x, env.pointer.y + q]]) if (x >= 0 && x < W && y >= 0 && y < H) pic[y * W + x] = palette.white;
      said?.forEach((line, n) => { const wide = Math.max(...said.map((one) => one.length)) * 8; const x0 = env.pointer.x + 12 + wide < W ? env.pointer.x + 8 : env.pointer.x - 8 - wide; const y0 = (env.pointer.y + 34 < H ? env.pointer.y + 6 : env.pointer.y - 32) + n * 14; for (let y = y0 - 2; y < y0 + 12; y += 1) for (let x = x0 - 3; x < x0 + line.length * 8 + 2; x += 1) if (x < W && y < H) pic[y * W + x] = palette.nigrosine; K.text(pic, W, H, line, x0, y0, palette['moon-ink'], 2); });
    }
    if (stills) {
      const q = (i / frames) * 12;
      if (Math.abs(q - Math.round(q)) < 1e-9) for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) sheet[(Math.floor(q / cols) * H + y) * W * cols + (q % cols) * W + x] = x < 1 || y < 1 ? palette.ash : pic[y * W + x];
    } else await o.frame(K.rgb(pic, palette.nigrosine));
  }
  if (stills) await o.frame(K.rgb(sheet, palette.nigrosine));
  await o.end();
  console.log(`${mode}: hour ${opt('hour', 414)}, minute ${(meet.m.start * 60).toFixed(1)}, ${meet.ask.a.kind} and ${meet.ask.b.kind}, passes at ${moments.pass1.toFixed(2)} and ${moments.pass2.toFixed(2)}; ridden ${(ridden / FPS).toFixed(1)} s; wrote ${out} (${(fs.statSync(out).size / 1048576).toFixed(1)} MB)`);
}
fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
void main();
