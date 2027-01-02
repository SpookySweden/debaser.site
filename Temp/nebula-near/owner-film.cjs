/*
 * TWENTY SECONDS FOR THE OWNER: today left, new right, the very same flight at the same moments (`ride.cjs`, a counted clock, a helper at a laptop's pace): in to the star by single turns of the wheel, a rest there, and out again. 600 x 323 cells each, two dots a cell, on near-black, no words but "today" and "new".
 *   node Temp/nebula-near/owner-film.cjs <out.mp4> [galaxy=0] [every=34 (pictures from one turn to the next)] [from=4.6 (begins so many of its sizes off)] [turns=80 (the last one in)] [rest=2.5] [secs=20] [big=2]
 *   (one=today|new raw=<file>: one of the two rides alone.)
 */
const fs = require('node:fs'), os = require('node:os'), path = require('node:path'), { spawn, spawnSync } = require('node:child_process'), { ride } = require('./ride.cjs');
const [out, ...rest_] = process.argv.slice(2), opt = Object.fromEntries(rest_.map((a) => a.split('='))), [w, h] = [600, 323], every = Number(opt.every ?? 34), secs = Number(opt.secs ?? 20), rest = Number(opt.rest ?? 2.5), big = Number(opt.big ?? 2);
if (opt.one !== undefined) {
  const film = fs.openSync(opt.raw, 'w'), row = Buffer.alloc(w * h * 3), told = [];
  let [n, on, turns] = [0, false, 0];
  const keep = (p) => {
    if (!on || told.length >= secs * 30) return;
    if ((n += 1) % 2 !== 1) return;
    p.px.forEach((q, k) => { const c = (q & 0xffffff) === 0 ? p.env.ground : q; row[k * 3] = c & 255; row[k * 3 + 1] = (c >>> 8) & 255; row[k * 3 + 2] = (c >>> 16) & 255; });
    fs.writeSync(film, row);
    told.push([+(p.cell(p.it).off / p.it.size).toFixed(3), turns, p.Y.stagesNow(p.it.name)]);
  };
  const p = ride({ told: '0', galaxy: opt.galaxy ?? '0', every, stop: 0.01, past: 999, rolls: opt.turns ?? 80, thin: 7, size: `${w}x${h}`, met: opt.one === 'new' ? 'near,inside' : '' }, (q, i) => { turns = i.n; if (i.off < Number(opt.from ?? 4.6)) on = true; }, keep);
  // (At the star: a rest, and out again by the same single turns.)
  const v = p.L.of('knobs.ts').parseValues(p.L.of('cyclical/def.ts').CYCLICAL_DEF, { detail: 'high', minutes: 180, cell: 4 }), O = p.L.of('cyclical/dive.ts');
  for (let k = 0; k < rest * 60; k += 1) p.frame();
  while (told.length < secs * 30) { O.omegaEngine.action(p.state, 'wheel-out', v, p.env); turns += 1; for (let k = 0; k < every; k += 1) p.frame(); }
  fs.closeSync(film);
  fs.writeFileSync(`${opt.raw}.json`, JSON.stringify(told));
  process.exit(0);
}
(async () => {
  const dir = fs.mkdtempSync(path.join(opt.tmp ?? os.tmpdir(), 'owner-')), raw = (q) => path.join(dir, `${q}.rgb`);
  await Promise.all(['today', 'new'].map((one) => new Promise((done, no) => spawn(process.execPath, [__filename, out, ...rest_, `one=${one}`, `raw=${raw(one)}`], { stdio: 'inherit' }).on('exit', (c) => (c === 0 ? done() : no(new Error(one)))))));
  const [a, b] = ['today', 'new'].map((q) => JSON.parse(fs.readFileSync(`${raw(q)}.json`, 'utf8')));
  if (a.length !== b.length || a.some((q, k) => Math.abs(q[0] - b[k][0]) > 0.002)) throw new Error('not the same flight');
  // The two words, in a strip over each.
  const { chromium } = require('playwright'), browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 2 * w * big + 24, height: 44 } });
  await page.setContent(`<style>body{margin:0;background:#030705;color:#b9c7c0;font:22px/44px monospace;display:flex;gap:24px}div{width:${w * big}px;text-indent:12px}</style><div>today</div><div>new</div>`);
  await page.screenshot({ path: path.join(dir, 'words.png') });
  await browser.close();
  const input = (q) => ['-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${w}x${h}`, '-r', '30', '-i', raw(q)];
  const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', ...input('today'), ...input('new'), '-loop', '1', '-i', path.join(dir, 'words.png'), '-filter_complex', `[0]scale=iw*${big}:ih*${big}:flags=neighbor,pad=iw+24:ih:0:0:0x030705[a];[1]scale=iw*${big}:ih*${big}:flags=neighbor[b];[a][b]hstack[c];[2][c]vstack=shortest=1,pad=ceil(iw/2)*2:ceil(ih/2)*2:0:0:0x030705,format=yuv420p`, '-t', String(secs), '-c:v', 'libx264', '-preset', 'slow', '-crf', opt.crf ?? '19', '-movflags', '+faststart', out], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(r.stderr);
  fs.copyFileSync(`${raw('new')}.json`, `${out}.json`);
  if (opt.keep !== '1') fs.rmSync(dir, { recursive: true }); else console.log(dir);
  console.log(`${out}: ${(fs.statSync(out).size / 1e6).toFixed(1)} MB; ${b.length} pictures, off ${b[0][0]} to ${Math.min(...b.map((q) => q[0]))} and out to ${b[b.length - 1][0]}; at the star from ${(b.findIndex((q, k) => k > 0 && q[1] === b[b.length - 1][1]) / 30).toFixed(1)}`);
})().catch((e) => { console.error(e); process.exit(1); });
