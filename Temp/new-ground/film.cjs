// THE NEW GROUND: the film for Luke, as it will be once it is on: along ONE RIVER, from orbit down to its bank with mountains behind it, over the water and up again. 30 seconds, 30 pictures a second, each cell four by four.
//   node Temp/new-ground/film.cjs out.mp4 [--way new|paper]
// The clips are drawn side by side (four stretches of the one flight, about two minutes), then joined.
const { Worker, isMainThread, workerData } = require('node:worker_threads');
const { spawn, execFileSync } = require('node:child_process');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const W = 480, H = 270, SECONDS = 30, CLIPS = [0, 1, 2, 3].map((k) => ({ name: String(k), part: k, kind: 'temperate', nth: 0, away: 1.0045, sun: 0.55 })),
  /** Where the river of the first green world comes down from its mountains: a place on it, and the way it runs (rivers.ts, its longest straight reach with high land beyond). */
  RIVER = { g: [0.69562, 0.02244, 0.71806], t: [-0.46097, 0.81412, 0.35315] };
if (isMainThread) {
  const out = process.argv[2], way = process.argv.includes('--way') ? process.argv[process.argv.indexOf('--way') + 1] : 'new', dir = fs.mkdtempSync(path.join(os.tmpdir(), 'film-'));
  Promise.all(CLIPS.map((c) => new Promise((done, bad) => new Worker(__filename, { workerData: { ...c, way, dir }, resourceLimits: { maxOldGenerationSizeMb: 3000 } }).on('exit', done).on('error', bad)))).then(() => {
    fs.writeFileSync(path.join(dir, 'list.txt'), CLIPS.map((c) => `file '${path.join(dir, c.name)}.mp4'`).join('\n'));
    execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(dir, 'list.txt'), '-c', 'copy', '-movflags', '+faststart', out]);
    fs.rmSync(dir, { recursive: true, force: true });
    console.log(out, (fs.statSync(out).size / 1e6).toFixed(1), 'MB');
  });
} else {
  const { kind, nth, part, away, sun, way, dir, name } = workerData, { load, fly } = require('../terrain-readable/lib.cjs');
  const L = load();
  L.FIN.READ.on = L.PAPER.on = true;
  if (L.Air?.EVENING) L.Air.EVENING.on = false; // (The sky that is live.)
  if (way !== 'paper') L.GROUND.on = true;
  const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', '30', '-i', '-', '-vf', `scale=${W * 4}:${H * 4}:flags=neighbor`, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '16', '-pix_fmt', 'yuv420p', path.join(dir, `${name}.mp4`)], { stdio: ['pipe', 'inherit', 'inherit'] });
  const long = Math.hypot(...RIVER.g), g = RIVER.g.map((v) => v / long), up = g.reduce((a, v, i) => a + v * RIVER.t[i], 0), level = RIVER.t.map((v, i) => v - up * g[i]), t = level.map((v) => v / Math.hypot(...level));
  const all = SECONDS * 60, from = (part * all) / CLIPS.length, to = ((part + 1) * all) / CLIPS.length;
  // (Each stretch flies all that is before it too, and keeps its own: the maps are where they would be.)
  fly(L, { kind, nth, over: { g, t }, path: 'trip', away, frames: all, every: 2, upto: to, from, W, H, sunHigh: sun, clouds: false, pace: 1.6 }, (f) => { if (f.n < from) return; const px = f.px.slice(); for (let i = 0; i < px.length; i += 1) if (px[i] === 0) px[i] = 0xff000000; ff.stdin.write(Buffer.from(px.buffer)); });
  ff.stdin.end();
}
