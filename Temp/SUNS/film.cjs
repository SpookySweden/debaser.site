/**
 * SUNS LIVE AND DIE, as a film for Luke: today beside new, by the real engine, the hook-up laid over a copy (`hook.cjs`). One middling sun from before its birth to its
 * ember, one great one to its end, and one whole galaxy through its hour. node Temp/SUNS/film.cjs <folder>  (needs ffmpeg: GitHub) · `... <folder> looks`: pictures only.
 */
const { spawn, execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { load } = require('../SPARKLE/kit.cjs');
const { HOOK } = require('./hook.cjs');
const { galaxy, crop, N } = require('../SPARKLE/sky.cjs');
const [PW, PH, PX, FPS, BAND, CYCLE] = [240, 250, 4, 30, 80, 10];
const [folder, mode] = process.argv.slice(2);
const LOOKS = mode === 'looks' || process.env.LOOKS === '1';

/** Which suns the film follows, from the galaxy's own book: a middling one with worlds, a great one; both well away from the holes, alone, and with time to live. */
function starsOf(K, g, book) {
  const V = K.at('cyclical/variety');
  const clear = (s) => Math.min(...g.holesBorn.map((o) => Math.hypot(o.x - s.x, o.y - s.y, o.z - s.z) / Math.max(1, o.r)));
  const R0 = g.portrait.radius;
  const fit = (least, most, worlds) => g.systems.map((s, k) => ({ s, k })).filter(({ s, k }) => book.born[k] > book.from + 8 && book.mass[k] >= least * 1000 && book.mass[k] < most * 1000 && book.dies[k] < book.until - 90 && s.companions === undefined && s.planets.length >= worlds && clear(s) > 30 && Math.hypot(s.x, s.y, s.z) > 0.25 * R0);
  // (The middling one with a world inside where it will swell to, and one well outside: the most of them.)
  const near = ({ s, k }) => { const out = s.planets.map((p) => p.a * 52 / (s.radius * 200)); return Math.min(1, out.filter((a) => a < 0.9).length) * 2 + out.filter((a) => a > 1.4).length * 0.3 - Math.abs(book.mass[k] / 1000 - 1.3); };
  const best = (list, by) => list.reduce((b, x) => (b === null || by(x) > by(b) ? x : b), null);
  const middling = best(fit(1.05, 1.7, 3), near) ?? best(fit(0.9, 2, 2), near);
  const great = best(fit(8, 100, 1), ({ s }) => s.planets.length - s.reach / 60);
  return { middling: middling?.k ?? -1, great: great?.k ?? -1, kelvinOf: V.kelvinOf };
}
/** A path through [second, value] points, straight between them. */
const along = (points, t) => { let i = 1; while (i < points.length - 1 && points[i][0] < t) i += 1; const [[a, va], [b, vb]] = [points[i - 1], points[i]]; return va + (vb - va) * Math.max(0, Math.min(1, (t - a) / Math.max(1e-9, b - a))); };

/** The three parts, by the book: which sun, and at which second of the film which minute of the hour it is, and how far off the camera stands (log of the visit's zoom; `p`: seen whole). */
function planOf(book, stars) {
  const m = (step) => step / 20;
  const { middling: a, great: b } = stars;
  const [ab, ad, bb, bd] = [m(book.born[a]), m(book.dies[a]), m(book.born[b]), m(book.dies[b])];
  const mass = (k) => (book.mass[k] / 1000).toFixed(1);
  return [
    { title: `BORN WITH ${mass(a)} SUNS`, sun: a, secs: 15, minutes: [[0, ab - 0.12], [1.5, ab + 0.1], [4, ad - 1.0], [8.5, ad - 0.04], [10.5, ad + 0.25], [15, ad + 2.4]], near: [[0, 0.62], [10.5, 0.62], [15, 300]] },
    { title: `BORN WITH ${mass(b)} SUNS`, sun: b, secs: 10, minutes: [[0, bb - 0.12], [1.5, bb + 0.1], [3.5, bd - 1.0], [7.2, bd - 0.05], [8.5, bd + 0.08], [10, bd + 0.3]], near: [[0, 0.62], [10, 0.62]] },
    { title: 'A GALAXY THROUGH ITS HOUR', sun: a, secs: 15, whole: 0.57, minutes: [[0, m(book.from) + 0.2], [9, 31], [15, Math.min(46, m(book.until) - 1)]] },
  ];
}
const stateWords = { unborn: 'NOT BORN YET', shining: 'SHINING', swelling: 'SWELLING', ember: 'ITS SHELL, ITS EMBER', gone: 'GONE' };

function scene(K, of, p, w, h) {
  const { S, C, D, palette, ground } = K;
  const { OMEGA_DEFAULT } = K.at('cyclical/looks');
  const St = K.at('starfieldplus/sim');
  const W = K.at('starfieldplus/whereabouts');
  const values = { ...OMEGA_DEFAULT, minutes: CYCLE, detail: 'high', cell: PX, pointer: 'ignore', moments: 0, spin: 0, drift: 0, flybys: 0 };
  const moment = (minute) => C.CYCLE_EPOCH + (N + minute / 60) * CYCLE * 60_000;
  let now = moment(p.minutes[0][1]);
  let seed = 7;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  S.CYCLICAL_CLOCK.now = () => now;
  const env = { w, h, pointer: null, solids: [], random, ground, still: false };
  const pixels = new Uint32Array(w * h);
  const state = D.omegaEngine.init(env, values);
  const go = (k) => { for (let j = 0; j < k; j += 1) D.omegaEngine.step(state, values, env); };
  go(1);
  D.dive(state, of.dot, values, env);
  for (let k = 0; k < 400 && state.rung !== 'galaxy'; k += 1) go(1);
  const g = state.galaxy;
  St.goTo(g, p.sun, D.galaxyValues(state, values));
  const hold = (t) => {
    const s = g.systems[p.sun];
    let zoom;
    if (p.whole !== undefined) {
      const stars = W.starsOf(g) / W.sunIn(g);
      zoom = St.ZOOM_SYSTEM * (St.zoomMost(g, g.visit, D.galaxyValues(state, values)) / stars / St.ZOOM_SYSTEM) ** p.whole * stars;
    } else zoom = Math.exp(along(p.near.map(([a, v]) => [a, Math.log(v)]), t));
    Object.assign(g.visit, { zoom, shown: zoom, yaw: p.whole !== undefined ? Math.atan2(-s.x, -s.z) : 0.6 + 0.02 * t, pitch: p.whole !== undefined ? -0.95 : -0.62 });
  };
  for (let k = 0; k < (p.whole === undefined ? 1200 : 700) / 4; k += 1) { hold(0); go(4); }
  if (g.visit === null || g.visit.arrive < 1) throw new Error('the camera is not there yet');
  const draw = () => { pixels.fill(0); D.omegaEngine.render(state, values, pixels, palette, env); };
  for (let k = 0; k < 20; k += 1) { hold(0); go(1); draw(); }
  let heart = null;
  return {
    state, g, frame(t) {
      for (let j = 1; j <= 2; j += 1) { now = moment(along(p.minutes, t - (2 - j) / 60)); hold(t); go(1); }
      draw();
      if (p.whole !== undefined && heart === null) { const o = { sx: 0, sy: 0, depth: 0 }; K.at('starfieldplus/universe').project(St.galaxyCameraOf(g), 0, 0, 0, w, h, o); heart = [Math.round(o.sx), Math.round(o.sy)]; }
      const [cx, cy] = heart ?? [w >> 1, h >> 1];
      return crop(pixels, w, h, cx - (PW >> 1), cy - (PH >> 1), PW, PH);
    },
  };
}
/** The galaxy the film is in, its book and its stars, from the new tree alone, so both sides follow the same suns. */
function cast(K) {
  const of = galaxy(K, Number(process.env.NTH || 0));
  const p = { sun: 0, minutes: [[0, of.ignite + 1]], near: [[0, 1]] };
  const v = scene(K, of, p, 60, 60);
  const lived = K.at('starfieldplus/sun-now').livedBy(v.g);
  const stars = starsOf(K, v.g, lived.book);
  if (stars.middling < 0 || stars.great < 0) throw new Error(`no such suns in this galaxy: ${JSON.stringify(stars)}`);
  return { of, book: lived.book, stars, plan: planOf(lived.book, stars), g: v.g };
}
const tree = (which) => { const K = load(process.env.TREE || undefined, which, null, which === 'new' ? HOOK : []); if (process.env.SPARK !== '1') K.at('cyclical/sparkle').SPARKLE.on = false; return K; };

async function part(n, which) {
  const New = tree('new');
  const { of, book, plan, g } = cast(New);
  const p = plan[n];
  const K = which === 'new' ? New : tree('today');
  const [w, h] = p.whole !== undefined ? [560, 560] : [PW, PH];
  const v = scene(K, of, p, w, h);
  const every = LOOKS ? 1 : 1 / FPS;
  const out = fs.openSync(path.join(folder, `${n}-${which}.raw`), 'w');
  const { sunNow } = New.at('starfieldplus/sun-now');
  const words = [];
  for (let k = 0; k * every < p.secs - 1e-9; k += 1) {
    const t = k * every;
    // (For the looks: the pictures between are stepped over, so the glow and the clock are as in the film.)
    if (LOOKS && k > 0) for (let j = 1; j < 10; j += 1) v.frame(t - every + (every * j) / 10);
    const cells = v.frame(t);
    const buf = Buffer.alloc(PW * PH * 3);
    for (let i = 0; i < cells.length; i += 1) { const c = cells[i] || K.ground; buf[i * 3] = c & 255; buf[i * 3 + 1] = (c >>> 8) & 255; buf[i * 3 + 2] = (c >>> 16) & 255; }
    fs.writeSync(out, buf);
    const minute = along(p.minutes, t);
    const s = sunNow(book, p.sun, minute / 60);
    words.push([t, minute, p.whole !== undefined ? '' : stateWords[s.state]]);
  }
  fs.closeSync(out);
  if (which === 'new') {
    fs.writeFileSync(path.join(folder, `${n}.json`), JSON.stringify({ title: p.title, secs: p.secs, words }));
    const s = g.systems[p.sun];
    console.log(`part ${n} ${p.title}: ${s.name}, born with ${book.mass[p.sun] / 1000}, dealt heat ${s.heat.toFixed(2)}, ${s.planets.length} worlds at ${s.planets.map((q) => q.a.toFixed(1))} units (it swells to ${((s.radius * New.at('starfieldplus/sun-now').giantOf(book.dies[p.sun] - book.born[p.sun])) / 52).toFixed(1)}), born minute ${(book.born[p.sun] / 20).toFixed(2)}, dies ${(book.dies[p.sun] / 20).toFixed(2)}; minutes ${p.minutes.map(([a, m]) => `${a}s=${m.toFixed(2)}`).join(' ')}; lit ${of.ignite.toFixed(1)} taken ${of.swallow.toFixed(1)}`);
  }
}

async function sheetOf(n) {
  const sharp = require('sharp');
  const { secs } = JSON.parse(fs.readFileSync(path.join(folder, `${n}.json`), 'utf8'));
  const rows = [];
  for (const which of ['today', 'new']) {
    const raw = fs.readFileSync(path.join(folder, `${n}-${which}.raw`));
    for (let k = 0; k < secs; k += 1) rows.push({ input: await sharp(raw.subarray(k * PW * PH * 3, (k + 1) * PW * PH * 3), { raw: { width: PW, height: PH, channels: 3 } }).resize(PW * 2, PH * 2, { kernel: 'nearest' }).png().toBuffer(), left: (k % 5) * (PW * 2 + 4), top: (Math.floor(k / 5) * 2 + (which === 'new' ? 1 : 0)) * (PH * 2 + 4) });
  }
  await sharp({ create: { width: 5 * (PW * 2 + 4), height: Math.ceil(secs / 5) * 2 * (PH * 2 + 4), channels: 3, background: '#fff' } }).composite(rows).png().toFile(path.join(folder, `look-${n}.png`));
}

async function whole() {
  fs.mkdirSync(folder, { recursive: true });
  const jobs = [0, 1, 2].flatMap((n) => ['new', 'today'].map((which) => [n, which]));
  let bad = 0;
  const lane = async () => { for (let job = jobs.shift(); job !== undefined; job = jobs.shift()) { const code = await new Promise((r) => spawn(process.execPath, [__filename, folder, 'part', String(job[0]), job[1]], { stdio: 'inherit', env: { ...process.env, LOOKS: LOOKS ? '1' : '' } }).on('close', r)); if (code !== 0) bad += 1; } };
  await Promise.all([lane(), lane(), lane(), lane()]);
  if (bad > 0) throw new Error(`${bad} parts failed`);
  if (LOOKS) { for (const n of [0, 1, 2]) await sheetOf(n); for (const f of fs.readdirSync(folder)) if (f.endsWith('.raw')) fs.rmSync(path.join(folder, f)); return; }
  const parts = [0, 1, 2].map((n) => JSON.parse(fs.readFileSync(path.join(folder, `${n}.json`), 'utf8')));
  const font = 'fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf';
  const text = (words, size, x, y, colour, when) => `drawtext=text='${words}':${font}:fontsize=${size}:fontcolor=${colour}:x=${x}:y=${y}${when ? `:enable='gte(t,${when[0].toFixed(3)})*lt(t,${when[1].toFixed(3)})'` : ''}`;
  const runs = (words, of) => { const out = []; for (const row of words) { const v = of(row); if (out.length === 0 || out[out.length - 1][2] !== v) out.push([row[0], 0, v]); out[out.length - 1][1] = row[0] + 1 / FPS + 0.001; } return out; };
  const inputs = [0, 1, 2].flatMap((n) => ['today', 'new'].flatMap((which) => ['-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${PW}x${PH}`, '-r', String(FPS), '-i', path.join(folder, `${n}-${which}.raw`)]));
  const graph = parts.map((p, n) => [
    `[${2 * n}:v]scale=iw*${PX}:ih*${PX}:flags=neighbor[a${n}];[${2 * n + 1}:v]scale=iw*${PX}:ih*${PX}:flags=neighbor[b${n}];[a${n}][b${n}]hstack,pad=iw:ih+${BAND}:0:${BAND}:black,drawbox=x=958:y=0:w=4:h=ih:color=white:t=fill`,
    text('TODAY', 44, 24, 18, 'white'), text('NEW', 44, 984, 18, 'white'), text(p.title, 30, '1920-24-tw', 6, 'yellow'),
    ...runs(p.words, (r) => `MINUTE ${Math.floor(r[1])}`).map(([a, b, v]) => text(v, 30, 640, 26, 'white', [a, b])),
    ...runs(p.words, (r) => r[2]).filter((r) => r[2] !== '').map(([a, b, v]) => text(v, 30, '1920-24-tw', 42, 'white', [a, b])),
  ].join(',') + `[v${n}]`).join(';') + ';[v0][v1][v2]concat=n=3:v=1:a=0,format=yuv420p[out]';
  fs.writeFileSync(path.join(folder, 'graph.txt'), graph);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...inputs, '-filter_complex', graph, '-map', '[out]', '-c:v', 'libx264', '-profile:v', 'high', '-level', '4.1', '-preset', 'slow', '-crf', '20', '-maxrate', '4500k', '-bufsize', '9000k', '-movflags', '+faststart', path.join(folder, 'suns.mp4')], { stdio: 'inherit' });
  // The sheet: six moments, one under the other.
  const starts = [0, parts[0].secs, parts[0].secs + parts[1].secs];
  const moments = [starts[0] + 3, starts[0] + 8.3, starts[0] + 14, starts[1] + 3, starts[1] + 7.32, starts[2] + 2, starts[2] + 12];
  const stills = moments.map((t, i) => { const f = path.join(folder, `still-${i}.png`); execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', String(t), '-i', path.join(folder, 'suns.mp4'), '-frames:v', '1', f]); return f; });
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...stills.flatMap((f) => ['-i', f]), '-filter_complex', `vstack=inputs=${stills.length}`, path.join(folder, 'sheet.png')], { stdio: 'inherit' });
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(folder, 'suns.mp4'), '-vf', 'fps=1.5,scale=480:-1:flags=area,tile=6x10', '-frames:v', '1', path.join(folder, 'strip.png')], { stdio: 'inherit' });
  for (const f of fs.readdirSync(folder)) if (f.endsWith('.raw')) fs.rmSync(path.join(folder, f));
  console.log(`suns.mp4: ${(fs.statSync(path.join(folder, 'suns.mp4')).size / 1e6).toFixed(1)} MB, ${parts.reduce((a, p) => a + p.secs, 0)} seconds`);
}
(mode === 'part' ? part(Number(process.argv[4]), process.argv[5]) : whole()).catch((e) => { console.error(e); process.exitCode = 1; });
