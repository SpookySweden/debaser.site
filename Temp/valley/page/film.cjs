// A film of the page, picture by picture as it draws them (each when all of it is there, so it shows the drawing and not the waiting): node Temp/valley/page/film.cjs climb|walk|dig|up out.mp4 [--sun 255,10] [--mist 1] [--fps 24] [--k 3] [--from 0 --to 40]
// In stretches of 5 s, each kept until all are there, so one that was broken off goes on where it was.
const { openPage, take } = require('./shot.cjs'), { spawn, execFileSync } = require('node:child_process'), fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf(`--${n}`); return i < 0 ? d : args[i + 1]; }, [scene, out] = args, fps = Number(opt('fps', 24)), k = Number(opt('k', 3)), W = 600, H = 323, seconds = require('../scenes.cjs').SCENES[scene].seconds, from = Number(opt('from', 0)), to = Number(opt('to', seconds));
(async () => {
  const dir = path.join(os.tmpdir(), `film-${path.basename(out, '.mp4')}`); fs.mkdirSync(dir, { recursive: true }); const { p, close } = await openPage(), all = Math.round((to - from) * fps), piece = 5 * fps, parts = [], ms = []; await p.evaluate(() => window.valley.ready);
  for (let a = 0; a < all; a += piece) {
    const file = path.join(dir, `${a}.mp4`); parts.push(file); if (fs.existsSync(file)) continue;
    const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(fps), '-i', '-', '-vf', `scale=${W * k}:${H * k}:flags=neighbor,crop=trunc(iw/2)*2:trunc(ih/2)*2`, '-c:v', 'libx264', '-preset', 'medium', '-crf', '21', '-pix_fmt', 'yuv420p', `${file}.part.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] }), done = new Promise((r) => ff.on('exit', r));
    for (let f = a; f < Math.min(all, a + piece); f += 1) { const t0 = Date.now(), r = await take(p, { scene, t: from + f / fps, ...(opt('sun') ? { sun: opt('sun') } : {}), mist: Number(opt('mist', 0)), set: { calm: false } }); ms.push(Date.now() - t0); if (!ff.stdin.write(r.b)) await new Promise((q) => ff.stdin.once('drain', q)); }
    ff.stdin.end(); await done; fs.renameSync(`${file}.part.mp4`, file); console.log(`${Math.min(all, a + piece)} of ${all}, a picture ${ms.slice().sort((x, y) => x - y)[ms.length >> 1]} ms`);
  }
  await close(); fs.writeFileSync(path.join(dir, 'list.txt'), parts.map((q) => `file '${q}'`).join('\n')); execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(dir, 'list.txt'), '-c', 'copy', '-movflags', '+faststart', out]); fs.rmSync(dir, { recursive: true, force: true }); console.log(out);
})().catch((e) => { console.error(String(e.stack).slice(0, 2000)); process.exit(1); });
