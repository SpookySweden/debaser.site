/**
 * THE SPARKLE, as a film for Luke: the same spiral young, middle-aged and old, today beside new, at the pace of his own CYCLE 10. Needs ffmpeg and
 * `sharp`; made on GitHub's computers (docs/sessions.md, "The fleet"). `node Temp/SPARKLE/film.cjs <folder> [plan.json]`; TREE=another copy of the
 * site's files. Leaves sparkle.mp4 and sheet.png.
 * A plan: [{ title, view, zoom, at, secs, nth }], `at` the minute of the galaxy's hour; `late: true`: begin 3 seconds before the first lone prick after `at`.
 */
const { spawn, execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { load } = require('./kit.cjs');
const { galaxy, enter, crop, N } = require('./sky.cjs');
const [PW, PH, PX, FPS, BAND] = [240, 250, 4, 30, 80];
const PLAN = [
  { title: 'YOUNG', view: 'whole', zoom: 0.57, at: 20, secs: 8 },
  { title: 'YOUNG, CLOSE BY', view: 'within', zoom: 0.36, pitch: -0.5, at: 20.5, secs: 6 },
  { title: 'MIDDLE-AGED', view: 'whole', zoom: 0.57, at: 23, secs: 7 },
  { title: 'OLD', view: 'whole', zoom: 0.57, at: 44, secs: 8, late: true },
];
const [folder, planFile] = process.argv.slice(2);
const plan = planFile && planFile !== '-' ? JSON.parse(fs.readFileSync(planFile, 'utf8')) : PLAN;
const OFF = ['cyclical/sparkle.ts', 'on: true', 'on: false'];

/** When (minutes of the hour) the first lone prick comes after `at`. */
function lateOne(K, v, at) {
  const sky = K.at('cyclical/sparkle-hookup').sparkleFor(v.g);
  const out = K.at('cyclical/sparkle').newPoints();
  for (let m = at; m < 46; m += 0.002) {
    K.at('cyclical/sparkle').sparkleAt(sky, m / 60, 10, 1, false, out);
    for (let i = 0; i < out.n; i += 1) if (out.white[i] > 0 && out.light[i] > 0.5) return m;
  }
  return at;
}

async function part(n, which) {
  const p = plan[n];
  const K = load(process.env.TREE || undefined, which, which === 'today' ? OFF : null);
  const [w, h] = p.view === 'whole' ? [600, 600] : [PW, PH];
  const of = galaxy(K, p.nth ?? 0);
  let at = p.at;
  if (p.late) {
    const New = which === 'new' ? K : load(process.env.TREE || undefined, 'find');
    at = lateOne(New, enter(New, { dot: of.dot, at, w: 120, h: 120, view: p.view, zoom: p.zoom, warm: 2 }), at) - 0.3; // (3 seconds at CYCLE 10: 0.3 minutes of the 60)
    if (which === 'new') K.S.CYCLICAL_CLOCK.now = Date.now;
  }
  const v = enter(K, { dot: of.dot, at, w, h, view: p.view, zoom: p.zoom, pitch: p.pitch ?? -0.95, fps: FPS });
  const out = fs.createWriteStream(path.join(folder, `${n}-${which}.raw`));
  const seen = K.at('starfieldplus/draw-sparkle').sparkleSeen;
  let [least, most, pricks] = [1e9, 0, 0];
  let mid = null;
  for (let k = 0; k < p.secs * FPS; k += 1) {
    const pixels = v.frame();
    mid ??= p.view === 'whole' ? v.heart() : [w >> 1, h >> 1];
    const cells = crop(pixels, w, h, mid[0] - (PW >> 1), mid[1] - (PH >> 1), PW, PH);
    const buf = Buffer.alloc(PW * PH * 3);
    for (let i = 0; i < cells.length; i += 1) { const c = cells[i] || K.ground; buf[i * 3] = c & 255; buf[i * 3 + 1] = (c >>> 8) & 255; buf[i * 3 + 2] = (c >>> 16) & 255; }
    if (!out.write(buf)) await new Promise((r) => out.once('drain', r));
    [least, most, pricks] = [Math.min(least, seen.points), Math.max(most, seen.points), Math.max(pricks, seen.pricks)];
  }
  await new Promise((r) => out.end(r));
  console.log(`${p.title} ${which}: minute ${at.toFixed(2)} of 60 (lit ${of.ignite.toFixed(1)}, burn time ${of.tau.toFixed(1)}, taken ${of.swallow.toFixed(1)}; universe ${N}); points ${least} to ${most}, pricks at once ${pricks}`);
}

async function whole() {
  fs.mkdirSync(folder, { recursive: true });
  const jobs = plan.flatMap((_, n) => ['today', 'new'].map((which) => [n, which]));
  let bad = 0;
  const lane = async () => {
    for (let job = jobs.shift(); job !== undefined; job = jobs.shift()) {
      const code = await new Promise((r) => spawn(process.execPath, [__filename, folder, planFile ?? '-', 'part', String(job[0]), job[1]], { stdio: 'inherit' }).on('close', r));
      if (code !== 0) bad += 1;
    }
  };
  await Promise.all([lane(), lane(), lane(), lane()]);
  if (bad > 0) throw new Error(`${bad} parts failed`);
  const raw = (n, which) => ['-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${PW}x${PH}`, '-r', String(FPS), '-i', path.join(folder, `${n}-${which}.raw`)];
  const text = (words, size, x, y, colour) => `drawtext=text='${words}':fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf:fontsize=${size}:fontcolor=${colour}:x=${x}:y=${y}`;
  const draws = plan.map((p, n) => `[${2 * n}:v]scale=iw*${PX}:ih*${PX}:flags=neighbor[a${n}];[${2 * n + 1}:v]scale=iw*${PX}:ih*${PX}:flags=neighbor[b${n}];[a${n}][b${n}]hstack,pad=iw:ih+${BAND}:0:${BAND}:black,drawbox=x=958:y=0:w=4:h=ih:color=white:t=fill,${text(process.env.LEFT || 'TODAY', 44, 40, 18, 'white')},${text(p.title, 44, 1920 - 40 + '-tw', 18, 'yellow')},${text(process.env.RIGHT || 'NEW', 44, 1000, 18, 'white')}[v${n}]`);
  const graph = `${draws.join(';')};${plan.map((_, n) => `[v${n}]`).join('')}concat=n=${plan.length}:v=1:a=0,format=yuv420p[out]`;
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...plan.flatMap((_, n) => [...raw(n, 'today'), ...raw(n, 'new')]), '-filter_complex', graph, '-map', '[out]', '-c:v', 'libx264', '-profile:v', 'high', '-level', '4.1', '-preset', 'slow', '-crf', process.env.CRF || '20', '-maxrate', '6500k', '-bufsize', '13000k', '-movflags', '+faststart', path.join(folder, 'sparkle.mp4')], { stdio: 'inherit' });
  // The sheet: a picture from near the middle of each part (the old one: its prick), one under the other.
  const stills = [];
  let from = 0;
  plan.forEach((p, n) => { const f = path.join(folder, `still-${n}.png`); execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(folder, 'sparkle.mp4'), '-ss', String(from + (p.late ? 3.1 : p.secs / 2)), '-frames:v', '1', f]); stills.push(f); from += p.secs; });
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...stills.flatMap((f) => ['-i', f]), '-filter_complex', `vstack=inputs=${stills.length}`, path.join(folder, 'sheet.png')], { stdio: 'inherit' });
  // For the maker's eye: the new half of the first part, eight pictures half a second apart; and of the last, twelve a tenth of a second apart round its prick.
  const strip = (at, every, wide, high, name) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', String(at), '-i', path.join(folder, 'sparkle.mp4'), '-vf', `crop=958:1000:962:80,fps=${1 / every},scale=480:-1:flags=neighbor,tile=${wide}x${high}`, '-frames:v', '1', path.join(folder, name)], { stdio: 'inherit' });
  strip(1, 0.5, 4, 2, 'strip-young.png');
  strip(from - plan[plan.length - 1].secs + 2.6, 0.1, 6, 2, 'strip-old.png');
  for (const f of fs.readdirSync(folder)) if (f.endsWith('.raw')) fs.rmSync(path.join(folder, f));
  console.log(`sparkle.mp4: ${(fs.statSync(path.join(folder, 'sparkle.mp4')).size / 1e6).toFixed(1)} MB, ${from} seconds`);
}
(process.argv[4] === 'part' ? part(Number(process.argv[5]), process.argv[6]) : whole()).catch((e) => { console.error(e); process.exitCode = 1; });
