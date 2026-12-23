/*
 * SECOND SUNS: a film or a row of pictures of one, in plain node, through OMEGA's own drawing.
 *   node Temp/SECOND-SUNS/film.cjs --cycle 200 --dot 2 --kind pass --view system|world:<p>|follow --from -20 --to 190 --fast 4 [--shots 30,60,90] [--out x.mp4] [--zoom 1.2] [--turn 0.6,-0.3]
 * `--from`, `--to`: seconds round its moment. `--fast`: seconds of the shared clock a second of film. Without --out: pictures at --shots.
 */
'use strict';
const path = require('node:path');
const fs = require('node:fs');
const { spawn } = require('node:child_process');
const T = require('./stage.cjs');
const opt = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
if (!process.argv.includes('--built')) T.build();
const M = T.open();
Object.assign(M.F.BRIEF, { pass: true, caught: true });
const [n, dot, kind, view] = [Number(opt('cycle', 200)), Number(opt('dot', 2)), opt('kind', 'pass'), opt('view', 'system')];
const [W, H, CELL] = [Number(opt('w', 640)), Number(opt('h', 360)), Number(opt('cell', 2))];
const [from, to, fast, FPS] = [Number(opt('from', -20)), Number(opt('to', 190)), Number(opt('fast', 4)), 30];
// (Which event: gone in once to read the list, then again at the film's start.)
const first = M.into(n, Number(opt('look', 0.45)), dot);
if (first === null) throw new Error('no such galaxy then');
const e = first.live.events.find((x) => x.kind === kind);
if (e === undefined) throw new Error('none of that kind there');
const over = JSON.parse(opt('values', '{}'));
const shareOf = (sec) => e.at + sec / 3600;
const g = M.into(n, shareOf(from - 14), dot, W, H, { detail: 'high', ...over });
const { state, env, v, galaxy } = g;
console.log(`${e.id} ${kind} of ${galaxy.systems[e.system].name}, ${galaxy.systems[e.system].planets.length} worlds, ${e.minutes.toFixed(1)} min, ${e.end}, wide ${e.wide.toFixed(2)}`);
console.log('lives', g.live.lives.map((x) => x.toFixed(3)).join(' to '), 'at', e.at.toFixed(3));
const step = (sec) => { M.at(n, shareOf(sec)); M.D.omegaEngine.step(state, v, env); };
const planet = view.startsWith('world:') ? Number(view.slice(6)) : -1;
M.SP.goTo(galaxy, e.system, v, planet);
let t = from - 14;
for (let k = 0; k < 14 * 60; k += 1) step((t += 1 / 60));
if (galaxy.visit !== null && view !== 'follow') {
  const z = Number(opt('zoom', 1));
  galaxy.visit.zoom *= z;
  const [yaw, pitch] = opt('turn', '0,0').split(',').map(Number);
  galaxy.visit.yaw += yaw; galaxy.visit.pitch += pitch;
}
// `--both 1` (a world followed): the view turned, all the way through, to look past the world at the middle between its two suns.
const both = opt('both', '') !== '';
const apart = () => {
  const one = g.live.wanderers.get(e.id);
  if (one === undefined || one.now === null) return null;
  const at = M.U.placeOnOrbit(galaxy.systems[e.system].planets[planet], M.SP.simTime(galaxy), { x: 0, y: 0, z: 0 });
  const unit = (x, y, z) => { const d = Math.hypot(x, y, z); return [x / d, y / d, z / d]; };
  const [a, b] = [unit(-at.x, -at.y, -at.z), unit(one.now.x - at.x, one.now.y - at.y, one.now.z - at.z)];
  // `--beside 30`: that many degrees off the second sun, toward the first: the second sun in the picture beside the world, the first lighting its other side.
  const off = (Number(opt('beside', 0)) * Math.PI) / 180;
  const d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const p = unit(a[0] - d * b[0], a[1] - d * b[1], a[2] - d * b[2]);
  const mid = off > 0 ? b.map((x, i) => x * Math.cos(off) + p[i] * Math.sin(off)) : unit(a[0] + b[0], a[1] + b[1], a[2] + b[2]);
  return { mid, angle: (Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]))) * 180) / Math.PI };
};
const lookBoth = () => {
  const m = both ? apart() : null;
  if (m !== null && galaxy.visit !== null) [galaxy.visit.yaw, galaxy.visit.pitch] = [Math.atan2(m.mid[0], m.mid[2]), Math.max(-1.2, Math.min(1.2, Math.asin(m.mid[1]) + Number(opt('over', 0))))];
};
if (opt('angles', '') !== '') for (let sec = 60; sec < e.minutes * 60; sec += 30) { step(sec); process.stdout.write(`${sec}:${apart()?.angle.toFixed(0)} `); }
if (opt('angles', '') !== '') console.log('degrees apart in its sky');
if (both) galaxy.visit.aside = undefined;
lookBoth();
for (let k = 0; k < 200; k += 1) { step(from); lookBoth(); }
if (view === 'follow') {
  const marks = () => M.D.omegaEngine.tell?.(state, v, env);
  state.cands = M.H.fatedCandidates(galaxy, M.SP.simTime(galaxy), 1, 1e9);
  M.D.omegaEngine.action(state, `crashgo:fated:${e.id}`, v, env);
  void marks;
}
const pixels = new Uint32Array(W * H);
const palette = T.inks(M.E);
const picture = () => { M.D.omegaEngine.render(state, v, pixels, palette, env); return T.rgb(pixels, W, H, CELL); };
const seen = () => { const one = g.live.wanderers.get(e.id); const s = M.H.fatedSky(galaxy); const f = M.L.fatedSeen(g.live, s, galaxy.camera, W, H); return `${JSON.stringify(f.suns.map((x) => ({ at: x.at && [x.at.x.toFixed(1), x.at.y.toFixed(1)], light: x.light.toFixed(2), doing: x.doing, far: x.far.toFixed(2) })))} go ${state.go?.key ?? '-'} ${one === undefined ? '' : M.W.wanderWords(one.w, M.W.wanderSeconds(e, g.live.s, 60))}`; };
(async () => {
  const out = opt('out', '');
  const shots = opt('shots', '').split(',').filter(Boolean).map(Number);
  const dir = path.join(T.ROOT, 'Temp', 'second-suns-shots');
  fs.mkdirSync(dir, { recursive: true });
  let ff = null;
  if (out !== '') ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${W * CELL}x${H * CELL}`, '-r', String(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'slow', '-crf', opt('crf', '20'), '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const dt = fast / FPS;
  for (let sec = from; sec <= to; sec += dt) {
    // (The galaxy's own step twice a picture, as at 60 a second; the shared clock at the film's pace.)
    step(sec); lookBoth(); step(sec + dt / 2); lookBoth();
    if (view === 'follow' && state.rung === 'galaxy') { const c = M.H.fatedCandidates(galaxy, M.SP.simTime(galaxy), 1, 1e9 + sec * 1000); state.cands = c; const f = c.find((x) => x.key === state.go?.key); if (state.go && f) { if (state.go.soon) state.go.t = f.t; if (f.who[0] !== state.go.who[0]) { const cam = galaxy.camera; Object.assign(state.go, { who: f.who, age: 0, from: { x: cam.x, y: cam.y, z: cam.z, yaw: cam.yaw, pitch: cam.pitch } }); } } }
    const shot = shots.find((x) => sec <= x && x < sec + dt);
    if (shot !== undefined || ff !== null) {
      const buf = picture();
      if (ff !== null && !ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
      if (shot !== undefined) { const file = path.join(dir, `${opt('name', kind)}-${String(shot).padStart(4, '0')}.png`); T.png(file, buf, W * CELL, H * CELL); console.log(file, seen()); }
    }
  }
  if (ff !== null) { ff.stdin.end(); await new Promise((r) => ff.on('close', r)); console.log(out, `${(fs.statSync(out).size / 1e6).toFixed(1)} MB`); }
})();
