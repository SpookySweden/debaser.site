/*
 * WHEN IS A PICTURE MADE AHEAD TOO OLD? Made at some places of the way of `ride.cjs`, laid from places before and beyond, each held against the truth there; and by what rule one could have known it.
 *   node Temp/nebula-near/old.cjs gather [cloud=0,1] [rolls=20,24,28;22,26,30 (a hand each)]      into Temp/shots/near/old-<cloud>-<roll>.json, on all the computer's hands
 *   node Temp/nebula-near/old.cjs judge
 */
const fs = require('node:fs'), os = require('node:os'), path = require('node:path'), { spawn } = require('node:child_process'), { ROOT } = require('../nebula-body/world.cjs');
const [what, ...rest] = process.argv.slice(2), opt = Object.fromEntries(rest.map((a) => a.split('='))), OUT = path.join(ROOT, 'Temp/shots/near'), [W, H] = [300, 162], ONS = [-0.25, -0.12, 0, 0.06, 0.12, 0.2, 0.3, 0.42];
if (what === 'gather' && opt.one === undefined) {
  const jobs = (opt.cloud ?? '0,1').split(',').flatMap((c) => (opt.rolls ?? '20,24,28;22,26,30').split(';').map((r) => `${c}-${r}`)), go = () => { const one = jobs.shift(); if (one) spawn(process.execPath, [__filename, 'gather', `one=${one}`], { stdio: 'inherit' }).on('exit', go); };
  for (let k = 0; k < os.cpus().length; k += 1) go();
} else if (what === 'gather') {
  const { ride, truthOf } = require('./ride.cjs'), [cloud, roll] = opt.one.split('-');
  const rolls = roll.split(',').map(Number);
  ride({ told: '0', blind: '1', rest: 0, wait: 2, size: `${W}x${H}`, cloud }, (p, i) => {
    if (!rolls.includes(i.n)) return;
    const { L, it } = p, of = (n) => L.of(`starfieldplus/nebula/${n}.ts`), [V, K, MK] = [of('volume'), of('kept'), of('makers')], eye = p.eyeAt(), f = eye.focal, E = L.of('engine.ts'), S = L.of('seeing/layers.ts');
    void E;
    const v = V.finish(MK.makeNebula({ ...it.making, side: 96 })); V.finish(V.lightVolume(v, it.ageAt(p.hour()), (k) => it.on[k]));
    p.inks ??= { eye: S.eyeOf('natural', p.palette), ground: p.env.ground & 0xffffff, expose: 1 };
    const fr = K.front(eye, W / 2 / f, H / 2 / f, 1.42, 150), tiles = V.finish(K.paintDeep({ v, on: it.on, x: eye.x, y: eye.y, z: eye.z }, fr, p.inks, 1, { near: true, inside: true, cell: 1 / (2 * f) })), cards = [];
    // (Every third dot of each depth: where its gas is, from where it was made; its light, what it hides, what is left of it by those before it; whether on the screen.)
    const gas = [];
    for (let y = 2; y < fr.h; y += 4) for (let x = 2; x < fr.w; x += 4) { let left = 1; const o = y * fr.w + x, a = fr.left + ((x + 0.5) / fr.w) * fr.wide, b = fr.low + ((y + 0.5) / fr.h) * fr.high; for (let k = tiles.length - 1; k >= 0; k -= 1) { const t = tiles[k], u = t.under[o], hides = (t.over[o] >>> 24) / 255, light = Math.max(u & 255, (u >>> 8) & 255, (u >>> 16) & 255) / 255, near = K.nearAt(t, x, y); if (hides > 0 || light > 0) gas.push([a, b, 1 / near, light, hides, left, k].map((q) => Number(q.toFixed(3)))); left *= 1 - hides; } }
    const light = (px) => { const B = 3, o = []; for (let j = 0; j + B <= H; j += B) for (let k = 0; k + B <= W; k += B) { const s = [0, 0, 0]; for (let y = 0; y < B; y += 1) for (let q2 = 0; q2 < B; q2 += 1) { const q = px[(j + y) * W + k + q2]; s[0] += q & 255; s[1] += (q >>> 8) & 255; s[2] += (q >>> 16) & 255; } o.push(...s); } return o; }, rows = [];
    for (const on of ONS) {
      const c = { ...eye, x: eye.x + eye.fx * on, y: eye.y + eye.fy * on, z: eye.z + eye.fz * on }, was = p.eyeAt; p.eyeAt = () => c; const b = light(truthOf(p)); p.eyeAt = was;
      const s = new Int32Array(W * H); K.lay(s, W, H, c, tiles, eye.x, eye.y, eye.z, 0, 256, 0, 1, { light: 1, hides: 1, scattered: true, ground: p.env.ground & 0xffffff, big: 0, full: true });
      const a = light(Uint32Array.from(s, (q) => ((q & 0xffffff) === 0 ? p.env.ground : q & 0xffffff))), sum = b.reduce((n, q) => n + q, 0);
      rows.push({ on, other: (100 * a.reduce((n, q, m) => n + Math.abs(q - b[m]), 0)) / sum, light: sum / b.length });
    }
    fs.writeFileSync(path.join(OUT, `old-${cloud}-${i.n}.json`), JSON.stringify({ off: i.off, across: W / 2 / f, up: H / 2 / f, rows, gas }));
    console.log(`${cloud}-${i.n} ${i.off.toFixed(2)} off: ${rows.map((r) => `${r.on}: ${r.other.toFixed(0)}`).join('  ')}`);
    if (i.n === Math.max(...rolls)) process.exit(0);
  });
  process.exit(0);
} else {
  const all = fs.readdirSync(OUT).filter((f) => /^old-.*json$/.test(f)).map((f) => ({ name: f.slice(4, -5), ...JSON.parse(fs.readFileSync(path.join(OUT, f), 'utf8')) }));
  const RULES = { way: (g, on, d) => Math.abs(on) };
  const weigh = { cover: (l, h, left) => left * Math.max(l, h), light: (l, h, left) => left * l, both: (l, h, left) => left * (l + 0.3 * h) };
  for (const [wn, wf] of Object.entries(weigh)) for (const grown of [1.3, 1.5, 2]) for (const wide of [1, 1.42]) RULES[`${wn} ${grown} ${wide === 1 ? 'screen' : 'frame'}`] = (gas, on, d) => { let [bad, sum] = [0, 0]; const go = Math.abs(on); for (const [a, b, far, l, h, left] of gas) { if (Math.abs(a) > d.across * wide || Math.abs(b) > d.up * wide) continue; const w = wf(l, h, left); sum += w; if (far - go <= 0 || far / (far - go) > grown) bad += w; } return bad / sum; };
  RULES.speed = (gas, on, d) => { let [s, n] = [0, 0]; for (const [a, b, far, l, h, left] of gas) { if (Math.abs(a) > d.across || Math.abs(b) > d.up) continue; const w = left * Math.max(l, h); n += w; s += w * Math.min(1, Math.abs(on) / far); } return s / n; };
  const rank = (l) => { const o = l.map((q, k) => [q, k]).sort((a, b) => a[0] - b[0]), r = []; o.forEach(([, k], n) => { r[k] = n; }); return r; }, corr = (a, b) => { const [x, y] = [rank(a), rank(b)], m = (x.length - 1) / 2; let [p, q, r] = [0, 0, 0]; x.forEach((v, k) => { p += (v - m) * (y[k] - m); q += (v - m) ** 2; r += (y[k] - m) ** 2; }); return p / Math.sqrt(q * r); };
  for (const [side, take] of [['on', (r) => r.on >= 0], ['before', (r) => r.on <= 0]]) for (const [name, f] of Object.entries(RULES)) { const pts = all.flatMap((d) => d.rows.filter((r) => take(r) && r.light > 6).map((r) => [f(d.gas, r.on, d), r.other - d.rows.find((q) => q.on === 0).other])); const good = pts.filter((q) => q[1] <= 14).map((q) => q[0]).sort((a, b) => a - b), bad = pts.filter((q) => q[1] > 14).map((q) => q[0]).sort((a, b) => a - b); let best = [Infinity, 0]; for (const cut of pts.map((q) => q[0])) { const n = good.filter((q) => q > cut).length + bad.filter((q) => q <= cut).length; if (n < best[0]) best = [n, cut]; } console.log(`${side.padEnd(7)}${name.padEnd(20)} goes with the error ${corr(pts.map((q) => q[0]), pts.map((q) => q[1])).toFixed(2)}; best cut ${best[1].toFixed(3)} gets ${best[0]} of ${pts.length} wrong`); }
}
