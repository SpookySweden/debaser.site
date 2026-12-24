// A film: node Temp/valley/film.cjs walk|dig|up out.mp4 [--size 384x216] [--fps 30] [--only from,to (seconds)] [--sheet out.png (12 pictures instead of a film)] [--steady (count what blinks)] [--k 4]
// Four stretches side by side, each a process of its own; every picture is worked out from its moment alone, so they fit.
const { spawn, execFileSync } = require('node:child_process'), fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf(`--${n}`); return i < 0 ? d : args[i + 1]; }, has = (n) => args.includes(`--${n}`);
const what = args[0], [W, H] = opt('size', '384x216').split('x').map(Number), fps = Number(opt('fps', 30)), k = Number(opt('k', 4)), ss = Number(opt('ss', 3)), NUMBER = 3;
const { SCENES } = require('./scenes.cjs');
if (!has('part')) {
  const out = args[1], dir = fs.mkdtempSync(path.join(os.tmpdir(), 'valley-')), seconds = SCENES[what].seconds, [from, to] = opt('only', `0,${seconds}`).split(',').map(Number), t0 = performance.now();
  const parts = [0, 1, 2, 3], ran = parts.map((p) => new Promise((done, bad) => spawn(process.execPath, [__filename, ...args, '--part', String(p), '--dir', dir, '--from', String(from), '--to', String(to)], { stdio: 'inherit' }).on('exit', (c) => (c ? bad(new Error(`part ${p} ended with ${c}`)) : done()))));
  Promise.all(ran).then(() => {
    if (has('sheet')) execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', path.join(dir, 's%02d.png'), '-vf', 'tile=3x4:padding=4', '-frames:v', '1', opt('sheet')]);
    else { fs.writeFileSync(path.join(dir, 'list.txt'), parts.map((p) => `file '${dir}/${p}.mp4'`).join('\n')); execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(dir, 'list.txt'), '-c', 'copy', '-movflags', '+faststart', out]); }
    const notes = parts.flatMap((p) => JSON.parse(fs.readFileSync(path.join(dir, `${p}.json`)))), mid = (key) => { const v = notes.map((n) => n[key]).filter((x) => x !== undefined).sort((a, b) => a - b); return v.length ? `${v[v.length >> 1].toFixed(3)} (one in twenty ${v[Math.floor(v.length * 0.95)].toFixed(3)}, most ${v.at(-1).toFixed(3)})` : '-'; };
    fs.rmSync(dir, { recursive: true, force: true });
    console.log(what, notes.length, 'pictures,', Math.round((performance.now() - t0) / 1000), 's; ms a picture', mid('ms'), '; blinks, % of the cells', mid('blink'), '; jumps', mid('jump'));
    if (has('notes')) fs.writeFileSync(opt('notes'), JSON.stringify(notes));
  }).catch((e) => { console.error(e.message); process.exit(1); });
} else {
  const p = Number(opt('part')), dir = opt('dir'), from = Number(opt('from')), to = Number(opt('to')), n = has('sheet') ? 12 : Math.round((to - from) * fps), png = require('./png.cjs');
  const { kept } = require('./make.cjs'), land = require('./land.cjs')(kept(NUMBER)), D = require('./draw.cjs')(land, W, H, ss), scene = SCENES[what].make(land), a = Math.floor((p * n) / 4), b = Math.floor(((p + 1) * n) / 4), notes = [];
  const ff = has('sheet') ? null : spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(fps), '-i', '-', '-vf', `scale=${W * k}:${H * k}:flags=neighbor,crop=trunc(iw/2)*2:trunc(ih/2)*2`, '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-threads', '1', '-pix_fmt', 'yuv420p', `${dir}/${p}.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] });
  let [one, two] = [null, null]; const lum = (c) => 0.3 * (c & 255) + 0.59 * ((c >>> 8) & 255) + 0.11 * ((c >>> 16) & 255);
  (async () => {
    for (let f = a; f < b; f += 1) {
      const t = has('sheet') ? from + ((to - from) * f) / 11 : from + f / fps, t0 = performance.now(), s = scene(t), px = D.draw(s.cam, s.sun, t, s.opt ?? {}).px, note = { t, ms: performance.now() - t0 };
      if (has('sheet')) png(`${dir}/s${String(f).padStart(2, '0')}.png`, px, W, H, 1);
      else {
        if (has('steady') && two) { let [blink, jump] = [0, 0]; for (let i = 0; i < px.length; i += 1) { const x = lum(two[i]), y = lum(one[i]), z = lum(px[i]), u = y - x, v = y - z; if (u * v > 0 && Math.min(Math.abs(u), Math.abs(v)) > 22) blink += 1; if (Math.abs(v) > 60) jump += 1; } note.blink = (100 * blink) / px.length; note.jump = (100 * jump) / px.length; }
        two = one; one = px.slice();
        if (!ff.stdin.write(Buffer.from(one.buffer))) await new Promise((r) => ff.stdin.once('drain', r));
      }
      notes.push(note);
    }
    fs.writeFileSync(`${dir}/${p}.json`, JSON.stringify(notes)); if (ff) ff.stdin.end();
  })();
}
