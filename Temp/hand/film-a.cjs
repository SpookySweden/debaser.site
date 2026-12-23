// FILM A of the brief, 1920 x 1080 at DOT SIZE 4, by the site's own ground, tool and helper (a clock of the film's own): down to a river of a green world of the home galaxy, rain on a hill,
// a dam of rock and the lake behind it, lava into the lake, up to orbit: it is there.
//   node Temp/hand/film-a.cjs out.mp4 [--stills folder] [--crf 16] [--from s --to s]
const path = require('node:path'), fs = require('node:fs'); const { spawn } = require('node:child_process'); const sharp = require('sharp');
const { open, overCell, unit } = require('./scene.cjs'); const { rgb } = require('../terrain-readable/film.cjs');
const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf(`--${n}`); return i < 0 ? d : args[i + 1]; };
const W = 480, H = 270, FPS = 30, SECONDS = 72;
const S = open({ nth: 10 }); const { L } = S; const sky = L.get(path.join(S.dir, 'sky.ts')), { handDoor } = L.get(path.join(S.dir, 'door.ts'));
/* the film's clock, and the helper's timer on it */
let clock = 0; const due = []; const pump = () => { for (let n = 0; n < due.length; ) { if (due[n].at <= clock) { const [d] = due.splice(n, 1); d.f(); n = 0; } else n += 1; } };
sky.openHand({ now: () => clock, wait: (f, ms) => due.push({ f, at: clock + ms }) });
const stage = overCell(S, 5212, 1.008); const g = [...S.cam.g], t = [...S.cam.t]; S.air = 1000; S.ts.riversAtOnce = true;
const smooth = (x) => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k); };
/* what the hand does: [from, to, hand or null, words, points it goes along (cells), width] */
const line = (a, b, n) => Array.from({ length: n }, (_, k) => [a[0] + ((b[0] - a[0]) * k) / (n - 1), a[1] + ((b[1] - a[1]) * k) / (n - 1)]);
const DOES = [
  [8, 12.5, 'rain', 'RAIN', [[120, 150], [128, 152]], 14], [12.5, 15.5, null, 'THE WATER FINDS THE VALLEYS', [[128, 152], [130, 236]], 12],
  [15.5, 28, 'raise', 'RAISE ROCK: A DAM', line([130, 236], [370, 250], 25), 12], [28, 32, 'raise', 'RAISE ROCK: A DAM', line([285, 246], [215, 242], 8), 12],
  [32, 48, null, 'THE RIVER GATHERS BEHIND IT (FIVE TIMES AS FAST)', [[275, 244], [330, 160]], 12, 5], [48, 53, 'lava', 'LAVA INTO THE LAKE', [[205, 212], [222, 214]], 9], [53, 58, null, 'IT STIFFENS TO ROCK', [[222, 214], [330, 170]], 9, 2],
];
/** A dotted ring of the film's own round the lake (not the site's). */
function mark(p) {
  const b = { px: 0, py: 0, pz: 0, rx: 0, ry: 0, rz: 0, dx: 0, dy: 0, dz: 0, fx: 0, fy: 0, fz: 0 }; L.T.cameraBasis(S.cam, b); const d = p.map((v, i) => v - [b.px, b.py, b.pz][i]); const f = d[0] * b.fx + d[1] * b.fy + d[2] * b.fz, k = Math.tan(S.fov);
  const x = W / 2 + ((d[0] * b.rx + d[1] * b.ry + d[2] * b.rz) / f / k) * (H / 2), y = H / 2 + ((d[0] * b.dx + d[1] * b.dy + d[2] * b.dz) / f / k) * (H / 2), r = Math.max(14, (0.0085 / f / k) * (H / 2)), many = Math.round(r * 1.1);
  for (let n = 0; n < many; n += 1) { const cx = Math.round(x + Math.cos((n / many) * 6.2832) * r), cy = Math.round(y + Math.sin((n / many) * 6.2832) * r * 0.8); for (let v = 0; v < 2; v += 1) for (let u = 0; u < 2; u += 1) if (cx + u >= 0 && cx + u < W && cy + v >= 0 && cy + v < H) S.px[(cy + v) * W + cx + u] = 0xffffffff; }
}
const words = (s) => (s < 7 ? 'DOWN TO A RIVER' : s >= 58 ? s >= 66 ? 'HIGHER STILL: NOW A WIDE PLACE IN THE RIVER' : 'THE LAKE FROM ABOVE, IN THE RING' : DOES.find(([a, b]) => s >= a && s < b)?.[3] ?? '');
const label = async (text) => (text === '' ? null : sharp({ create: { width: 1920, height: 70, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite([{ input: Buffer.from(`<svg width="1920" height="70"><rect x="24" y="8" width="${text.length * 21 + 32}" height="54" fill="#000"/><text x="40" y="47" fill="#fff" font-size="35" font-weight="600" font-family="monospace">${text}</text></svg>`), left: 0, top: 0 }]).raw().toBuffer());
(async () => {
  const stills = opt('stills', ''); if (stills !== '') fs.mkdirSync(stills, { recursive: true });
  const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', '1920x1080', '-r', String(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'slow', '-crf', opt('crf', '16'), '-pix_fmt', 'yuv420p', '-movflags', '+faststart', args[0]], { stdio: ['pipe', 'inherit', 'inherit'] });
  const { T } = L; S.cam = T.makeCamera(...g, ...t, 2.2, 0.003); S.cam.idle = -1e9; let lake = null, held = '', said = null, label1 = null, tilesMost = 0;
  const lows = [Math.log(1.2), Math.log(0.008), Math.log(0.022), Math.log(0.05)];
  for (let n = 0; n < SECONDS * FPS; n += 1) {
    for (let half = 0; half < 2; half += 1) {
      const s = (n + half / 2) / FPS; const now = DOES.find(([a, b]) => s >= a && s < b); S.clock += 1 / 60;
      S.cam.lhAim = s < 7 ? lows[0] + (lows[1] - lows[0]) * smooth((s - 0.5) / 6) : s < 58 ? lows[1] : s < 65.5 ? lows[1] + (lows[2] - lows[1]) * smooth((s - 58) / 5) : lows[2] + (lows[3] - lows[2]) * smooth((s - 65.5) / 4);
      T.cameraStep(S.cam, 1 / 60, S.fov); S.cam.idle = -1e9;
      // (The river's meeting place kept in the middle, however high: as far back from it as the view's own tilt asks.)
      const away = T.awayOf(S.cam), tilt = T.tiltOf(away, 0, S.fov); let [near, far] = [0, 0.7]; for (let k = 0; k < 40; k += 1) { const m = (near + far) / 2; if (Math.atan2(Math.sin(m), away - Math.cos(m)) < tilt) near = m; else far = m; }
      const back = near, from = unit(stage.p.map((v, i) => v * Math.cos(back) - stage.t[i] * Math.sin(back))), ahead = unit(stage.t.map((v, i) => v * Math.cos(back) + stage.p[i] * Math.sin(back)));
      for (let i = 0; i < 3; i += 1) { S.cam.g[i] = S.cam.gAim[i] = from[i]; S.cam.t[i] = S.cam.tAim[i] = ahead[i]; }
      const on = s >= 7.4 && s < 58; if (on !== handDoor.steady) handDoor.act?.(on ? 'on' : 'off');
      if (now) { const [a, b, what, , way, wide] = now; const k = Math.min(way.length - 1.001, ((s - a) / (b - a)) * (way.length - 1)), i = Math.floor(k), f = k - i; handDoor.point({ x: way[i][0] + (way[i + 1][0] - way[i][0]) * f, y: way[i][1] + (way[i + 1][1] - way[i][1]) * f, down: what !== null }); const word = what === null ? 'lift' : what; if (word !== held) { held = word; if (what === null) handDoor.act('lift'); else { handDoor.act(what); handDoor.act(`width ${wide}`); handDoor.act('give'); } } }
      else handDoor.point(on ? { x: 120, y: 150, down: false } : null);
      for (let k = 0; k < (now?.[6] ?? 1); k += 1) { clock += 1000 / 60; pump(); }
    }
    const st = S.draw(); tilesMost = Math.max(tilesMost, st.tiles); S.overlay(handDoor);
    if (n === 47 * FPS) lake = S.under(212, 214).at;
    if (n / FPS > 59.5 && lake !== null) mark(lake);
    const s = n / FPS; const frame = rgb(S.px, W, H, 4); const text = words(s); if (text !== said) { said = text; label1 = await label(text); }
    if (label1 !== null) for (let y = 0; y < 70; y += 1) for (let x = 0; x < 1920; x += 1) { const o = (y * 1920 + x) * 4; if (label1[o + 3] > 127) { const p = ((y + 20) * 1920 + x) * 3; frame[p] = label1[o]; frame[p + 1] = label1[o + 1]; frame[p + 2] = label1[o + 2]; } }
    if (stills !== '' && n % (3 * FPS) === 0) await sharp(frame, { raw: { width: 1920, height: 1080, channels: 3 } }).resize(960).png().toFile(path.join(stills, `${String(s).padStart(2, '0')}.png`));
    if (!ff.stdin.write(frame)) await new Promise((r) => ff.stdin.once('drain', r));
  }
  ff.stdin.end(); await new Promise((r) => ff.on('close', r)); console.log(`${args[0]}: ${SECONDS} s, ${(fs.statSync(args[0]).size / 1e6).toFixed(1)} MB; the helper: ${JSON.stringify(sky.TOLD)}, most tiles ${tilesMost}`);
})();
