/*
 * ONE GRID FOR EVERYBODY (`darkmatter.ts` LADDER) against each page's own, as today: is the web as thick, as full and as bright; does a picture take longer; and what is seen where the grid goes from one rung to the next.
 *   node Temp/black-holes/one-grid.cjs look <universe:share:minutes>             a page that came 20 s before, with and without: specks lit, light, light by squares; beside it what two pages of today differ by; time a picture
 *   node Temp/black-holes/one-grid.cjs rung <universe:share from:minutes>        the next rung after that share: how many cells change in each picture about it, against the pictures before
 *   node Temp/black-holes/one-grid.cjs film <out.mp4> <universe:share from:minutes>   that rung filmed, the common grid above, today's page below; and two stills beside each other
 */
'use strict';
const { spawn } = require('node:child_process'), L = require('../THE-VIEW/load.cjs'), [w, h] = [600, 323], args = process.argv.slice(2), what = args[0];
const [N, F, MIN] = args[what === 'film' ? 2 : 1].split(':').map(Number), FPS = 60, AROUND = [-3, 5];
const lum = (p) => 3 * (p & 255) + 6 * ((p >>> 8) & 255) + ((p >>> 16) & 255);
/** A page with the common grid or its own, opened at share `f`: `go(ms)`, its picture so long after. One view for all. */
function page(one, f, view) {
  const own = L.engine(), D = own.lib('cyclical/darkmatter.ts'), E = own.V.surveyEngine, ground = own.lib('theme.ts').themeGround('signal', true);
  D.LADDER.on = one; own.lib('cyclical/deepfield.ts').DEEP.from = Infinity; if (process.env.TRUE_MAP === '1') { const M = own.lib('cyclical/true-map.ts'); M.TRUE_MAP.on = true; if (!M.putTable(require('../TRUE-WEB/make.cjs').open(require('node:fs').readFileSync(require('node:path').join(__dirname, `../../public/truemap/${N}.tmap`))))) throw new Error('no table'); }
  const env = { w, h, pointer: null, solids: [], random: L.random(7), ground }, values = own.values({ minutes: MIN }), px = new Uint32Array(w * h), T = own.moment(N, f, MIN);
  own.clock.now = T; const state = E.init(env, values), z = 1 / own.spreadAt(view);
  return { own, D, ground, go: (ms) => { const { root } = state.cosmos; root.cam = { x: 0.5, y: 0.25, z, lift: 0 }; root.camTo = { ...root.cam }; root.glide = null; root.roamed = true; own.clock.now = T + ms; E.step(state, values, env); px.fill(0); const t0 = process.hrtime.bigint(); E.render(state, values, px, own.palette, env); return { px, ms: Number(process.hrtime.bigint() - t0) / 1e6, grid: D.DREW.keeps, shown: D.DREW.grid, specks: D.DREW.specks }; } };
}
/** The share of the cycle at which the spread reaches the next rung after `F`. */
function nextRung() { const own = L.engine(), { onLadder } = own.lib('cyclical/darkmatter.ts'), rung = (f) => onLadder(own.spreadAt(f)), at = rung(F); let f = F; while (Math.abs(rung(f) - at) < 1e-6) { f += 1e-5; if (f > 0.95) throw new Error('no rung'); } return f; }
const mid = (v) => [...v].sort((a, b) => a - b)[v.length >> 1];
if (what === 'look') {
  const long = 20, run = (one, before) => { const p = page(one, F - before / (MIN * 60), F), took = []; let last = null; for (let k = Math.round(before * FPS); k >= 0; k -= 1) { const r = p.go(before * 1000 - (k * 1000) / FPS); if (k < 400) took.push(r.ms); if (k === 0) last = { ...r, px: r.px.slice() }; } return { ...last, took: mid(took), worst: [...took].sort((a, b) => a - b)[Math.floor(took.length * 0.95)] }; };
  const one = run(true, long), today = run(false, long), other = run(false, long * 3);
  const count = (r) => { let [n, light] = [0, 0]; for (const p of r.px) { const v = lum(p); if (v > 60) { n += 1; light += v; } } return [n, light]; }, [a, b, c] = [one, today, other].map(count);
  const squares = (p, q) => { let [sum, off] = [0, 0]; for (let y = 0; y + 8 <= h; y += 8) for (let x = 0; x + 8 <= w; x += 8) { let [u, v] = [0, 0]; for (let j = 0; j < 8; j += 1) for (let i = 0; i < 8; i += 1) { u += lum(p[(y + j) * w + x + i]); v += lum(q[(y + j) * w + x + i]); } sum += u; off += Math.abs(u - v); } return ((100 * off) / sum).toFixed(1); };
  const pc = (x, y) => `${(100 * (x / y - 1)).toFixed(2)} in 100`;
  console.log(`LOOK ${args[1]}: grid ${one.grid} (today's page ${today.grid}, one that came 40 s sooner ${other.grid}); specks ${one.specks} to ${today.specks} (${pc(one.specks, today.specks)}; today's two: ${pc(other.specks, today.specks)}); lit cells ${pc(a[0], b[0])} (today's two ${pc(c[0], b[0])}); light ${pc(a[1], b[1])} (today's two ${pc(c[1], b[1])}); light by squares of 8 ${squares(today.px, one.px)} in 100 off (today's two ${squares(today.px, other.px)}); a picture ${one.took.toFixed(2)} ms, one in twenty over ${one.worst.toFixed(2)} (today ${today.took.toFixed(2)}, ${today.worst.toFixed(2)})`);
} else if (what === 'rung') {
  const at = nextRung(), lead = 12, sides = [true, false].map((one) => page(one, at - lead / (MIN * 60), at)), was = [null, null], rows = [[], []];
  for (let k = 0; k < (lead + 8) * FPS; k += 1) sides.forEach((p, s) => { const { px, grid, ms } = p.go((k * 1000) / FPS); if (was[s]) { let n = 0; for (let i = 0; i < px.length; i += 1) if (px[i] !== was[s][i]) n += 1; rows[s].push([k / FPS - lead, n, grid, ms]); } was[s] = px.slice(); });
  for (const [s, name] of [[0, 'one grid'], [1, "today's"]]) {
    const before = rows[s].filter(([t]) => t > -8 && t < -1).map((r) => r[1]), after = rows[s].filter(([t]) => t >= -0.5 && t < 6).map((r) => r[1]), high = (v) => Math.max(...v), slow = (from, to) => Math.max(...rows[s].filter(([t]) => t >= from && t < to).map((r) => r[3])).toFixed(1);
    const secs = Array.from({ length: 14 }, (_, q) => q - 6).map((q) => `${q}s ${mid(rows[s].filter(([t]) => t >= q && t < q + 1).map((r) => r[1]))}`).join(', ');
    console.log(`RUNG of ${N} at ${at.toFixed(5)}, CYCLE ${MIN}, ${name}: grids ${[...new Set(rows[s].map((r) => r[2]))].join(' to ')}; cells changed from one picture to the next, before: middle ${mid(before)}, most ${high(before)}; about the rung: middle ${mid(after)}, most ${high(after)}; slowest picture before ${slow(-8, -1)} ms, about it ${slow(-0.5, 6)}; by seconds: ${secs}`);
  }
} else if (what === 'change') {
  // (The page with the common grid as it goes to the next rung; and a page of today as it changes its own, at an eighth: the same stir?) And a strip of both: the same piece of the web, every fifth of a second.
  const at = nextRung(), out = args[2], [cw, ch, cx, cy, B] = [150, 96, 260, 110, 2], shots = 8, strip = new Uint32Array((cw * B + 6) * shots * ((ch * B + 10) * 2)).fill(0xffffffff), wide = (cw * B + 6) * shots;
  [[true, 12], [false, MIN === 10 ? 75 : 420]].forEach(([one, lead], row) => {
    const p = page(one, at - lead / (MIN * 60), at), long = MIN === 10 ? 1.2 : 7.2, counts = []; let was = null, first = null, old = null, from = -1;
    for (let k = 0; k < (lead + 60) * FPS && (from < 0 || k < from + (long + 3) * FPS); k += 1) {
      const r = p.go((k * 1000) / FPS); first ??= r.shown; if (from < 0 && r.shown !== first) from = k;
      let n = 0; if (was) for (let i = 0; i < r.px.length; i += 1) if (r.px[i] !== was[i]) n += 1; counts.push(n); was = r.px.slice(); old = r.shown;
      for (let q = 0; q < shots; q += 1) if (from >= 0 && k === from + Math.round((q * long * FPS) / (shots - 1))) for (let y = 0; y < ch * B; y += 1) for (let x = 0; x < cw * B; x += 1) strip[(row * (ch * B + 10) + y) * wide + q * (cw * B + 6) + x] = r.px[(cy + (y >> 1)) * w + cx + (x >> 1)] || p.ground;
    }
    if (from < 0) { console.log(`CHANGE ${one ? 'one grid' : "today's"}: none seen in ${lead + 60} s`); return; }
    const part = (a, b) => mid(counts.slice(Math.max(1, from + Math.round(a * FPS)), from + Math.round(b * FPS)));
    console.log(`CHANGE of ${N}, CYCLE ${MIN}, ${one ? 'the common grid, a rung' : "today's page, its own eighth"}: ${first} to ${old}; cells changed in a picture: ${part(-5, -0.1)} before, ${part(0, long)} while it goes over (${long} s), ${part(long + 0.2, long + 3)} after`);
  });
  require('node:fs').mkdirSync(require('node:path').dirname(out), { recursive: true }); L.png(out, strip, wide, (ch * B + 10) * 2, 1);
} else if (process.env.SIDE !== undefined) {
  const at = nextRung(), lead = 8, p = page(process.env.SIDE === 'one', at - lead / (MIN * 60), at);
  (async () => { for (let k = 0; k < (lead + AROUND[1]) * FPS; k += 1) { const { px } = p.go((k * 1000) / FPS); if (k < (lead + AROUND[0]) * FPS) continue; const out = Buffer.alloc(w * h * 4), cells = new Uint32Array(out.buffer, out.byteOffset, w * h); for (let i = 0; i < px.length; i += 1) cells[i] = px[i] || p.ground; if (!process.stdout.write(out)) await new Promise((done) => process.stdout.once('drain', done)); } })();
} else {
  const OUT = args[1], BY = 2, GAP = 10, [wide, tall] = [w * BY, (h * BY) * 2 + GAP], frame = new Uint32Array(wide * tall), total = (AROUND[1] - AROUND[0]) * FPS;
  const sides = ['one', 'today'].map((side) => { const child = spawn(process.execPath, [__filename, ...args], { env: { ...process.env, SIDE: side }, stdio: ['ignore', 'pipe', 'inherit'] }), it = child.stdout[Symbol.asyncIterator](); let left = Buffer.alloc(0); return async () => { const parts = [left]; let n = left.length; while (n < w * h * 4) { const { value, done } = await it.next(); if (done) throw new Error(`${side}: the pictures ended early`); parts.push(value); n += value.length; } const all = Buffer.concat(parts); left = all.subarray(w * h * 4); return new Uint32Array(all.buffer.slice(all.byteOffset, all.byteOffset + w * h * 4)); }; });
  require('node:fs').mkdirSync(require('node:path').dirname(OUT), { recursive: true });
  const film = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${wide}x${tall}`, '-r', String(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', OUT], { stdio: ['pipe', 'inherit', 'inherit'] });
  film.on('exit', (code) => process.exit(code));
  (async () => {
    for (let k = 0; k < total; k += 1) {
      const both = await Promise.all(sides.map((next) => next())); frame.fill(0xffffffff);
      both.forEach((px, n) => { const y0 = n * (h * BY + GAP); for (let y = 0; y < h * BY; y += 1) for (let x = 0; x < wide; x += 1) frame[(y0 + y) * wide + x] = px[(y >> 1) * w + (x >> 1)]; });
      if (k === FPS || k === total - FPS) L.png(`${OUT.replace(/\.mp4$/, '')}-${k === FPS ? 'before' : 'after'}.png`, frame, wide, tall, 1);
      if (!film.stdin.write(Buffer.from(frame.slice().buffer))) await new Promise((done) => film.stdin.once('drain', done));
    }
    film.stdin.end();
  })();
}
