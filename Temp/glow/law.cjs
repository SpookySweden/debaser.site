/*
 * DOTS AND GLOW: the law asked of whole universes, no pictures.
 *   lawIn(n)                       { cycle, G, meetings, ask(patch, minute, met = true), kinds }
 *   node Temp/glow/law.cjs         the shares of cycles 456 and 460, minutes 12 to 57 (each third galaxy; the bench's own count)        [--n 456] [--also: half and twice as thick]
 *   node Temp/glow/law.cjs --life <patch> [--n 456]     one galaxy's life
 *   node Temp/glow/law.cjs --find                       a long-lived spiral for the film; two of one age, one torn and one that met nobody; a knot with dotted and full ones
 */
'use strict';
const { loader } = require('../no-hitch/kit.cjs'), path = require('node:path'), { spawn } = require('node:child_process'), ROOT = path.join(__dirname, '..', '..'), opt = (n, or) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? or : process.argv[i + 1]; };
function lawIn(n, { detail = 'high', plants = [], L = loader(ROOT, plants) } = {}) {
  const [G, R, M, P, PM] = ['cyclical/glow.ts', 'cyclical/rails.ts', 'cyclical/great.ts', 'cyclical/places.ts', 'cyclical/pair-map.ts'].map(L), cycle = R.makeCycle(0, n, { detail }), meetings = M.meetingsOf(cycle), rails = R.patchRailsOf(cycle), kind = P.placesOf(cycle).kind;
  return { L, G, R, cycle, meetings, rails, kindOf: (p) => P.KIND_IDS[kind[p]], ask: (p, minute, met = true) => G.glowOf(cycle, p, minute / 60, met ? meetings : null, (m, q) => PM.passOf(cycle, m, q)), lit: (p, minute) => rails.ignite[p] < minute / 60 && rails.swallow[p] > minute / 60 };
}
/** [dotted, between, full] of each kind and of all, added up over the minutes. */
function shares(U, n, minutes, each = 3) {
  const sum = {}; for (const minute of minutes) for (let p = n % each; p < U.rails.n; p += each) if (U.lit(p, minute)) { const { glow } = U.ask(p, minute), k = glow < 0.35 ? 0 : glow > 0.8 ? 2 : 1; for (const kind of ['all', U.kindOf(p)]) (sum[kind] ??= [0, 0, 0])[k] += 1; }
  return sum;
}
const said = (c) => { const all = c[0] + c[1] + c[2]; return c.map((v) => `${Math.round((100 * v) / Math.max(1, all))}`.padStart(3)).join(' /'); };
module.exports = { lawIn, shares, said };
if (require.main !== module) return;
const n = Number(opt('n', 456));
if (opt('life')) { const U = lawIn(n), p = Number(opt('life')); console.log(U.kindOf(p), 'lit', (U.rails.ignite[p] * 60).toFixed(1), 'tau', (U.rails.tau[p] * 60).toFixed(1), 'taken', (U.rails.swallow[p] * 60).toFixed(1), 'meets', U.meetings.filter((m) => m.i === p || m.j === p).map((m) => `${(m.start * 60).toFixed(1)} a ${U.kindOf(m.i === p ? m.j : m.i)}`).join(', ')); for (let m = Math.ceil(U.rails.ignite[p] * 60); m < Math.min(58, U.rails.swallow[p] * 60); m += 1) { const l = U.ask(p, m), a = U.ask(p, m, false); console.log(m, l.gas.toFixed(3), l.dust.toFixed(3), l.glow.toFixed(3), 'met nobody', a.glow.toFixed(3)); } }
else if (process.argv.includes('--find')) {
  const U = lawIn(n), N = U.rails.n, sp = Array.from({ length: N }, (_, p) => p).filter((p) => U.kindOf(p) === 'spiral');
  const lives = sp.map((p) => { const t0 = U.rails.ignite[p] * 60 + 0.3; if (!(U.rails.swallow[p] * 60 > 42) || t0 > 30) return null; const g = [t0, t0 + 1, t0 + 2, t0 + 3, t0 + 8, Math.min(50, U.rails.swallow[p] * 60 - 0.5)].map((m) => U.ask(p, m).glow), top = Math.max(...g); return { p, t0, g, s: top - g[0] * 0.5 - g[5] }; }).filter(Boolean).sort((a, b) => b.s - a.s).slice(0, 6); for (const l of lives) console.log('life', l.p, l.t0.toFixed(1), l.g.map((v) => v.toFixed(2)).join(' '));
  const met = new Set(U.meetings.flatMap((m) => [m.i, m.j])), xOf = (p, m) => (m / 60 - U.rails.ignite[p]) / U.rails.tau[p]; let best = [];
  for (const minute of [20, 22, 24, 26]) { const l = sp.filter((p) => U.lit(p, minute)).map((p) => ({ p, x: xOf(p, minute), l: U.ask(p, minute), met: met.has(p) })).filter((o) => o.x > 0.4 && o.x < 2), alone = l.filter((o) => !o.met && o.l.glow > 0.8), torn = l.filter((o) => o.met && U.ask(o.p, minute, false).glow > 0.8 && o.l.glow < 0.4); for (const t of torn) for (const a of alone) if (Math.abs(a.x - t.x) < 0.02) best.push({ minute, t, a, s: a.l.glow - t.l.glow }); }
  best.sort((a, b) => b.s - a.s); for (const b of best.slice(0, 6)) console.log('pair', b.minute, 'torn', b.t.p, b.t.l.glow.toFixed(2), 'alone', b.a.p, b.a.l.glow.toFixed(2), 'x', b.t.x.toFixed(2), b.a.x.toFixed(2));
} else if (opt('one')) { const [c, minute] = opt('one').split('@').map(Number), L = loader(ROOT), G = L('cyclical/glow.ts'), U = lawIn(c, { L }); const out = {}; for (const thick of process.argv.includes('--also') ? [3, 1.5, 6] : [3]) { G.GLOW.thick = thick; out[thick] = shares(U, c, minute === 0 ? Array.from({ length: 16 }, (_, k) => 12 + 3 * k) : [minute]); } process.stdout.write(JSON.stringify(out)); }
else (async () => {
  const cycles = opt('n') ? [n] : [456, 460], jobs = cycles.map((c) => `${c}@0`), got = await Promise.all(jobs.map((j) => new Promise((r) => { const p = spawn(process.execPath, [__filename, '--one', j, ...(process.argv.includes('--also') ? ['--also'] : [])], { stdio: ['ignore', 'pipe', 'inherit'] }); let s = ''; p.stdout.on('data', (d) => (s += d)); p.on('close', () => r(JSON.parse(s))); })));
  console.log('in 100: dotted (under 35 glow) / between / full (over 80)'); got.forEach((g, k) => { for (const [thick, by] of Object.entries(g)) for (const [kind, c] of Object.entries(by)) console.log(`${jobs[k].slice(0, 3)} thick ${thick} ${kind.padEnd(7)}${said(c)}`); });
})();
