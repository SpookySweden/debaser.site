/* THE WHOLE ROAD on the card: the same stills by both drawers, side by side, and how many cells differ. Never on SERVER.
   node Temp/WHOLE-CARD/stills.cjs --file x.whole --out dir [--views 2,1,1/2] [--by both|card|hand] [--size 600x323] [--time 1: on a real card, turning, in ms] [--plant round|apart|late] [--limit 1: cells in a hundred that may be off by over 16] */
'use strict';
const fs = require('node:fs'), path = require('node:path'), zlib = require('node:zlib'), os = require('node:os'), http = require('node:http');
const ROOT = path.join(__dirname, '../..'), SITE = path.join(ROOT, 'app/lib/backdrops/cyclical'), K = require('../TRUE-WEB/kit.cjs'), { site, opt, say } = K;
if (os.hostname().toUpperCase() === 'SERVER') throw Error('no pictures on SERVER');
const [W, H] = opt('size', '600x323').split('x').map(Number), out = opt('out', path.join(__dirname, 'out')), by = opt('by', 'both'), plant = opt('plant', ''), MINUTE = +opt('minute', 24), LIMIT = +opt('limit', 1), BY = Math.max(1, Math.round(1200 / W));
const { bundle: made_, CHROME } = require('./bundle.cjs');
/** A fault put into the card's drawing, which has to be seen. */
const PLANTS = { round: ['whole-card', 'let t = clamp01(x); return t * t', 'let t = clamp01(x); return t'], apart: ['whole-card', '* alone) * sqrt(come)', '* 1.0) * sqrt(come)'], late: ['whole-card', 'select(min(1.0, h.many - f32(i))', 'select(1.0'], straight: ['whole-card', '* 0.5, h.told);\n  let goes', '* 0.5, 0.0);\n  let goes'], rows: ['whole-card', 'if (tight < 1.0) {', 'if (tight < 0.0) {'] };

function png(file, px, w, h, k = BY) {
  const rows = Buffer.alloc((w * k * 3 + 1) * h * k);
  for (let y = 0; y < h * k; y++) for (let x = 0; x < w * k; x++) { const v = px[Math.floor(y / k) * w + Math.floor(x / k)], o = y * (w * k * 3 + 1) + 1 + x * 3; rows[o] = v & 255; rows[o + 1] = (v >>> 8) & 255; rows[o + 2] = (v >>> 16) & 255; }
  const part = (t, d) => { const b = Buffer.concat([Buffer.from(t, 'latin1'), d]), o = Buffer.alloc(8 + b.length); o.writeUInt32BE(d.length, 0); b.copy(o, 4); o.writeUInt32BE(zlib.crc32(b), 4 + b.length); return o; }, head = Buffer.alloc(13);
  head.writeUInt32BE(w * k, 0); head.writeUInt32BE(h * k, 4); head[8] = 8; head[9] = 2;
  fs.writeFileSync(path.join(out, file), Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), part('IHDR', head), part('IDAT', zlib.deflateSync(rows)), part('IEND', Buffer.alloc(0))]));
}
/** A map's picture that is none: dots on a cut as wide as a map, the same ones here and in the page. */
function madeSheet(sheetOf) { const w = 600, h = 323, px = new Uint32Array(w * h); for (let i = 0; i < px.length; i++) { const v = Math.imul(i ^ 0x5bd1e995, 0x85ebca6b) >>> 0; if (v % 9 === 0) px[i] = 0xff000000 | (v >>> 8); } return sheetOf(px, { x: 0, y: 0, per: w }, w, h, 0); }
const PAGE = (code) => `<!doctype html><meta charset="utf-8"><body style="margin:0;background:#000"><canvas id="c"></canvas><script>${code}
${madeSheet}
window.begin = async (force, w, h, onto) => { const t0 = performance.now(), P = load('whole-points'), M = load('whole-matter'), C = load('whole-card'); const table = P.readTable(await (await fetch('/matter')).arrayBuffer()), t1 = performance.now(), matter = M.matterOf(table), t2 = performance.now(); window.card = await C.WholeCard.make(force); const t3 = performance.now(); if (onto) card.onto(document.getElementById('c')); card.size(w, h); card.put(matter); return { read: t1 - t0, matter: t2 - t1, card: t3 - t2, pieces: matter.pieces.length, dots: matter.count }; };
window.sheet = (ask) => (ask.maps > 0 ? { ...ask, sheet: { its: madeSheet(load('whole-paint').sheetOf), off: [0.1, -0.05], faces: ask.faces } } : ask);
window.still = async (ask) => { ask = window.sheet(ask); card.draw(ask, false); const { px, list, room, points } = await card.read(); if (card.lost) throw new Error('the card is gone'); const b = new Uint8Array(px.buffer, px.byteOffset, px.byteLength); let text = ''; for (let n = 0; n < b.length; n += 30000) text += String.fromCharCode(...b.subarray(n, n + 30000)); return { px: btoa(text), list, room, points }; };
/* turning: each picture once the card is done with the one before, so the whole is the card's own time and the page's */
window.turning = async (ask, L, many) => { card.timed = true; const all = [], parts = {}; for (let n = 0; n < many; n++) { const t = performance.now(); card.draw({ ...ask, eye: L(n) }); await card.done(); if (n > 10) { all.push(performance.now() - t); for (const [k, v] of card.took) (parts[k] = parts[k] || []).push(v); } } card.timed = false; const at = (l, q) => l.sort((a, b) => a - b)[Math.floor(l.length * q)]; return { middle: at(all, 0.5), twentieth: at(all, 0.95), parts: Object.fromEntries(Object.entries(parts).map(([k, l]) => [k, +at(l, 0.5).toFixed(2)])) }; };
</script>`;

(async () => {
  fs.mkdirSync(out, { recursive: true });
  const P = site('whole-points'), M = site('whole-matter'), L = site('whole-laws'), G = site('whole-grains'), R = site('rails'), raw = zlib.gunzipSync(fs.readFileSync(opt('file', ''))), table = P.readTable(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length));
  if (!table) throw Error('no such file'); say('read', table.count, 'dots'); const matter = M.matterOf(table), grown = 2 * R.movesAt(table.n, MINUTE / 60); say('matter', matter.pieces.length, 'pieces');
  // The heaviest knot near the body's middle, off its very middle: a place as any other.
  const far = (L.eyeAt([0, 0, 0], 1, 0, 0, W, H)), dots = G.eyeDots(matter, grown, { ...far, far: 0 }); let best = -1, place = [0, 0, 0];
  for (let i = 0; i < matter.count; i++) { const p = [0, 1, 2].map((c) => dots[i * 5 + c]), off = Math.hypot(...p); if (off > 0.12 && off < 0.4 && dots[i * 5 + 3] > best) [best, place] = [dots[i * 5 + 3], p]; } say('the knot', place.map((v) => v.toFixed(3)).join(', '), 'thick', best);
  const aside = opt('place', 'knot') === 'rope' ? [0.045, -0.02, 0.01] : [0, 0, 0]; place = place.map((v, k) => v + aside[k]); console.log(`EVERY STILL HERE: cycle ${table.n}, minute ${MINUTE}:00, turned 0.50, tipped 0.25, the eye 1.29 windows' widths off; the name says how much of a map lies across`);
  const num = (t) => (t.includes('/') ? +t.split('/')[0] / +t.split('/')[1] : +t), VIEWS = opt('views', '3,2,1,1/2,1/4,1/8').split(',').map((t) => [t.replace('/', '-'), num(t)]);
  // (From outside one looks at the body's middle, from within at the knot: one glides into the other.)
  const eye = (wide, turn = 0.5, tip = 0.25) => L.eyeAt(place.map((v) => v * (1 - L.ease((wide - 0.5) / 2))), wide, turn, tip, W, H), askOf = (wide) => ({ grown, eye: eye(wide), w: W, h: H, lit: 1, left: 0.6, ground: [3, 7, 5], fine: +opt('fine', 1), noDots: opt('dots', '1') === '0', layer: +opt('layer', 9), light: +opt('light', 1), maps: +opt('maps', 0), faces: opt('faces', '0') === '1', dark: opt('dark', '0') === '1' ? { at: [[0, 1, 2].map((c) => eye(wide).at[c] + [0.12, 0.03, 0.02][c] * wide)], r: 0.1 * wide, band: 0.06 * wide } : null });
  const made = {}; let red = 0;
  if (by !== 'card') for (const [name, wide] of VIEWS) { const t = performance.now(), got = G.grainPicture(matter, askOf(wide).maps > 0 ? { ...askOf(wide), sheet: { its: madeSheet(site('whole-paint').sheetOf), off: [0.1, -0.05], faces: askOf(wide).faces } } : askOf(wide)); made[name] = got.px; png(`${name}-hand${opt('tag', '')}.png`, got.px, W, H); say(`${name} by hand:`, got.points, 'points,', got.galaxies, 'galaxies,', Math.round(performance.now() - t), 'ms'); }
  if (by === 'hand') return;
  const { chromium } = require('playwright-core'), page1 = PAGE(made_(['whole-points', 'whole-matter', 'whole-card', 'whole-laws', 'whole-paint'], (name, text) => { if (!plant || name !== PLANTS[plant][0]) return text; if (!text.includes(PLANTS[plant][1])) throw Error('the plant no longer fits'); return text.replace(PLANTS[plant][1], () => PLANTS[plant][2]); })), server = http.createServer((q, r) => { if (q.url === '/matter') r.end(raw); else { r.setHeader('content-type', 'text/html'); r.end(page1); } }); await new Promise((done) => server.listen(0, '127.0.0.1', done));
  const time = opt('time', '0') === '1', real = time || opt('real', '0') === '1', browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--ignore-gpu-blocklist', '--no-sandbox', '--mute-audio', ...(real ? ['--enable-gpu'] : ['--enable-unsafe-swiftshader', '--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--enable-features=Vulkan'])] });
  try { const page = await browser.newPage(); page.on('console', (m) => console.log('   page:', m.text().slice(0, 900))); page.on('pageerror', (e) => console.log('   page error:', String(e).slice(0, 400))); await page.goto(`http://127.0.0.1:${server.address().port}/`);
    if (real) say('the card:', await page.evaluate(async () => { const a = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' }); return `${a?.info?.vendor} ${a?.info?.architecture} ${a?.info?.description}`; }));
    say('open', JSON.stringify(await page.evaluate(([f, w, h, o]) => window.begin(f, w, h, o), [!real, W, H, time])));
    for (const [name, wide] of VIEWS) { const t = performance.now(), got = await page.evaluate((a) => window.still(a), askOf(wide)), b = Buffer.from(got.px, 'base64'), px = new Uint32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); png(`${name}-card${opt('tag', '')}.png`, px, W, H); say(`${name} by the card: ${(got.points / 1e6).toFixed(2)} M points asked for, list ${got.list} of ${got.room}, ${Math.round(performance.now() - t)} ms`); if (got.list > got.room) { red++; say('RED  the list is full'); }
      if (made[name]) { let [o1, o16, o48, blank] = [0, 0, 0, 0]; for (let i = 0; i < px.length; i++) { const d = Math.max(...[0, 8, 16].map((s) => Math.abs(((px[i] >>> s) & 255) - ((made[name][i] >>> s) & 255)))); o1 += d > 0; o16 += d > 16; o48 += d > 48; blank += (px[i] & 0xffffff) === 0x050703; } const per = (v) => ((100 * v) / px.length).toFixed(3), ok = (100 * o16) / px.length <= LIMIT && blank < px.length; red += !ok; say(`${ok ? 'ok  ' : 'RED '} ${name}: of a hundred cells ${per(o1)} differ at all, ${per(o16)} by over 16, ${per(o48)} by over 48; bare ${per(blank)}`);
        const two = new Uint32Array((W * 2 + 8) * H).fill(0xff888888); for (let y = 0; y < H; y++) { two.set(made[name].subarray(y * W, (y + 1) * W), y * (W * 2 + 8)); two.set(px.subarray(y * W, (y + 1) * W), y * (W * 2 + 8) + W + 8); } png(`${name}-beside${opt('tag', '')}.png`, two, W * 2 + 8, H, 1); }
      if (time) say(name, 'turning', JSON.stringify(await page.evaluate(async ([a, eyes]) => window.turning(a, (n) => eyes[n], eyes.length), [askOf(wide), Array.from({ length: 120 }, (_, n) => eye(wide, 0.5 + n * 0.01))]))); }
  } finally { await browser.close(); server.close(); }
  if (plant) { say(red ? `ok   the fault '${plant}' was seen` : `FAIL the fault '${plant}' was NOT seen`); process.exit(red ? 0 : 1); }
  process.exit(red ? 1 : 0);
})().catch((e) => { console.log('FAIL', e.stack?.slice(0, 900)); process.exit(1); });
