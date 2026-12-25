// The small ball beside the card's: node Temp/world-afar/beside.cjs [--sizes 40,20,10,5,2.5] [--views 0:0,75:0,...] [--name x]   PLANT='from|||to' puts a change into afar.ts.
// Three for each size: the card's ball drawn 160 cells wide to one side and MADE SMALL BY PLAIN COUNTING (each cell takes the ink most of the cells it covers have, and the mean colour of those) · afar.ts · the card's own at that size (only at 40).
const fs = require('node:fs'), path = require('node:path'), L = require('./lib.cjs'), { stage } = require('../round-ground/stage.cjs'), { W, C, OUT } = L;
const args = process.argv.slice(2), opt = (n, d) => { const k = args.indexOf(`--${n}`); return k < 0 ? d : args[k + 1]; }, BIG = 160, SIDE = 340;
const TELL = ['paper.ts', '/*LAST*/', 'oC = vec4((ink + 1.0) / 255.0, float(light + 1) / 255.0, sea ? 1.0 : 0.0, 1);'];
/** What the card draws of each view, kept: colours and inks. `r`: cells of radius; `side`: of the picture. */
async function cards(views, sizes, plants = []) { // sizes: [cells drawn, picture's side, as seen from where the ball is so many cells: the same distance, a finer lens]
  const out = Object.fromEntries(views.map((v) => [v.name, {}])); // (Four browsers side by side: each size, its colours and its inks.)
  await Promise.all(sizes.flatMap(([r, side, asked]) => [false, true].map(async (tell) => {
    const S = await stage({ w: side, h: side, look: views[0].H.look, plants: [...(tell ? [[TELL[0], TELL[1], TELL[2]]] : []), ...plants] }); await S.all([0, 1, 2, 3, 4, 5].map((f) => `0/${f}/0/0`));
    for (const v of views) for (const as of asked ?? [r]) { await S.look(v.H.look); const from = Math.max(as, 14), far = L.eyeOver(v.p, from, side, side), got = await S.picture({ ...far.eye, cell: (L.CELL * from) / r } /* (the card sees 200,000 km far; from there on a ball shows its half) */, { whole: true }), o = (out[v.name][asked ? `as${as}` : r] ??= { side }); o[tell ? 'ink' : 'px'] = got.px; o.levels = got.told.levels; if (got.told.error) console.log('card error', got.told.error); }
    if (S.wrong.length) console.log(S.wrong.slice(0, 3).join('\n')); await S.close();
  })));
  return out;
}
/** Made small by plain counting: `big` (BIG cells to a side of its middle) to a ball of r cells in a picture `side` wide. Gives colours and inks (0: sky). */
function counted(big, r, side) {
  const px = new Uint8Array(side * side * 3), ink = new Uint8Array(side * side), light = new Uint8Array(side * side), k = BIG / r, n = big.side;
  for (let y = 0; y < side; y += 1) for (let x = 0; x < side; x += 1) {
    const by = new Map(), at = (v) => Math.round((v - side / 2) * k + n / 2); let all = 0;
    for (let b = Math.max(0, at(y)); b < Math.min(n, at(y + 1)); b += 1) for (let a = Math.max(0, at(x)); a < Math.min(n, at(x + 1)); a += 1) { const o = (b * n + a) * 3, i = big.ink[o]; all += 1; if (i === 0) continue; const e = by.get(i) ?? { n: 0, c: [0, 0, 0], l: [0, 0, 0, 0] }; e.n += 1; e.l[big.ink[o + 1]] += 1; for (let c = 0; c < 3; c += 1) e.c[c] += big.px[o + c]; by.set(i, e); }
    let land = 0; for (const e of by.values()) land += e.n; if (all === 0 || land * 2 < all) continue; let best = null, is = 0; for (const [i, e] of by) if (best === null || e.n > best.n) { best = e; is = i; }
    const o = y * side + x; ink[o] = is; light[o] = best.l.indexOf(Math.max(...best.l)); for (let c = 0; c < 3; c += 1) px[o * 3 + c] = Math.round(best.c[c] / best.n);
  } return { px, ink, light, side };
}
/** How many of a hundred cells of the disc are unlike, the rim aside (cells nearer than `rim` to it): by colour over 24 of 255, by ink, by family; `near`: only those that have no like cell beside them either (an edge that lies a cell off). `inks`: afar's, told by its own drawing. */
function unlike(a, b, r, rim = 2) {
  const n = a.side, F = (i) => (i - 1) >> 2; let all = 0, colour = 0, ink = 0, family = 0, inkFar = 0, familyFar = 0;
  for (let y = 0; y < n; y += 1) for (let x = 0; x < n; x += 1) { if (Math.hypot(x + 0.5 - n / 2, y + 0.5 - n / 2) > r - rim) continue; const o = y * n + x; all += 1; if (Math.max(...[0, 1, 2].map((c) => Math.abs(a.px[o * 3 + c] - b.px[o * 3 + c]))) > 24) colour += 1;
    if (a.ink[o] !== b.ink[o]) { ink += 1; const near = (f) => { for (let v = -1; v <= 1; v += 1) for (let u = -1; u <= 1; u += 1) if (f(a.ink[o]) === f(b.ink[o + v * n + u])) for (let v2 = -1; v2 <= 1; v2 += 1) for (let u2 = -1; u2 <= 1; u2 += 1) if (f(b.ink[o]) === f(a.ink[o + v2 * n + u2])) return true; return false; }; if (!near((i) => i)) inkFar += 1; if (F(a.ink[o]) !== F(b.ink[o])) { family += 1; if (!near(F)) familyFar += 1; } } }
  if (args.includes('--why')) { const why = {}; for (let o = 0; o < n * n; o += 1) if (a.ink[o] !== b.ink[o] && Math.hypot((o % n) + 0.5 - n / 2, ((o / n) | 0) + 0.5 - n / 2) <= r - rim) { const w = `${C.PAPER[a.ink[o] - 1] ?? 'sky'}>${C.PAPER[b.ink[o] - 1] ?? 'sky'}`; why[w] = (why[w] ?? 0) + 1; } console.log('     ', Object.entries(why).sort((p, q) => q[1] - p[1]).slice(0, 9).map(([w, c]) => `${w} ${(100 * c / all).toFixed(1)}`).join('  ')); }
  const h = (v) => +(100 * v / all).toFixed(1); return { colour: h(colour), ink: h(ink), family: h(family), inkFar: h(inkFar), familyFar: h(familyFar) };
}
/** afar.ts for a view: its colours, and its inks by a table of light that tells them. */
function small(A, tiny, v, r, side) {
  const { away, eye } = L.eyeOver(v.p, r, side, side), d = L.discOf({ away, eye }, r, v.H.look.sun), cells = new Uint32Array(side * side); A.drawAfar(cells, side, side, tiny, v.H.look, d);
  // (The same drawing once more, its inks and lights told as numbers: lib.cjs, `TELLS`.)
  const tell = new Uint32Array(side * side); A.tell(tell, side, side, tiny, v.H.look, d); const t = L.rgb(tell);
  return { px: L.rgb(cells), ink: Uint8Array.from({ length: side * side }, (_, k) => t[k * 3]), light: Uint8Array.from({ length: side * side }, (_, k) => t[k * 3 + 1]), side };
}
const viewsOf = (text) => text.split(',').map((t) => { const [side, tip, az = 330, high = 38] = t.split(':').map(Number), p = L.placeAt(side, tip); return { name: t, p, H: L.hour(p, { yaw: 0, az, high }) }; });
module.exports = { cards, counted, unlike, small, viewsOf, BIG, SIDE };
if (require.main === module) (async () => {
  const sizes = opt('sizes', '40,20,10,5,2.5').split(',').map(Number), views = viewsOf(opt('views', '0:0,90:0,180:20,270:-30')), name = opt('name', '1-small'), A = L.afar(process.env.PLANT ? process.env.PLANT.split('&&&').map((p) => p.split('|||')) : []), t0 = performance.now(), tiny = A.smallSheet(L.faces()); console.log('the small sheet made in', Math.round(performance.now() - t0), 'ms;', tiny.length, 'samples;', L.zlib.gzipSync(Buffer.from(tiny.buffer), { level: 9 }).length, 'bytes packed as it lies');
  const kept = path.join(OUT, `cards-${opt('views', 'four').replaceAll(':', '_')}.json`); let card; if (fs.existsSync(kept) && !args.includes('--anew')) { card = JSON.parse(fs.readFileSync(kept), (k, v) => (v && v.b64 ? new Uint8Array(Buffer.from(v.b64, 'base64')) : v)); } else { card = await cards(views, [[BIG, SIDE, sizes], [40, 88]]); fs.writeFileSync(kept, JSON.stringify(card, (k, v) => (v instanceof Uint8Array ? { b64: Buffer.from(v).toString('base64') } : v))); }
  const rows = [], sum = {};
  for (const v of views) { const row = []; for (const r of sizes) { const side = 2 * Math.ceil(r + 3), k = Math.max(2, Math.round(200 / side)), a = counted(card[v.name][`as${r}`], r, side), b = small(A, tiny, v, r, side); row.push({ ...a, w: side, h: side, k }, { ...b, w: side, h: side, k }); const u = unlike(a, b, r, r > 9 ? 2 : 1); console.log(v.name.padEnd(12), String(r).padStart(4), 'cells, against the card counted small, of 100 unlike:', JSON.stringify(u)); if (r === 40) { const c = card[v.name][40], off = (c.side - side) / 2, cut = (p, m) => { const o = new Uint8Array(side * side * m); for (let y = 0; y < side; y += 1) for (let x = 0; x < side; x += 1) for (let q = 0; q < m; q += 1) o[(y * side + x) * m + q] = p[((y + off) * c.side + x + off) * 3 + q]; return o; }, own = { px: cut(c.px, 3), ink: cut(c.ink, 1), side }; row.splice(1, 0, { ...own, w: side, h: side, k }); console.log(' '.repeat(12), '  the card itself at 40 against its own ball counted small:', JSON.stringify(unlike(a, own, r)), '; afar.ts against the card itself:', JSON.stringify(unlike(b, own, r)), 'levels', JSON.stringify(c.levels)); } } rows.push(row); }
  console.log(name, L.sheet(rows, path.join(OUT, `${name}.png`)).join(' x '));
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
