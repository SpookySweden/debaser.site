// THE VALLEY'S PAGE: one walks by mouse and keys and looks round. It keeps what helpers have worked out, asks them for what comes into sight (the nearest first), and hands the card what is to be seen.
const makeLand = require('../land.cjs'), makeSky = require('../sky.cjs'), { SCENES, toSun, by } = require('../scenes.cjs'), { WIDE, WD, FINE } = require('../make.cjs'), { clamp, smooth, lerp } = require('../num.cjs');
const { TL, FINEST, TOPL, SIZES, SCH, SNET, TSQ, RANKS } = require('./lists.cjs'), makeCard = require('./card.cjs'), unpack = require('./pack.cjs');
const HALF = FINE / 2, DEG = Math.PI / 180, $ = (id) => document.getElementById(id), rgb = (c) => [0, 8, 16].map((b) => ((c >>> b) & 255) / 255);

// ---- The helpers: each is given two things at a time, and what is wanted most goes first.
function makeHelpers(count, start) {
  const all = Array.from({ length: count }, () => ({ w: start(), busy: 0 })), asked = new Map(); let id = 0;
  for (const h of all) h.w.onmessage = ({ data }) => { const a = asked.get(data.id); asked.delete(data.id); h.busy -= 1; if (data.bad) { console.error(data.bad); a.no(new Error(data.bad)); } else a.yes(data.got); };
  const ask = (h, msg) => new Promise((yes, no) => { id += 1; asked.set(id, { yes, no }); h.busy += 1; h.w.postMessage({ id, ...msg }); });
  return { all, ask, one: (msg) => ask(all[0], msg), every: (msg) => Promise.all(all.map((h) => ask(h, msg))), free: () => { let b = null; for (const h of all) if (h.busy < 2 && (b === null || h.busy < b.busy)) b = h; return b; }, waits: () => asked.size };
}

async function open(L, start, opt = {}) {
  const canvas = $('ground'), land = makeLand(L), C = makeCard(canvas, L.seed); if (!C) return null;
  const helpers = makeHelpers(opt.helpers ?? clamp((navigator.hardwareConcurrency || 4) - 1, 1, 6), start), S = { W: 600, H: 323, looks: 2, sun: toSun(238, 46), mode: 0, calm: false, wind: 1, fine: 1 }, T0 = performance.now(), log = [];
  const note = (what) => { log.push([what, Math.round(performance.now() - T0)]); }; await helpers.every({ kind: 'land', L }); note('helpers have the land');
  // ---- What is kept: squares of ground, stones and tufts, by name.
  const kept = new Map(); let turn = 0, version = 0, wanted = [], lo = 1e9, hi = -1e9; for (const z of L.wide.Z) { if (z < lo) lo = z; if (z > hi) hi = z; }
  const get = (key, near, msg, make) => { let o = kept.get(key); if (o === undefined) { o = { o: null, asked: false, used: 0, old: null }; kept.set(key, o); } o.used = turn; if (o.o === null && !o.asked) wanted.push({ near, o, msg, make, key }); return o; };
  const send = () => { if (!wanted.length) return; wanted.sort((a, b) => a.near - b.near); for (const w of wanted) { const h = helpers.free(); if (!h) break; w.o.asked = true; helpers.ask(h, w.msg).then((got) => { w.o.asked = false; if (kept.get(w.key) !== w.o) return; if (w.o.stale) { w.o.stale = false; return; } w.o.o = w.make(got); w.o.lo = got.lo; w.o.hi = got.hi; w.o.lots = got.lots; version += 1; if (w.o.old) { C.drop(w.o.old); w.o.old = null; } }); } };
  const forget = () => { if (C.bytes < 5e8 && kept.size < 9000) return; for (const [k, o] of kept) if (o.used < turn - 200 && !o.asked) { C.drop(o.o); kept.delete(k); } };

  // ---- The fields over all the land, and what the sun does to them.
  let sunFor = '', sky = null, water = null; const waterAsked = helpers.one({ kind: 'water' }).then((w) => { water = C.water(w.buf, w.parts); note('the water'); });
  const columns = helpers.one({ kind: 'columns' }).then((c) => { C.field('uCols', 'ten', FINE, FINE, c.cols); C.field('uSkin', 'eight', FINE, FINE, c.skin); C.field('uWide', 'eight', WIDE, WIDE, c.wide); C.field('uHigh', 'half', FINE, FINE, c.high); C.field('uWideZ', 'half', WIDE, WIDE, c.wideZ); note('the columns'); });
  const tones = helpers.one({ kind: 'tone' }).then((t) => { C.field('uToneN', 'eight', FINE / 4, FINE / 4, t.near); C.field('uToneW', 'eight', WIDE, WIDE, t.far); note('the tones'); });
  let sunWait = Promise.resolve();
  function sunTo(sun) {
    const name = sun.map((v) => v.toFixed(4)).join(); if (name === sunFor) return; sunFor = name; const l = Math.hypot(...sun), s = sun.map((v) => v / l); S.sun = s;
    // (The sky's numbers are asked with an eye that looks level at the sun: they are the same for every eye.)
    const h = Math.hypot(s[0], s[1]) || 1e-6, a = [s[0] / h, s[1] / h], k = makeSky(s, { right: [a[1], -a[0], 0], down: [0, 0, -1], ahead: [a[0], a[1], 0], half: 1 }), p = k.parts();
    const day = clamp(s[2] / 0.35), mid = [0, 8, 16].map((b) => lerp((k.top >>> b) & 255, (k.low >>> b) & 255, 0.5) / 255), top = Math.max(...mid);
    const ramp = new Float32Array(45); for (let n = 0; n < 15; n += 1) for (let c = 0; c < 3; c += 1) ramp[n * 3 + c] = p.ramp[n * 4 + c] / 255;
    sky = { k: [p.strong, p.lit, p.pale, p.twilight], top: rgb(p.topInk), low: rgb(p.lowInk), dusk: rgb(p.dusk), ramp, peak: p.peak, by: p.by, sunK: 0.9 * k.sunK, skyK: lerp(0.44, 0.45, day), sunInk: k.sunInk, skyInk: mid.map((v) => lerp(1, v / top, 0.55)), far: lerp(6500, 9500, day), day };
    const GW = 512, GH = 128, g = new Uint8Array(GW * GH * 4), hz = new Uint8Array(256 * 4); for (let y = 0; y < GH; y += 1) for (let x = 0; x < GW; x += 1) { const t = ((x + 0.5) / GW) * 2 * Math.PI, z = ((y + 0.5) / GH) ** 2, r = Math.sqrt(Math.max(0, 1 - z * z)); g[(y * GW + x) * 4] = 255 * p.glow(Math.cos(t) * r, Math.sin(t) * r, z); }
    for (let n = 0; n < 256; n += 1) { const t = ((n + 0.5) / 256) * 2 * Math.PI, c = k.at(Math.cos(t) * 0.9995, Math.sin(t) * 0.9995, 0.03, 0.5); hz[n * 4] = c & 255; hz[n * 4 + 1] = (c >>> 8) & 255; hz[n * 4 + 2] = (c >>> 16) & 255; hz[n * 4 + 3] = 255; }
    C.field('uGlowMap', 'eight', GW, GH, g, true); C.field('uHazeInk', 'eight', 256, 1, hz, true);
    sunWait = helpers.one({ kind: 'sun', sun: s }).then((q) => { if (sunFor !== name) return; C.field('uFarN', 'half', FINE, FINE, q.near); C.field('uFarW', 'half', WIDE, WIDE, q.far); C.field('uBounce', 'eight', FINE / 4, FINE / 4, q.back); note('the sun\'s shadows'); });
  }

  // ---- One picture.
  const drawn = ['', '']; let drawnAt = 0; const stats = { cpu: 0, card: null, wait: 0 };
  function eye(cam) {
    const cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw), cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch), half = Math.tan(((cam.wide ?? 74) * Math.PI) / 360), right = [sy, -cy, 0], ahead = [cy * cp, sy * cp, sp], down = [cy * sp, sy * sp, -cp], s = S.sun, hl = Math.hypot(s[0], s[1]) || 1e-6, over = Math.max(0.5, cam.z - land.ground(cam.x, cam.y).z);
    const su = [-s[1] / hl, s[0] / hl, 0], sv = [(-s[0] * s[2]) / hl, (-s[1] * s[2]) / hl, hl], at = [cam.x, cam.y, cam.z], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], RS = [13, 75], cell = S.W / 2 / half, names = [];
    // (The sun's squares stand still until one has gone a step of theirs (1 m the near one, 6 m the wide one), and are only then drawn again; so nothing in them swims, and most pictures cost no shadows at all; their middle is a little ahead of the feet, for behind one nothing is seen.)
    const squares = RS.map((r) => { const R = r * 1.25, texel = (2 * R) / C.SM, m = [cam.x + ahead[0] * r * 0.45, cam.y + ahead[1] * r * 0.45, cam.z - Math.min(over, 60)], step = texel * 64, snap = (v) => Math.floor(v / step) * step, a = snap(dot(m, su)), b = snap(dot(m, sv)), c = snap(dot(m, s)); names.push([a, b, c].join()); return [a - dot(at, su), b - dot(at, sv), c - dot(at, s), 1 / R]; }), v0 = 0; void v0;
    const u = dot(s, right), v = dot(s, down), w = dot(s, ahead), core = w > 0.05 ? [u / w, v / w, sky.peak, sky.by] : [0, 0, 0, 1];
    return { names, at, right, down, ahead, half, sun: s, su, sv, squares, over, cell, near: clamp(over * 0.05, 0.08, 6), time: cam.t ?? 0, wind: S.calm ? 0 : S.wind, mode: S.mode, land: [HALF, L.ox, L.oy, WIDE * WD], sunInk: sky.sunInk, skyInk: sky.skyInk, sunK: sky.sunK, skyK: sky.skyK, far: sky.far, day: sky.day, sky: { ...sky, core }, full: [15 * S.fine, 260] };
  }
  /** What is to be seen from there, out of what is kept; what is missing is asked for. */
  function look(e) {
    turn += 1; wanted = []; const [ex, ey, ez] = e.at, hy = e.half * (S.H / S.W), P = [[e.half, 1, 0], [e.half, -1, 0], [hy, 0, 1], [hy, 0, -1]].map(([a, r, d]) => [0, 1, 2].map((c) => e.ahead[c] * a + e.right[c] * r + e.down[c] * d)), norm = P.map((p) => Math.hypot(...p));
    const outside = (x0, y0, z0, x1, y1, z1) => { for (const p of P) if ((p[0] > 0 ? x1 - ex : x0 - ex) * p[0] + (p[1] > 0 ? y1 - ey : y0 - ey) * p[1] + (p[2] > 0 ? z1 - ez : z0 - ez) * p[2] < 0) return true; return false; }; void norm;
    const gap = (x0, y0, size) => Math.sqrt((clamp(ex, x0, x0 + size) - ex) ** 2 + (clamp(ey, y0, y0 + size) - ey) ** 2), sharp = clamp(e.cell / 398, 0.7, 1.7), CUT = 4.6 * sharp, reachOf = (l) => CUT * TL * FINEST * 2 ** l;
    const out = { ground: [], stones: [], pebbles: [], tufts: [], water: [], shades: [null, null] }, mid = e.squares.map((q) => { const m = [0, 1, 2].map((c) => e.at[c] + e.su[c] * q[0] + e.sv[c] * q[1] + e.sun[c] * q[2]); return { x: m[0], y: m[1], r: 1 / q[3] }; });
    out.shades = mid.map(() => ({ ground: [], stones: [], pebbles: [], tufts: [] })); const inShade = (n, x0, y0, size) => { const m = mid[n], dx = clamp(m.x, x0, x0 + size) - m.x, dy = clamp(m.y, y0, y0 + size) - m.y; return dx * dx + dy * dy < m.r * m.r * 1.3; };
    // THE GROUND: finer squares where one is near; where they are not there yet, the coarser one that holds them.
    const show = (l, i, j, o) => { const q = FINEST * 2 ** l, size = TL * q, x = i * size, y = j * size, s = { o: o.o ?? o.old, x, y, q, reach: l === TOPL ? 1e9 : reachOf(l) }; if (!outside(x, y, (o.lo ?? lo) - 1, x + size, y + size, (o.hi ?? hi) + 3)) out.ground.push(s); for (const n of [0, 1]) if (q * 1024 * (1 / mid[n].r) > 1 && inShade(n, x, y, size)) out.shades[n].ground.push(s); };
    const tileAt = (l, i, j) => { const size = TL * FINEST * 2 ** l, d = Math.hypot(gap(i * size, j * size, size), e.over), away = outside(i * size, j * size, lo - 5, i * size + size, j * size + size, hi + 5); return get(`g${l},${i},${j}`, d / (size * 2) + (away ? 6 : 0) - l * 0.05 - (l > 5 ? 4 : 0), { kind: 'tile', a: [l, i, j] }, (g) => C.ground(g.buf)); };
    const walk = (l, i, j) => {
      const size = TL * FINEST * 2 ** l, x = i * size, y = j * size; if (x + size < -L.ox || y + size < -L.oy || x > WIDE * WD - L.ox || y > WIDE * WD - L.oy) return true; const away = outside(x, y, lo - 5, x + size, y + size, hi + 5); if (away && !inShade(1, x, y, size)) return true;
      const d = Math.hypot(gap(x, y, size), e.over), me = tileAt(l, i, j), here = me.o !== null || me.old !== null;
      if (l > 0 && d < reachOf(l - 1)) { const mark = [out.ground.length, out.shades[0].ground.length, out.shades[1].ground.length]; let all = true; for (let b = 0; b < 2; b += 1) for (let a = 0; a < 2; a += 1) if (!walk(l - 1, i * 2 + a, j * 2 + b)) all = false; if (all) return true; if (!here) return false; out.ground.length = mark[0]; out.shades[0].ground.length = mark[1]; out.shades[1].ground.length = mark[2]; }
      if (!here) return false; show(l, i, j, me); return true;
    };
    { const size = TL * FINEST * 2 ** TOPL; for (let j = Math.floor(-L.oy / size); j <= Math.floor((WIDE * WD - L.oy) / size); j += 1) for (let i = Math.floor(-L.ox / size); i <= Math.floor((WIDE * WD - L.ox) / size); i += 1) walk(TOPL, i, j); }
    // STONES, each size as far as it can be told.
    const span = (net, reach, f) => { for (let j = Math.floor((ey - reach) / net); j <= Math.floor((ey + reach) / net); j += 1) for (let i = Math.floor((ex - reach) / net); i <= Math.floor((ex + reach) / net); i += 1) { const x = i * net, y = j * net, d = gap(x, y, net); if (d < reach) f(i, j, x, y, d); } };
    const lotsOf = (o, x, y, net, size, least) => { if (!o.lots) return null; const l = [], g = net / 4; for (let k = 0; k < 16; k += 1) { if (o.lots[k + 1] === o.lots[k]) continue; const X = x + (k & 3) * g, Y = y + (k >> 2) * g, cells = (size * e.cell) / Math.max(0.3, Math.hypot(gap(X, Y, g), Math.max(0, e.over - 1))); if (cells >= least && !outside(X - size, Y - size, o.lo - 1, X + g + size, Y + g + size, o.hi + 1)) l.push([o.lots[k], o.lots[k + 1], cells]); } return l; };
    const stoneSquare = (o, x, y, box, net, size, d) => { if (!o.o || o.o.n === 0) return; const cells = (size * e.cell) / Math.max(0.3, Math.hypot(d, Math.max(0, e.over - 1))), least = (size * 0.45 * e.cell) / Math.hypot(d + net * 1.42, e.over), s = { o: o.o, x, y, cells }; if (!outside(box[0], box[1], (o.lo ?? lo) - 1, box[2], box[3], (o.hi ?? hi) + 1)) { if (cells >= 5) { const l = lotsOf(o, x, y, net, size, 5); if (l === null || l.length) out.stones.push({ ...s, lots: l }); } if (least < 5) out.pebbles.push(s); } for (const n of [0, 1]) if (size * 1024 / mid[n].r > 2.5 && inShade(n, box[0], box[1], net)) (size > 0.5 ? out.shades[n].stones : out.shades[n].pebbles).push({ ...s, cells: 1 }); };
    const tell = Math.min(e.cell, 640) / 0.62;
    SIZES.forEach((size, c) => { const net = SNET[c] * SCH, reach = Math.sqrt(Math.max(0, Math.min(size * 1.37 * tell, 420) ** 2 - e.over * e.over)); if (reach > 0) span(net, reach, (i, j, x, y, d) => { const away = outside(x, y, lo - 5, x + net, y + net, hi + 5); if (away && d > 4 + size * 12) return; stoneSquare(get(`s${c},${i},${j}`, (d / reach) * 1.2 + 0.6 + (away ? 5 : 0), { kind: 'stones', a: [c, i, j] }, (g) => C.list('stone', g.buf)), x, y, [x, y, x + net, y + net], net, size * 1.37, d); }); });
    span(128, Math.min(1400, 2.7 * tell), (i, j, x, y, d) => { if (outside(x, y, lo - 5, x + 128, y + 128, hi + 5) && d > 40) return; stoneSquare(get(`r${i},${j}`, 0.5 + d / 400, { kind: 'rolled', a: [i, j] }, (g) => C.list('stone', g.buf)), x, y, [x, y, x + 128, y + 128], 128, 2.75, d); });
    L.reaches.forEach((r, n) => { if (r.step !== 1 || r.half < 2) return; for (let q = 0; q + 20 < r.P.length; q += 16) { const p = r.P[q], d = Math.max(0, Math.hypot(p.x - ex, p.y - ey) - 22); if (d > 55 || e.over > 60 || (d > 12 && outside(p.x - 22, p.y - 22, p.ws - 3, p.x + 22, p.y + 22, p.ws + 5))) continue; stoneSquare(get(`w${n},${q}`, 1 + d / 40, { kind: 'wall', a: [n, q / 16] }, (g) => C.list('stone', g.buf)), p.x, p.y, [p.x - 22, p.y - 22, p.x + 22, p.y + 22], 22, 0.36, d); } });
    // WHAT GROWS, by rank.
    const [full, last] = e.full; if (e.over < last) for (let r = 0; r < RANKS; r += 1) { const net = TSQ * 2 ** r, reach = Math.sqrt(Math.max(0, Math.min(last, full * 1.6 * 2 ** (r + 1)) ** 2 - e.over * e.over)); if (reach > 0) span(net, reach, (i, j, x, y, d) => { const away = outside(x, y, lo - 5, x + net, y + net, hi + 5); if (away && d > 6) return; const o = get(`t${r},${i},${j}`, 0.4 + (d / reach) * 1.3 + (away ? 5 : 0), { kind: 'tufts', a: [r, i, j] }, (g) => C.list('tuft', g.buf)); if (!o.o || o.o.n === 0) return; const s = { o: o.o, x, y, blades: d < 9 ? 1 : d < 24 ? 0.62 : 0.4, thin: d >= 9 }; if (!outside(x - 0.5, y - 0.5, o.lo - 0.2, x + net + 0.5, y + net + 0.5, o.hi + 0.3)) out.tufts.push(s); if (inShade(0, x, y, net)) out.shades[0].tufts.push(s); if (inShade(1, x, y, net)) out.shades[1].tufts.push({ ...s, blades: 0.3, thin: true }); }); }
    if (water) for (const p of water.parts) { const b = p.box; if (gap(b[0], b[1], 1) < 9000 && !outside(b[0], b[1], b[2] - 1, b[3], b[4], b[5] + 1)) out.water.push(p); }
    stats.wait = wanted.length; send(); forget(); return out;
  }
  function draw(cam) { const t = performance.now(); C.size(S.W, S.H, S.looks); const e = eye(cam), s = look(e); s.shades = s.shades.map((v, n) => { const k = `${e.names[n]} ${sunFor} ${version} ${S.fine}`; if (drawn[n] === k) return null; if (n === 1 && drawn[1] && !S.calm && turn - drawnAt < 20 && drawn[1].split(' ').slice(0, 2).join() === k.split(' ').slice(0, 2).join()) return null; drawn[n] = k; if (n === 1) drawnAt = turn; return v; }); const px = C.draw(e, s); stats.cpu = performance.now() - t; const g = C.took(); if (g !== null) stats.card = g; return px; }
  /** Drawn only when all of it is there: for stills, films and checks. */
  async function still(cam) { const e0 = performance.now(); let first = null; await Promise.all([columns, tones, waterAsked, sunWait]); while (C.hand(50)); for (;;) { const e = (C.size(S.W, S.H, S.looks), eye(cam)); look(e); if (first === null && stats.wait === 0 && helpers.waits() === 0) first = performance.now() - e0; if (stats.wait === 0 && helpers.waits() === 0) break; await new Promise((r) => setTimeout(r, 4)); } const t = performance.now(), px = draw(cam); if (!px) C.finish(); return { px, ms: performance.now() - t, waited: first }; }
  sunTo(S.sun); while (!C.ready()) await new Promise((r) => setTimeout(r, 10)); note('the card\'s programs');
  return { L, land, C, S, stats, draw, still, sunTo, helpers, kept, log, ready: Promise.all([columns, tones, waterAsked]).then(() => sunWait), clear: (test) => { for (const [k, o] of kept) if (test(k)) { C.drop(o.o); kept.delete(k); } } };
}
module.exports = { open, unpack, SCENES, toSun, by, DEG, clamp, smooth };
