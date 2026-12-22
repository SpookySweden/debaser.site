/**
 * GAS IS SPENT, as a film: one spiral's hour from above, today beside new. The gas in the site's dots (thicker where there is more), dust in red ones, the
 * suns of its book as they are born, a blast as a ring. Both sides have the same suns: only the gas differs. Nothing here is on the site.
 *   node Temp/GAS/film.cjs <folder>              every picture, raw, and its words (`film-join.cjs` makes the film of it; needs ffmpeg)
 *   node Temp/GAS/film.cjs <folder> looks [patch] [minutes after its first light, by commas]    a few moments as one PNG, new under today
 */
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const ts = require('typescript');
const { kit } = require('./kit.cjs');
const [folder, mode, patchArg, momentsArg] = process.argv.slice(2);
const SIDE = 230, FPS = 30, SECONDS = Number(process.env.SECONDS ?? 20);
const K = kit();
const themes = { exports: {} };
new Function('module', 'exports', 'require', ts.transpileModule(fs.readFileSync(path.join(__dirname, '..', '..', 'app/lib/ui/themes.ts'), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText)(themes, themes.exports, () => ({}));
const ink = (name) => [1, 3, 5].map((k) => parseInt(themes.exports.DYES[name].slice(k, k + 2), 16));
const mix = (a, b, t) => a.map((v, k) => Math.round(v + (b[k] - v) * t));
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((n) => (n + 0.5) / 16);
const GROUND = ink('signalGround');

const g = K.galaxyOf(Number(patchArg ?? 1259));
const { gasShares, DUST_KEEPS } = K.at('cyclical/field');
const { ageOf } = K.F;
const LIT = g.fate.ignite, END = Math.min(g.fate.swallow, 0.85);
const HALF = g.young.radius * 1.12;
const [GAS, DUST, SUN, NEWBORN, FLASH] = [ink('lightBlue'), ink('salmon'), ink('vellum'), ink('white'), ink('daffodil')];
const TONES = [0.16, 0.3, 0.46, 0.64].map((t) => mix(GROUND, GAS, t));
const DUSTS = [0.3, 0.5].map((t) => mix(GROUND, DUST, t));
// (The map as it was young, once: only what is left of it changes.)
// (`NEAR`: a piece of it, so many times closer, round the place where the most crowds are born.)
const NEAR = Number(process.env.NEAR ?? 1);
const crowds = g.book.lines.filter((l) => l.what === 'BORN' && l.crowd >= 120).map((l) => g.suns[l.place]);
const richest = crowds.reduce((b, s) => { const n = crowds.filter((o) => Math.hypot(o.x - s.x, o.z - s.z) < HALF / 3.4).length; return n > b.n ? { n, x: s.x, z: s.z } : b; }, { n: 0, x: 0, z: 0 });
const [CX, CZ, WIDE] = NEAR > 1 ? [richest.x, richest.z, HALF / NEAR] : [0, 0, HALF];
const place = (i, c) => c + ((i + 0.5) / SIDE) * 2 * WIDE - WIDE;
const YOUNG = Array.from({ length: SIDE * SIDE }, (_, n) => { const o = g.young.at(place(n % SIDE, CX), 0, place((n / SIDE) | 0, CZ)); return [o.gas, o.dust]; });
const today = (f) => { const age = f < LIT ? 0 : ageOf((f - LIT) / g.fate.tau); const share = f < LIT ? 1 : gasShares(age < 0.25 ? 'young' : age < 0.6 ? 'burning' : age < 1 ? 'fading' : 'spent', age).gas; return () => ({ gas: share, dust: Math.max(share, DUST_KEEPS) }); };
const fresh = (f) => { const out = { gas: 1, dust: 0 }; return (n) => g.spent.at(place(n % SIDE, CX), place((n / SIDE) | 0, CZ), f, out); };
/** One side at `f`, as red, green, blue. */
function picture(of, f) {
  const px = Buffer.alloc(SIDE * SIDE * 3);
  const put = (x, y, c) => { if (x >= 0 && x < SIDE && y >= 0 && y < SIDE) for (let k = 0; k < 3; k += 1) px[(y * SIDE + x) * 3 + k] = c[k]; };
  const left = of(f);
  for (let n = 0; n < SIDE * SIDE; n += 1) {
    const [gas, dust] = YOUNG[n];
    const [x, y] = [n % SIDE, (n / SIDE) | 0];
    let c = GROUND;
    if (gas > 0.004) {
      const now = left(n);
      const dot = BAYER[((y & 3) << 2) + (x & 3)];
      // (A curve for the eye: a third of an arm's gas is still plain to see.)
      const level = Math.min(TONES.length, Math.floor(Math.sqrt(Math.min(1, gas * now.gas * 1.25)) * (TONES.length + 0.6) + dot - 0.75));
      if (level > 0) c = TONES[level - 1];
      const red = dust * now.dust * 2.2 - dot * 0.9;
      if (red > 0) c = DUSTS[red > 0.35 ? 1 : 0];
    }
    put(x, y, c);
  }
  const s = f * 1200;
  g.suns.forEach((sun, k) => {
    const born = g.book.born[k];
    if (born < 0 || s < born) return;
    const [x, y] = [Math.floor(((sun.x - CX + WIDE) / (2 * WIDE)) * SIDE), Math.floor(((sun.z - CZ + WIDE) / (2 * WIDE)) * SIDE)];
    const dead = g.book.dies[k] < 1200 && g.book.mass[k] >= 500 && s >= g.book.dies[k];
    put(x, y, dead ? mix(GROUND, SUN, 0.3) : s - born < 14 ? NEWBORN : mix(GROUND, SUN, 0.75));
    if (!dead && s - born < 14) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) put(x + dx, y + dy, mix(GROUND, NEWBORN, 0.6));
  });
  for (const line of g.book.lines) {
    const age = s - line.at;
    if (line.what !== 'BLAST' || age < 0 || age > 12) continue;
    const sun = g.suns[line.place];
    const [cx, cy] = [((sun.x - CX + WIDE) / (2 * WIDE)) * SIDE, ((sun.z - CZ + WIDE) / (2 * WIDE)) * SIDE];
    for (let a = 0; a < 40; a += 1) put(Math.floor(cx + (1 + age * 0.7) * Math.cos((a * Math.PI) / 20)), Math.floor(cy + (1 + age * 0.7) * Math.sin((a * Math.PI) / 20)), mix(GROUND, FLASH, 1 - age / 14));
  }
  return px;
}
const words = (f) => { const p = g.purse.at(f); return { gas: p.gas, ash: p.ash, suns: p.suns, embers: p.embers }; };
/** The film's own time: from just before its first light; slower at first, when the most happens. */
const minuteAt = (t) => { const u = t / SECONDS, all = Math.min(Number(process.env.MINUTES ?? 17), (END - LIT) * 60 - 0.3); return -0.5 + (all + 0.5) * (0.45 * u + 0.55 * u * u); };

function png(file, w, h, rgb) {
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y += 1) rgb.copy(raw, y * (w * 3 + 1) + 1, y * w * 3, (y + 1) * w * 3);
  const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let j = 0; j < 8; j += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const chunk = (type, d) => { const b = Buffer.concat([Buffer.from(type), d]); let c = 0xffffffff; for (const q of b) c = crcT[(c ^ q) & 255] ^ (c >>> 8); const [l, e] = [Buffer.alloc(4), Buffer.alloc(4)]; l.writeUInt32BE(d.length); e.writeUInt32BE((c ^ 0xffffffff) >>> 0); return Buffer.concat([l, b, e]); };
  const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 2;
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
}
fs.mkdirSync(folder, { recursive: true });
if (mode === 'looks') {
  const moments = (momentsArg ?? '0.5,2,4,7,14').split(',').map(Number);
  const [k, gap] = [2, 6];
  const [w, h] = [moments.length * (SIDE * k + gap) - gap, 2 * (SIDE * k + gap) - gap];
  const sheet = Buffer.alloc(w * h * 3, 90);
  moments.forEach((m, i) => [today, fresh].forEach((of, j) => {
    const px = picture(of, LIT + m / 60);
    for (let y = 0; y < SIDE * k; y += 1) for (let x = 0; x < SIDE * k; x += 1) px.copy(sheet, ((j * (SIDE * k + gap) + y) * w + i * (SIDE * k + gap) + x) * 3, (((y / k) | 0) * SIDE + ((x / k) | 0)) * 3, (((y / k) | 0) * SIDE + ((x / k) | 0)) * 3 + 3);
  }));
  png(path.join(folder, `looks-${g.patch}-${NEAR}.png`), w, h, sheet);
  console.log(g.kind, 'lit at', (LIT * 60).toFixed(1), moments.map((m) => `${m}: ${(g.purse.seen(LIT + m / 60) * 100).toFixed(0)}%`).join(' '));
} else {
  const out = ['today', 'new'].map((name) => fs.openSync(path.join(folder, `${name}.raw`), 'w'));
  const said = [];
  for (let n = 0; n < SECONDS * FPS; n += 1) {
    const m = minuteAt(n / FPS), f = LIT + m / 60;
    [today, fresh].forEach((of, j) => fs.writeSync(out[j], picture(of, f)));
    said.push([n / FPS, m, words(f)]);
  }
  out.forEach((fd) => fs.closeSync(fd));
  fs.writeFileSync(path.join(folder, 'words.json'), JSON.stringify({ side: SIDE, fps: FPS, seconds: SECONDS, lit: LIT * 60, said }));
  console.log(`${said.length} pictures of ${SIDE} x ${SIDE}`);
}
