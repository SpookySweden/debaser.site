/*
 * The films and the stills for Luke, from the engine (not the page). Everything it needs is in this folder; ffmpeg on the path.
 *   node Temp/hole-far/film.cjs film brown|black      (black: TALL=136, to stay under 25 MB) TODAY | ALL OF IT | HALF | A QUARTER, side by side: from the nearest sun to the heart and back, 25 s
 *   node Temp/hole-far/film.cjs stills                four stills from the nearest suns, BEFORE beside NEW, on both pages
 * TODAY goes by its own ways: the TO THE HEART key in (its wheel cannot get there), its wheel out.
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn, execFileSync } = require('node:child_process');
const K = require('./kit.cjs');
const OUT = path.join(K.ROOT, 'docs/lanes/hole-is-far');
const FONT = 'fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf';
const [FPS, SECS, PX, W, H] = [10, 25, 2, 200, Number(process.env.TALL ?? 152)];
const REELS = [{ name: 'TODAY', on: false, way: 1 }, { name: 'ALL OF IT', on: true, way: 1 }, { name: 'HALF', on: true, way: 0.5 }, { name: 'A QUARTER', on: true, way: 0.25 }];
const GALAXY = { kind: 'spiral', nth: Number(process.env.NTH ?? 3), hour: 20, w: W, h: H };
const [mode, a, b, c] = process.argv.slice(2);

/** One reel: raw pictures and what the corner says, second by second. */
function reel(n, ground, folder) {
  const { on, way } = REELS[n];
  const L = K.open({ on, way });
  const p = K.into(L, { ...GALAXY, ground });
  const sun = K.nearest(p)[0].k;
  K.stand(p, sun, { aside: 0.2, rise: 0.08 });
  for (let k = 0; k < 30; k += 1) { p.step(); p.draw(); }
  const said = [];
  const out = fs.openSync(path.join(folder, `${n}.raw`), 'w');
  const buf = Buffer.alloc(W * H * 3);
  // 2.5 s still, 10.5 s in, 2.5 s there, 9.5 s out.
  const rolls = on ? Math.round(87 * way) : 0;
  const [from, till, back, end] = [2.5, 13, 15.5, 24.5];
  let [done, undone] = [0, 0];
  let outRolls = rolls;
  for (let f = 0; f < FPS * SECS; f += 1) {
    const t = f / FPS;
    for (let s = 0; s < 60 / FPS; s += 1) {
      const u = t + s / 60;
      // (The view beside a sun turns slowly by itself: he points at the heart as he begins to roll.)
      if (done === 0) { const at = K.heartCell(p); p.env.pointer = { x: Math.round(at.x), y: Math.round(at.y), down: false }; }
      if (on) while (done < rolls && u >= from + ((till - from) * (done + 1)) / rolls) { p.act('wheel-in'); done += 1; }
      else if (done === 0 && u >= from) { L.of('starfieldplus/sim').goToHeart(p.sky, sun, p.gv()); p.sky.visit.seconds = till - from; done = 1; }
      // (Today's wheel out: as many of its own rolls as bring it as far off as the nearest sun is.)
      if (u >= back) {
        if (!on && outRolls === 0) outRolls = 1;
        if (on) while (undone < rolls && u >= back + ((end - back) * (undone + 1)) / rolls) { p.act('wheel-out'); undone += 1; }
        else if (p.off() < 236 && u >= back + undone * 0.35) { p.act('wheel-out'); undone += 1; }
      }
      p.step();
    }
    const px = p.draw();
    for (let i = 0; i < px.length; i += 1) { const v = px[i] || p.env.ground; buf[i * 3] = v & 255; buf[i * 3 + 1] = (v >>> 8) & 255; buf[i * 3 + 2] = (v >>> 16) & 255; }
    fs.writeSync(out, buf);
    const words = (p.said() ?? '').split(' · ')[0];
    said.push([t, words, on ? (t < from ? 0 : t < back ? done : rolls - undone) : -1]);
  }
  fs.closeSync(out);
  fs.writeFileSync(path.join(folder, `${n}.json`), JSON.stringify(said));
}
const text = (words, size, x, y, when) => `drawtext=text='${words}':${FONT}:fontsize=${size}:fontcolor=white:box=1:boxcolor=black@0.8:boxborderw=8:x=${x}:y=${y}${when ? `:enable='gte(t,${when[0].toFixed(3)})*lt(t,${when[1].toFixed(3)})'` : ''}`;
/** Its words: a new line whenever they change. */
const lines = (said, at, make) => { const out = []; for (let i = 0; i < said.length; ) { let j = i; while (j < said.length && said[j][at] === said[i][at]) j += 1; out.push([make(said[i][at]), said[i][0] - 0.001, (said[j]?.[0] ?? SECS + 1) - 0.001]); i = j; } return out; };

async function film(ground) {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'hole-far-film-'));
  await Promise.all(REELS.map((_, n) => new Promise((ok, no) => spawn(process.execPath, [__filename, 'reel', String(n), ground, folder], { stdio: 'inherit' }).on('close', (code) => (code === 0 ? ok() : no(new Error('reel ' + n)))))));
  const tall = 42;
  const parts = REELS.map(({ name }, n) => {
    const said = JSON.parse(fs.readFileSync(path.join(folder, `${n}.json`), 'utf8'));
    const of = [
      text(name, 32, '(w-tw)/2', 14),
      ...lines(said, 1, (s) => s.replace(' TO THE HEART', '').replace(' FROM THE HEART', '').replace(/'/g, '')).map(([s, from, to]) => text(s || ' ', 34, '(w-tw)/2', `h-${tall + 54}`, [from, to])),
      ...(n === 0 ? [text('KEY IN, WHEEL OUT', 22, '(w-tw)/2', `h-${tall + 4}`)] : lines(said, 2, (s) => `ROLL ${s}`).map(([s, from, to]) => text(s, 26, '(w-tw)/2', `h-${tall + 8}`, [from, to]))),
    ];
    return `[${n}:v]scale=${W * PX}:${H * PX}:flags=neighbor,${of.join(',')}[v${n}]`;
  });
  const graph = `${parts.join(';\n')};\n${REELS.map((_, n) => `[v${n}]`).join('')}xstack=inputs=4:layout=0_0|w0+8_0|0_h0+8|w0+8_h0+8:fill=white[out]`;
  fs.writeFileSync(path.join(folder, 'graph.txt'), graph);
  const file = path.join(OUT, `film-${ground}.mp4`);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...REELS.flatMap((_, n) => ['-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${W}x${H}`, '-r', String(FPS), '-i', path.join(folder, `${n}.raw`)]), '-filter_complex_script', path.join(folder, 'graph.txt'), '-map', '[out]', '-c:v', 'libx264', '-preset', 'slow', '-crf', process.env.CRF ?? '16', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', file], { stdio: 'inherit' });
  fs.rmSync(folder, { recursive: true, force: true });
  console.log(file, (fs.statSync(file).size / 1e6).toFixed(1), 'MB');
}

/** Four stills: three galaxies' nearest sun, whole system in view, and a world's sky there. */
async function stills() {
  const sharp = require('sharp');
  const places = [{ kind: 'spiral', nth: 3, ground: 'brown' }, { kind: 'giant', nth: 3, ground: 'brown' }, { kind: 'spiral', nth: 3, ground: 'black' }, { kind: 'giant', nth: 3, ground: 'black' }];
  const trees = [K.open({ on: false }), K.open({ on: true })];
  for (const [n, place] of places.entries()) {
    const shots = trees.map((L) => { const p = K.into(L, { ...place, hour: 20, w: 400, h: 300 }); K.stand(p, K.nearest(p)[0].k, { aside: 0.2, rise: 0.08 }); for (let k = 0; k < 40; k += 1) { p.step(); p.draw(); } return { p, words: p.said().split(' · ')[0] }; });
    const tmp = path.join(os.tmpdir(), `hole-far-still-${process.pid}.png`);
    K.png(tmp, shots[0].p, shots.map((s) => s.p.px), 3);
    const label = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="2412" height="900" font-family="DejaVu Sans Mono" font-weight="bold" fill="#fff">${shots.map((s, i) => `<rect x="${i * 1212 + 24}" y="24" width="250" height="70" fill="#000" opacity=".8"/><text x="${i * 1212 + 44}" y="76" font-size="50">${i ? 'NEW' : 'BEFORE'}</text><rect x="${i * 1212 + 24}" y="806" width="920" height="70" fill="#000" opacity=".8"/><text x="${i * 1212 + 44}" y="856" font-size="42">${s.words}</text>`).join('')}</svg>`);
    await sharp(tmp).composite([{ input: label }]).png({ palette: true }).toFile(path.join(OUT, `still-${n + 1}-${place.kind}-${place.ground}.png`));
    fs.rmSync(tmp);
  }
}
if (mode === 'reel') reel(Number(a), b, c);
else (mode === 'film' ? film(a ?? 'brown') : stills()).catch((e) => { console.error(e); process.exitCode = 1; });
