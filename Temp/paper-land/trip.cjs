// PAPER LAND's film: each world down from orbit, low over the land and up again, one after the other, 60 pictures a second at Luke's size.
//   node Temp/paper-land/trip.cjs out.mp4 temperate:0:10,desert:4:8,temperate:0:7:0.2 (world, seconds, the sun's height: 0.2 evening) [--low 1.006] [--clouds] [--crf 24] [--frames dir]
const { Worker, isMainThread, workerData } = require('node:worker_threads');
const { spawn, execFileSync } = require('node:child_process');
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf('--' + n); return i < 0 ? d : args[i + 1]; };
if (isMainThread) {
  const [out, list] = args;
  const parts = list.split(',').map((w, n) => ({ w, file: `${out}.${n}.mp4` }));
  let left = parts.length;
  for (const p of parts) new Worker(__filename, { argv: args, workerData: p }).on('error', (e) => { console.error(e); process.exit(1); }).on('exit', () => {
    if (--left > 0) return;
    require('node:fs').writeFileSync(`${out}.txt`, parts.map((q) => `file '${require('node:path').resolve(q.file)}'`).join('\n'));
    execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', `${out}.txt`, '-c', 'copy', '-movflags', '+faststart', out]);
    for (const f of [`${out}.txt`, ...parts.map((q) => q.file)]) require('node:fs').unlinkSync(f);
  });
} else {
  const { load, fly } = require('../terrain-readable/lib.cjs');
  const [W, H] = [480, 270];
  const L = load();
  L.FIN.READ.on = true;
  L.PAPER.on = true;
  if (args.includes('--net') && L.Air?.EVENING) L.Air.EVENING.on = false; // (The sky that is live.)
  if (args.includes('--net')) L.GROUND.on = true; // (THE NEW GROUND.)
  const [kind, nth, seconds = '12.5', sun = '0.62'] = workerData.w.split(':');
  const frames = Math.round(Number(seconds) * 60);
  const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', opt('fps', '30'), '-i', '-', '-vf', `scale=${W * 4}:${H * 4}:flags=neighbor`, '-c:v', 'libx264', '-preset', 'medium', '-threads', '2', '-crf', opt('crf', '24'), '-pix_fmt', 'yuv420p', workerData.file], { stdio: ['pipe', 'inherit', 'inherit'] });
  fly(L, { kind, nth: Number(nth), path: 'trip', away: Number(opt('low', 1.006)), frames, every: 60 / Number(opt('fps', '30')), W, H, sunHigh: Number(sun), clouds: args.includes('--clouds'), pace: Number(opt("pace", 3)) }, (f) => {
    const px = f.px.slice();
    for (let i = 0; i < px.length; i += 1) if (px[i] === 0) px[i] = 0xff000000;
    ff.stdin.write(Buffer.from(px.buffer));
  });
  ff.stdin.end();
}
