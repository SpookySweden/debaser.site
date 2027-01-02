/*
 * THE LOOK OF A CLOUD YOU GO INTO, six faults of 2026-12-25 seen on four clouds (docs/lanes/nebula-near/FEEDBACK.md, 22:22Z), each by the site's own code: from afar too soft; a dark red heart grey; a corner for want of fine dots; an eye round a star in bright haze; pale specks; flat rings.
 *   node Temp/check-omega-nebula-four.cjs [--plant soft|gone|cut|grey|anew|again|before|eye|specks|rings]     each plant must turn it red
 */
const { ROOT, loader, cloudOf, inksOf, norm } = require('./nebula-near/cloud.cjs');
const plant = process.argv.includes('--plant') ? process.argv[process.argv.indexOf('--plant') + 1] : null;
const K = 'starfieldplus/nebula/kept.ts', PLANTS = {
  soft: [[K, 'if (!(right - left > 0.05', 'if (right > -9 || !(right - left > 0.05']],
  gone: [[K, 'const far = Math.max(DEPTHS_WITHIN, middle);', 'const far = DEPTHS_WITHIN;']],
  grey: [[K, 'k === 0 ? REDS_BACK : 3', '3'], [K, 'n >= 0 && short > 1e-3;', 'n >= 9;']],
  anew: [['starfieldplus/nebula/live.ts', 'nth === 0 ? STAGES.rests : STAGES.wants', 'STAGES.wants * (nth + 0.4)']],
  again: [['starfieldplus/nebula/live.ts', 'const isMade = (p: Ahead): boolean => {', 'const isMade = (p: Ahead): boolean => { if (p.x < 99) return false;'], ['starfieldplus/nebula/live.ts', '|| holds(p, nth === 0 ? STAGES.rests : STAGES.wants)', '']],
  before: [['starfieldplus/nebula/live.ts', 's === undefined ? by : Math.min(by, 0.8 * doesHold(s));', 'void s, by;'], ['starfieldplus/nebula/live.ts', 'return s !== undefined && doesHold(s) < STAGES.vain;', 'return s === null;']],
  eye: [['starfieldplus/bloom.ts', 'if (haze !== null && lifts && isHaze', 'if (haze === null && lifts && isHaze']],
  cut: [],
  specks: [['starfieldplus/nebula/air.ts', 'light: [26, 40] };', 'light: [26, 130] };']],
  rings: [[K, ': [INK_INSIDE.even, INK.clear', ': [INK.even, INK.clear'], [K, 'const STEEP_IS = INK.steep * cells;', 'const STEEP_IS = INK.steep;']],
};
if (plant !== null && !(plant in PLANTS)) throw new Error(`no plant ${plant}`);
const L = loader(ROOT, plant === null ? [] : PLANTS[plant]), KP = L.of(K), V = L.of('starfieldplus/nebula/volume.ts'), A = L.of('starfieldplus/nebula/air.ts'), B = L.of('starfieldplus/bloom.ts');
const { v, on } = cloudOf(L), inks = inksOf(L), [W, H] = [600, 323], focal = 0.9 * H, law = { near: true, inside: true, cell: 1 / focal }, lines = [];
const eyeAt = (way, off) => { const at = norm(way).map((q) => q * off), f = at.map((q) => -q / off), r = norm([f[2], 0, -f[0]]); return { x: at[0], y: at[1], z: at[2], fx: f[0], fy: f[1], fz: f[2], rx: r[0], ry: r[1], rz: r[2], ux: f[1] * r[2] - f[2] * r[1], uy: f[2] * r[0] - f[0] * r[2], uz: f[0] * r[1] - f[1] * r[0], focal }; };
const WAY = [0, 0.62, 0.78], [across, up] = [W / 2 / focal, H / 2 / focal];
/** What the page asks for from there: the screen's frame with its spare, so many dots across, cut to the cloud. */
const ahead = (c, dots) => KP.cutTo(KP.front(c, across, up, 1.42, dots), [{ x: -c.x, y: -c.y, z: -c.z, size: 1 }]);
const deep = (c, f) => V.finish(KP.paintDeep({ v, on, x: c.x, y: c.y, z: c.z }, f, inks, 1, law));
const lay = (tiles, from, c) => { const s = new Int32Array(W * H); KP.lay(s, W, H, c, tiles, from.x, from.y, from.z, 0, 256, 0, 1, { light: 1, hides: 1, scattered: true, ground: inks.ground, big: 0, full: true }); return s; };
const lit = (s) => s.reduce((n, q) => n + ((q & 0xffffff) !== 0 ? 1 : 0), 0);
// 1. From afar: as many dots to a cell as the cloud's own share of the screen leaves room for, all of it in the picture, and there still once you have come nearer by a stop.
{
  const c = eyeAt(WAY, 2.8), { frame, whole } = ahead(c, 852), old = 852 * Math.round((852 * up) / across), many = frame.w * frame.h, cut = many / old;
  lines.push({ ok: whole && cut < 0.55 && Math.abs(frame.w / frame.wide / (852 / (2 * across * 1.42)) - 1) < 0.02, say: `from afar what is made ahead is the cloud and not the empty sky round it: ${(100 * cut).toFixed(0)}% of the dots (55 allowed) for the same fineness, and none of it cut off: ${whole}` });
  const f = ahead(c, 300).frame, tiles = deep(c, f), near = eyeAt(WAY, 2.05), [here, on_] = [lit(lay(tiles, c, c)), lit(lay(tiles, c, near))];
  // (Laid only where the cloud is on the screen, cell for cell as over all of it.)
  let other = 0;
  for (const to of [c, near, { ...near, x: near.x + 0.15 }]) {
    const how = { light: 1, hides: 1, scattered: true, ground: inks.ground, big: 0, full: true }, [all, part] = [undefined, KP.boxOf(W, H, to)].map((box) => { const s = new Int32Array(W * H).fill(0x101010); KP.layBetween(s, W, H, to, { tiles, x: c.x, y: c.y, z: c.z }, null, 0, 0, 256, 0, 1, box === undefined ? how : { ...how, box: plant === 'cut' ? [box[0] + 170, box[1], box[2], box[3]] : box }); return s; });
    for (let at = 0; at < all.length; at += 1) if (all[at] !== part[at]) other += 1;
  }
  lines.push({ ok: other === 0, say: `laid only where it is on the screen it is cell for cell the same: ${other} cells other, from three places` });
  lines.push({ ok: here > 2000 && on_ > here, say: `and it stands there still when you have come nearer by three quarters of the cloud's size: ${here} cells of it, then ${on_}` });
}
// 2. The dark heart (of the very cloud it was grey in): where light comes red through thick dust, as red as in the one picture of it all.
{
  const s = require('./nebula-near/heart.json'), MK = L.of('starfieldplus/nebula/makers.ts'), its = V.finish(MK.makeNebula({ ...s.making, side: 72 }));
  V.finish(V.lightVolume(its, s.age, (k) => s.on[k]));
  const { x, y, z } = s.eye, f = KP.outside(x, y, z, 130), seen = { v: its, on: s.on, x, y, z }, tiles = V.finish(KP.paintDeep(seen, f, inks, 1, law)), one = V.finish(KP.paint([seen], f, inks, 1, law));
  let [mine, truth, n, grey] = [0, 0, 0, 0];
  for (let at = 0; at < f.w * f.h; at += 1) {
    const share = (one.under[at] >>> 24) / 255, ink = (by) => ((one.under[at] >>> by) & 255) * (1 - share) + ((one.over[at] >>> by) & 255) * share, [r, g, b] = [ink(0), ink(8), ink(16)];
    if ((one.over[at] >>> 24) < 150 || r < 60 || r < 2.2 * Math.max(g, b)) continue;
    const sum = tiles.reduce((q, t) => Math.min(255, q * (1 - (t.over[at] >>> 24) / 255) + (t.under[at] & 255)), 0);
    n += 1; mine += sum; truth += r;
    if (sum < r * 0.75) grey += 1;
  }
  lines.push({ ok: n > 300 && mine / truth > 0.93 && grey < n * 0.08, say: `a dark red heart stays red: at ${n} dots where light comes red through dust the three depths come to ${(100 * mine / truth).toFixed(0)}% of its red (93 wanted), and ${(100 * grey / n).toFixed(0)}% of them have lost over a quarter of it (8 allowed)` });
}
// 4. No eye: a star's glow over ever brighter haze has no edge.
{
  const w = 240, h = 120, cam = { x: 0, y: 0, z: 0, fx: 0, fy: 0, fz: 1, rx: 1, ry: 0, rz: 0, ux: 0, uy: 1, uz: 0, focal: 110 }, px = new Uint32Array(w * h), haze = new Int32Array(w * h);
  // (Brightest in the middle, over half of full there, and slowly less all round.)
  for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) { const d = Math.hypot(i - w / 2, j - h / 2), q = Math.max(40, 160 - d * 0.9) | 0, ink = ((q * 0.55) | 0) | (((q * 0.7) | 0) << 8) | (q << 16); haze[j * w + i] = ink; px[j * w + i] = (ink | 0xff000000) >>> 0; }
  B.bloomStart(w, h);
  const before = Uint32Array.from(px);
  B.bloomSun(cam, w, h, 0, 0, 30, 9, 0.6, 0x4090ff, 0.9);
  B.bloomKeepNone(h);
  B.bloomDraw(px, w, h, 0x050703, 1, true, 1, haze);
  // (By rings about the star: what the glow adds, and how it goes on from one to the next.)
  const ring = [], many = [];
  for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) { const d = Math.floor(Math.hypot(i - w / 2, j - h / 2) / 4), at = j * w + i; if (d > 13) continue; ring[d] = (ring[d] ?? 0) + (px[at] & 255) - (before[at] & 255); many[d] = (many[d] ?? 0) + 1; }
  const adds = ring.map((q, k) => q / many[k]), worst = Math.max(...adds.map((q, k) => (k === 0 ? 0 : q - adds[k - 1])));
  lines.push({ ok: adds[0] > 8 && worst < 3, say: `no eye round a star in bright haze: its glow is brightest at the star and falls outward, by rings of 4 cells: ${adds.slice(0, 9).map((q) => q.toFixed(0)).join(', ')} (no ring over 3 more than the one within it: ${worst.toFixed(1)})` });
}
// 5. No specks: what grains and wisps add in the brightest even haze.
{
  const n = 64, cells = new Uint16Array(n ** 3 * 5);
  for (let o = 0; o < cells.length; o += 5) cells.set([20000, 26000, 40000, 600, 0], o);
  const air = { n, cells, by: new Float32Array(5).fill(1e-3), lamps: [] }, px = new Uint32Array(W * H).fill(0xff806040), c = { ...eyeAt([0.1, 0.05, 0.1], 0.15) }, seen = A.grainsIn(px, W, H, c, air, 1, 1, 0x050703);
  const adds = [...px].map((q) => ((q >>> 16) & 255) - 0x80).filter((q) => q > 0).sort((a, b) => a - b), most = adds[Math.floor(adds.length * 0.98)] ?? 0;
  lines.push({ ok: seen > 50 && most > 10 && most <= 72, say: `no pale specks: the ${seen} grains and wisps in bright even haze are there, and 98 in 100 of their cells no more than ${most} of 255 brighter than it (72 allowed)` });
}
// 6. No flat rings: a slow slope of haze, kept in wide dots, goes from tone to tone in scattered dots.
{
  const [dw, dh] = [60, 33], base = KP.front(eyeAt(WAY, 0.75), across, up, 1, dw), c = eyeAt(WAY, 0.75), f = { ...base, w: dw, h: dh }, tiles = deep(c, f);
  // (The page's own clearness, as the helper gave it for this very haze; the light itself a slow even slope.)
  const all = dw * dh, slope = tiles.map((t, k) => ({ ...t, w: dw, h: dh, under: Int32Array.from({ length: all }, (_, at) => (k > 0 ? 0 : (() => { const q = Math.round(40 + 90 * ((at % dw) / dw)); return q | (q << 8) | (q << 16); })())), over: t.over.map((q) => (q & 255) | (k > 0 ? 0 : 0x30000000)), near: new Float32Array(t.near.length).fill(1.3) }));
  const s = lay(slope, c, c);
  let [flat, blocks] = [0, 0];
  for (let j = 16; j + 4 <= H - 16; j += 4) for (let i = 16; i + 4 <= W - 16; i += 4) { const q = s[j * W + i] & 0xffffff; let same = true; for (let y = 0; y < 4 && same; y += 1) for (let x = 0; x < 4; x += 1) if ((s[(j + y) * W + i + x] & 0xffffff) !== q) { same = false; break; } blocks += 1; if (same) flat += 1; }
  lines.push({ ok: flat / blocks < 0.3, say: `no flat rings: of ${blocks} patches of 4 by 4 cells on a slow slope of haze in wide dots ${(100 * flat / blocks).toFixed(0)}% are one flat tone (30 allowed)` });
}
// 3. Time for the fine dots: while one that is but a little worn stands where you stop, no new one is made for that very place.
// (Till 2027-01-02: "no more than 3 new pictures a stop", of all stops together. Since the wheel glides (EVEN WHEEL) the ride ends at 0.67 of its size, right before dust, where one lasts a second while the view circles:
// more are needed there. So now what it was written for is asked itself, none made AGAIN; the 3 holds for the stops farther out; and the one before the dust has a limit of its own.)
// (A ride, and the dearest part: a plant that is not its own is not shown to it.)
if (plant === null || ['anew', 'again', 'before'].includes(plant)) {
  const { ride } = require('./nebula-near/ride.cjs'), asked = [], ends = {}, LIVE = 'starfieldplus/nebula/live.ts';
  const say = console.log, HERE = '  let long = 0.1;\n  const near = (p: Ahead)';
  let n = 0, off = 9, again = 0, wanted = 0;
  globalThis.__wanted = (had) => { if (off < 2.3) { wanted += 1; if (had) again += 1; } };
  console.log = (l) => { if (/asked look stage|asked look fires/.test(l)) asked.push([n, off, /fires/.test(l)]); };
  ride({ told: '0', size: '240x130', met: 'near,inside', rest: 2.6, rests: 3, thin: 5, stop: 0.75, watch: '1', swaps: [...(plant === null ? [] : PLANTS[plant]), [LIVE, HERE, `  (globalThis as unknown as { __wanted?: (had: boolean) => void }).__wanted?.(good.some((s) => { const f = turned(look_, from.by); return Math.hypot(s.x - from.x, s.y - from.y, s.z - from.z) < 0.02 && Math.acos(Math.min(1, s.fx * f.x + s.fy * f.y + s.fz * f.z)) < 0.06; }));\n${HERE}`]] }, (_, i) => { ends[n] = i.off; n = i.n + 1; off = i.off; });
  console.log = say;
  const stops = [...new Set(asked.filter((q) => q[1] < 2.3).map((q) => q[0]))], fires = stops.filter((k) => asked.some((q) => q[0] === k && q[2])).length, made = (k) => asked.filter((q) => q[0] === k && !q[2]).length, far = stops.filter((k) => ends[k] >= 0.75), before = stops.filter((k) => ends[k] < 0.75), per = far.reduce((s, k) => s + made(k), 0) / Math.max(1, far.length), list = stops.map((k) => `${ends[k].toFixed(2)}: ${made(k)}`).join(', ');
  lines.push({ ok: stops.length >= 3 && fires >= stops.length * 0.6, say: `time for the fine dots: at ${fires} of ${stops.length} stops from 2.3 of its sizes inward they are asked for within three seconds (60% wanted)` });
  lines.push({ ok: wanted >= 8 && again <= 2, say: `and none is made again for a place that has a good one: ${again} of ${wanted} asked for (2 allowed)` });
  lines.push({ ok: far.length >= 2 && per <= 3, say: `and at the stops farther out ${per.toFixed(1)} new pictures each (3 allowed; ${list})` });
  lines.push({ ok: before.length >= 1 && before.every((k) => made(k) <= 8), say: `and right before the dust ${before.map(made).join(', ') || 'no stop'} (8 allowed)` });
}
for (const { ok, say } of lines) console.log(`${ok ? 'ok  ' : 'FAIL'} ${say}`);
const bad = lines.filter((q) => !q.ok).length;
console.log(bad === 0 ? 'the look of a cloud you go into: all held' : `the look of a cloud you go into: ${bad} not held`);
process.exit(bad === 0 ? 0 : 1);
