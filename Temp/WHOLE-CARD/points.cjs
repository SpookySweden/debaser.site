/* What POINTS cost the graphics card: a bare page, no site, no window. The page makes a web of its own (a lattice moved by waves, which folds into sheets and threads), lays it in whole-number sums as the road does, inks it and shows it, turning.
   Two ways: LIST, one long list of points, half a million to five million; DEALT, `whole-card.ts` as it is, pieces that deal their own points by how wide they are on the screen.
   For each: the card's own time by its own clock, and how many of the screen's beats had no new picture (at most two at the card). Never on SERVER.
   heavy-step <GROUP> --alone --on gaming-pc -- node Temp/WHOLE-CARD/points.cjs [--window 2400x1292] [--sizes 600x323,480x258] [--seconds 4] [--only list|dealt] */
'use strict';
const fs = require('node:fs'), http = require('node:http'), os = require('node:os'), path = require('node:path');
const { bundle, CHROME } = require('./bundle.cjs'), opt = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1]; };
const [WW, WH] = opt('window', '2400x1292').split('x').map(Number), SIZES = opt('sizes', '600x323,480x258').split(',').map((s) => s.split('x').map(Number)), SECONDS = +opt('seconds', 4), ONLY = opt('only', '');

function inPage() {
  const P = load('whole-points'), M = load('whole-matter'), C = load('whole-card'), L = load('whole-laws'), B = load('cloth-compute').BUFFER;
  const beat = () => new Promise((done) => requestAnimationFrame(done)), at = (l, q) => [...l].sort((a, b) => a - b)[Math.min(l.length - 1, Math.floor(l.length * q))] ?? NaN;
  /** A web of no universe: each dot goes where sixty waves send it, the long ones farther. */
  const web = () => { const side = 128, d = 2 / side, unit = 1024, which = new Int32Array(side ** 3).fill(-1), home = []; for (let z = 0, i = 0; z < side; z++) for (let y = 0; y < side; y++) for (let x = 0; x < side; x++, i++) if (Math.hypot((x + 0.25) * d - 1, (y + 0.25) * d - 1, (z + 0.25) * d - 1) < 1 + d) { which[i] = home.length / 3; home.push(x, y, z); }
    const count = home.length / 3; let s = 7; const rnd = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const waves = Array.from({ length: 60 }, () => { const long = 0.12 * 6 ** rnd(), u = 2 * rnd() - 1, a = 2 * Math.PI * rnd(), r = Math.sqrt(1 - u * u), way = [r * Math.cos(a), r * Math.sin(a), u]; return { way, k: (2 * Math.PI) / long, much: 0.03 * long ** 0.9, at: 2 * Math.PI * rnd() }; });
    const full = new Float32Array(count * 3); for (let i = 0; i < count; i++) { const p = [0, 1, 2].map((c) => (home[i * 3 + c] + 0.25) * d - 1); for (const w of waves) { const v = w.much * Math.sin((p[0] * w.way[0] + p[1] * w.way[1] + p[2] * w.way[2]) * w.k + w.at); for (let c = 0; c < 3; c++) full[i * 3 + c] += v * w.way[c]; } }
    return { off: [0, 0], n: 1, side, unit, grow: Float32Array.of(0.25, 0.5, 0.75, 1), count, gone: [0.25, 0.5, 0.75, 1].map((g) => Int16Array.from(full, (v) => Math.round(v * g * unit))), hot: Uint8Array.from({ length: count }, (_, i) => i & 15), which }; };
  const LIST = `struct U { at: vec3f, far: f32, turn: vec4f, size: vec2f, scale: f32, f: f32, gap: f32, step: f32, mass: f32, fine: f32, count: u32, side: u32, k: u32, n: u32, ground: vec3f, dots: f32 };
@group(0) @binding(0) var<uniform> u: U; @group(0) @binding(1) var<storage, read> points: array<u32>; @group(0) @binding(2) var<storage, read> T: array<f32>; @group(0) @binding(3) var<storage, read_write> cells: array<atomic<i32>>; @group(0) @binding(4) var<storage, read> many: array<u32>;
fn lo(v: u32) -> f32 { return f32(extractBits(i32(v), 0u, 16u)); } fn hi(v: u32) -> f32 { return f32(i32(v) >> 16u); }
@compute @workgroup_size(256) fn main(@builtin(global_invocation_id) id: vec3u) { let all = arrayLength(&points) / 5u; let j = id.y * 4096u * 256u + id.x; if (j >= many[0]) { return; } let i = (j % all) * 5u; let round = f32(j / all) * 0.003;
  let a = points[i]; let b = points[i + 1u]; let c = points[i + 2u]; let d = points[i + 3u]; let e = points[i + 4u];
  let p = mix(vec3f(lo(a), hi(a), lo(b)), vec3f(lo(c), hi(c), lo(d)), u.f) / 24000.0 + round - u.at; let Z = p.z * u.turn.x - p.x * u.turn.y; let z = u.far + Z * u.turn.z + p.y * u.turn.w; if (z < 0.2 * u.far) { return; }
  let g = u.scale / z; let q = u.size * 0.5 + vec2f(p.x * u.turn.x + p.z * u.turn.y, p.y * u.turn.z - Z * u.turn.w) * g; if (q.x < 0.0 || q.y < 0.0 || q.x >= u.size.x || q.y >= u.size.y) { return; }
  let thick = u32(mix(f32(b >> 16u), f32(d >> 16u), u.f)); let near = g / 157.0; let l = f32(e & 255u) / 75.0 * T[thick] * near * near * exp(-abs(z / u.far - 1.0)) * 1024.0; let o = (u32(q.y) * u32(u.size.x) + u32(q.x)) * ${C.CELL}u;
  atomicAdd(&cells[o], i32(l + 0.5)); atomicAdd(&cells[o + 1u], i32(l * f32(e >> 8u) / 240.0)); atomicAdd(&cells[o + 2u], i32(l * (z / u.far - 1.0) * 0.5)); }`;
  let card, list, lines, many, groups = new Map(), set, into, count;
  window.begin = async () => {
    const a = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' }); const t0 = performance.now(), table = web(), t1 = performance.now(), matter = M.matterOf(table), t2 = performance.now(), body = P.strew(table), t3 = performance.now();
    card = await C.WholeCard.make(false); card.onto(document.getElementById('c')); card.size(64, 64); card.put(matter); count = body.count;
    const packed = new Uint32Array(count * 5), { at: to, thick, share, hot } = body; for (let i = 0; i < count; i++) { for (const [m, k] of [[0, 2], [2, 3]]) { const o = (k * count + i) * 3; packed[i * 5 + m] = (to[o] & 65535) | (to[o + 1] << 16); packed[i * 5 + m + 1] = (to[o + 2] & 65535) | (thick[k * count + i] << 16); } packed[i * 5 + 4] = share[i] | (hot[i] << 8); }
    const on = card.on, buffer = (size, usage) => on.createBuffer({ size, usage }); list = buffer(packed.byteLength, B.STORAGE | B.TO); on.queue.writeBuffer(list, 0, packed); many = buffer(16, B.STORAGE | B.TO);
    lines = await on.createComputePipelineAsync({ label: 'list', layout: 'auto', compute: { module: on.createShaderModule({ label: 'list', code: LIST }) } }); set = card.queries === null ? null : on.createQuerySet({ type: 'timestamp', count: 2 }); into = set && buffer(16, B.QUERY | B.FROM);
    return { card: `${a?.info?.vendor} ${a?.info?.architecture} ${a?.info?.description ?? ''}`, software: a?.info?.isFallbackAdapter ?? false, clock: set !== null, points: count, pieces: matter.pieces.length, web: Math.round(t1 - t0), matter: Math.round(t2 - t1), strew: Math.round(t3 - t2), rate: await (async () => { const a = await beat(); let b = a; for (let n = 0; n < 60; n++) b = await beat(); return +(60000 / (b - a)).toFixed(1); })() };
  };
  const spare = [], took = [];
  /** One picture of so many points of the list. */
  const byList = (ask, n) => { const on = card.on, s = card.sized, key = `${s.w}`; card.tell(ask, card.matter.its, s); on.queue.writeBuffer(many, 0, Uint32Array.of(n, 0, 0, 0)); card.groups ??= card.bind(s, card.matter);
    let g = groups.get(key); if (g?.cells !== s.cells) groups.set(key, (g = { cells: s.cells, group: on.createBindGroup({ layout: lines.getBindGroupLayout(0), entries: [card.fixed.u, list, card.fixed.tables, s.cells, many].map((buffer, binding) => ({ binding, resource: { buffer } })) }) }));
    const e = on.createCommandEncoder(); e.clearBuffer(s.cells); let c = e.beginComputePass(set ? { timestampWrites: { querySet: set, beginningOfPassWriteIndex: 0, endOfPassWriteIndex: 1 } } : {}); c.setPipeline(lines); c.setBindGroup(0, g.group); const w = Math.ceil(n / 256); c.dispatchWorkgroups(Math.min(4096, w), Math.ceil(w / 4096)); c.end();
    c = e.beginComputePass({}); c.setPipeline(card.lines.ink); c.setBindGroup(0, card.groups.ink); c.dispatchWorkgroups(Math.ceil(s.w / 8), Math.ceil(s.h / 8)); c.end();
    const r = e.beginRenderPass({ colorAttachments: [{ view: card.paper.getCurrentTexture().createView(), loadOp: 'clear', storeOp: 'store', clearValue: [0, 0, 0, 1] }] }); r.setPipeline(card.lines.show); r.setBindGroup(0, card.groups.show); r.draw(3); r.end();
    let told = null; if (set) { e.resolveQuerySet(set, 0, 2, into, 0); told = spare.pop() ?? on.createBuffer({ size: 16, usage: B.TO | B.READ }); e.copyBufferToBuffer(into, 0, told, 0, 16); } on.queue.submit([e.finish()]);
    if (told) told.mapAsync(1).then(() => { const t = new BigUint64Array(told.getMappedRange()); took.push(Number(t[1] - t[0]) / 1e6); told.unmap(); spare.push(told); }).catch(() => {}); };
  /** Turning for so long. One after another first (what a picture takes, from asked to done), then at the screen's beat. */
  window.ride = async ({ by, n, w, h, wide, fine, seconds }) => {
    card.size(w, h); let k = 0; const ask = () => ({ grown: 0.95, eye: L.eyeAt(wide >= 2 ? [0, 0, 0] : [0.05, -0.08, 0.04], wide, 0.5 + 0.012 * k++, 0.25, w, h), w, h, lit: 1, left: 0.6, ground: [3, 7, 5], fine }), draw = by === 'list' ? () => byList(ask(), n) : () => card.draw(ask()); card.timed = by !== 'list';
    const whole = [], parts = {}, until = performance.now() + seconds * 400; took.length = 0; while (performance.now() < until || whole.length < 20) { const t = performance.now(); draw(); await card.done(); whole.push(performance.now() - t); if (by !== 'list') for (const [name, v] of card.took) (parts[name] ??= []).push(v); if (whole.length > 400) break; }
    whole.splice(0, whole.length >> 2); const clock = by === 'list' ? took.slice(took.length >> 2) : null; let held = 0, none = 0, beats = 0; card.timed = false; const first = await beat(), stop = first + seconds * 600; let now = first;
    while (now < stop) { if (held < 2) { held++; draw(); card.done().then(() => held--); } else none++; beats++; now = await beat(); } await card.done(); const got = by === 'list' ? null : await card.read(); if (card.lost) throw new Error('the card is gone');
    return { done: [at(whole, 0.5), at(whole, 0.95)].map((v) => +v.toFixed(1)), clock: clock ? +at(clock, 0.5).toFixed(2) : Object.fromEntries(Object.entries(parts).map(([name, l]) => [name, +at(l, 0.5).toFixed(2)])), none: +((100 * none) / beats).toFixed(1), rate: +((beats * 1000) / (now - first)).toFixed(1), ...(got ? { list: got.list, points: got.points } : {}) };
  };
}
const page = () => `<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#000;overflow:hidden}canvas{width:100vw;height:100vh;image-rendering:pixelated;display:block}</style><canvas id="c"></canvas><script>${bundle(['whole-points', 'whole-matter', 'whole-card', 'whole-laws', 'cloth-compute'])}(${inPage})();</script>`;
/** (`laptop.cjs` takes the page from here; a page made before comes by --page.) */
module.exports = { page };
if (require.main === module) (async () => {
  if (os.hostname().toUpperCase() === 'SERVER') throw Error('speed is never measured on SERVER');
  setTimeout(() => { console.log('(stopped at 13 minutes)'); process.exit(3); }, 13 * 60_000).unref();
  const PAGE = opt('page', '') ? fs.readFileSync(opt('page', ''), 'utf8') : page(), { chromium } = require('playwright-core'), server = http.createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end(PAGE); }); await new Promise((done) => server.listen(0, '127.0.0.1', done));
  const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--ignore-gpu-blocklist', '--enable-gpu', '--mute-audio', '--hide-scrollbars'] });
  try { const page = await browser.newPage({ viewport: { width: WW, height: WH }, deviceScaleFactor: 1 }); page.on('console', (m) => console.log('   page:', m.text().slice(0, 900))); page.on('pageerror', (e) => console.log('   page error:', String(e).slice(0, 400))); await page.goto(`http://127.0.0.1:${server.address().port}/`);
    const open = await page.evaluate(() => window.begin()); console.log(`POINTS on ${os.hostname()}, window ${WW} x ${WH}, no window on the desktop:`, JSON.stringify(open)); if (open.software || /swiftshader|basic render/i.test(open.card)) throw Error('this is no card');
    const ride = async (label, how) => { try { const r = await page.evaluate((a) => window.ride(a), { seconds: SECONDS, fine: 1, ...how }); console.log(`${label.padEnd(44)} done in ${r.done[0]} ms, one in twenty ${r.done[1]} · the card's own clock ${JSON.stringify(r.clock)} · ${r.none} of 100 beats without a new picture (${r.rate} beats a second)${r.list === undefined ? '' : ` · ${(r.points / 1e6).toFixed(2)} M points, list ${r.list}`}`); } catch (e) { console.log(`RED  ${label}: ${String(e.message).slice(0, 300)}`); } };
    await ride('(warming up)', { by: 'list', n: 1e6, w: 600, h: 323, wide: 2 });
    for (const [w, h] of SIZES) { if (ONLY !== 'dealt') for (const [n, wide] of [[5e5, 2], [1e6, 2], [2.4e6, 2], [5e6, 2], [2.4e6, 0.5]]) await ride(`LIST  ${w} x ${h}, ${n / 1e6} M, ${wide} maps across`, { by: 'list', n, w, h, wide });
      if (ONLY !== 'list') for (const [wide, fine] of [[3, 1], [2, 1], [1, 1], [0.5, 1], [0.25, 1], [0.125, 1], [2, 2], [0.5, 2]]) await ride(`DEALT ${w} x ${h}, ${wide} maps across, fine ${fine}`, { by: 'dealt', w, h, wide, fine }); }
  } finally { await browser.close(); server.close(); }
})().catch((e) => { console.log('FAIL', String(e.stack).slice(0, 700)); process.exit(1); });
