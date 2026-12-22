/*
 * AUTO EVERYWHERE, for real: OMEGA at 1920 x 1080 (DOT SIZE 4), its own clock, on a machine made slower (every frame is followed by a wait of so many times what it
 * took, inside what is timed), standing at a star, a world and the ground. The page's part (the bigger dots) is done here as the page does it.
 *   node Temp/AUTO-EVERYWHERE/slow.cjs star|world|ground|galaxy <times slower, 3> [seconds 20] [seconds quick again after 0]
 * Says each step as it comes, the middle frame at each, and what the camera did as the dots changed.
 */
const P = require('../NIGHT-SKY/pictures.cjs');
const [place, times = '3', secs = '20', after = '0'] = process.argv.slice(2);
const p = P.into(); const S = P.L.of('cyclical/sim.ts'), O = P.L.of('cyclical/dive.ts'), A = P.L.of('cyclical/auto-near.ts'), SP = P.L.of('starfieldplus/sim.ts');
const k = P.near(p.sky, 0.45);
({ star: () => P.stand(p, k, { zoom: 0.02 }), world: () => P.stand(p, k, { planet: P.worldOf(p.sky.systems[k]), radii: 6 }), ground: () => P.ground(p, k, 0.5), galaxy: () => { P.stand(p, k); p.sky.visit.zoom = p.sky.visit.shown = 30; } })[place]();
const now = () => Number(process.hrtime.bigint()) / 1e6;
const size = (cell) => { p.cell = cell; Object.assign(p.env, { w: Math.ceil(1920 / cell), h: Math.ceil(1080 / cell) }); p.px = new Uint32Array(p.env.w * p.env.h); };
size(4); for (let n = 0; n < 40; n += 1) { p.skip(1); p.draw(); }
p.v.detail = 'auto'; S.AUTO.on = true; S.CYCLICAL_CLOCK.perf = now;
let slow = Number(times) - 1; const spin = (ms) => { const to = now() + ms; while (now() < to); };
const render = SP.starfieldplusEngine.render; // (Waited for inside the picture, so it is the frame's own time that is longer.)
let began = 0; SP.starfieldplusEngine.render = (...a) => { render(...a); spin((now() - began) * slow); };
const med = (v) => [...v].sort((a, b) => a - b)[v.length >> 1] ?? 0;
let took = []; let step = 0; const from = now(); let asked = 0; let done = false;
const tell = (what) => { console.log(`${place} ${((now() - from) / 1000).toFixed(1)} s: ${what}`); };
const end = from + (Number(secs) + Number(after)) * 1000;
while (now() < end) {
  if (!done && now() - from > Number(secs) * 1000) { done = true; slow = 0; tell(`step ${step}, middle ${med(took).toFixed(1)} ms; now a quick machine`); took = []; }
  began = now(); p.skip(1); p.draw(); took.push(now() - began);
  const s = A.stepOf(O.NEAR_WATCH);
  if (s !== step) { tell(`step ${step} -> ${s}; at ${step} the middle frame was ${med(took).toFixed(1)} ms`); step = s; took = []; }
  if (now() - asked > 500) {
    asked = now(); const cell = 4 + A.autoDots(O.omegaEngine.meters(p.st, p.v, p.env), p.v);
    if (cell !== p.cell) { const c = { ...p.sky.camera }; size(cell); p.draw(); p.skip(1); p.draw(); const d = p.sky.camera; tell(`dots ${cell}; the camera moved ${Math.hypot(c.x - d.x, c.y - d.y, c.z - d.z).toExponential(1)}, its view turned ${(Math.acos(Math.min(1, c.fx * d.fx + c.fy * d.fy + c.fz * d.fz)) * 57.3).toFixed(3)} degrees, how much it takes in x${((d.focal / p.env.h) / (c.focal / Math.ceil(1080 / (9 - cell)))).toFixed(4)}`); }
  }
  spin(Math.max(0, 1000 / 60 - (now() - began)));
}
tell(`at the end step ${step}, dots ${p.cell}, middle ${med(took).toFixed(1)} ms`);
