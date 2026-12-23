// The air by itself against four real worlds, and its tipping points: node Temp/planet-hand/test-air.cjs [--plant noblanket]
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
let code = fs.readFileSync(path.join(__dirname, 'air.js'), 'utf8');
if (process.argv.includes('noblanket')) { const was = code; code = code.replace('return 5.1 * root(q)', 'return 0 * root(q)'); if (was === code) throw new Error('plant'); }
const box = { module: { exports: {} }, Math }; vm.runInNewContext(code, box);
const { makeAir, AIRS } = box.module.exports;
let bad = 0; const is = (ok, w) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${w}`); if (!ok) bad += 1; };
const REAL = { EARTH: [288, 12, 1.014], VENUS: [737, 40, 92], MARS: [214, 12, 0.0064], TITAN: [93.7, 8, 1.47] };
const put = (n, more = {}) => makeAir({ ...AIRS[n], ...more });
for (const n of Object.keys(REAL)) {
  const a = put(n); a.warmth.fill(REAL[n][0]); a.settle(); const [T, off, p] = REAL[n];
  is(Math.abs(a.mean() - T) < off, `${n}: ${a.mean().toFixed(0)} K (real ${T}), ${(a.press() / 1e5).toPrecision(3)} bar (real ${p}), belts ${Array.from(a.warmth, (t) => t.toFixed(0)).join(' ')}, water boils at ${a.boils() ? (a.boils() - 273.15).toFixed(0) + ' C' : 'no liquid water'}, dry ice ${(a.capCo2 / (a.capCo2 + a.co2 || 1) * 100).toFixed(0)}%, breathe: ${a.breathe()}`);
}
const earth = (more) => { const a = put('EARTH', more); a.settle(); return a; };
const now = earth().mean(), twice = earth({ co2: 13200 }).mean();
is(twice - now > 1.5 && twice - now < 5, `twice the carbon dioxide: ${(twice - now).toFixed(1)} K warmer (2.5 to 4 in the real studies)`);
let froze = 0; for (let s = 1; s > 0.7; s -= 0.02) { if (earth({ sun: 1361 * s }).mean() < 245) { froze = s; break; } }
is(froze > 0.75 && froze < 0.97, `less and less sun: all ice at ${(froze * 100).toFixed(0)}% of it (90 to 94% in models)`);
if (froze) { const a = earth({ sun: 1361 * froze }); a.sun = 1361 * (froze + 0.04); a.settle(); is(a.mean() < 255, `and it stays ice when the sun comes back a little: ${a.mean().toFixed(0)} K`); let c = 6600; while (c < 2e7) { a.co2 = Math.round(c); a.settle(1500); if (a.mean() > 275) break; c *= 1.5; } is(c < 2e7, `carbon dioxide thaws it at ${((c / 1000 * 9.81) / 1e5).toFixed(2)} bar (0.13 or more in the studies)`); }
let ran = 0; for (let s = 1; s < 1.6; s += 0.02) { if (earth({ sun: 1361 * s }).mean() > 400) { ran = s; break; } }
is(ran > 1.01 && ran < 1.4, `more and more sun: it runs away at ${(ran * 100).toFixed(0)}% (104 to 110% in models)`);
{ const a = put('MARS', { co2: 167000 * 60 }); a.warmth.fill(230); a.settle(); console.log(`     Mars with 60 times its air: ${a.mean().toFixed(0)} K, ${(a.press() / 1e5).toFixed(2)} bar, breathe: ${a.breathe()}`); }
const t0 = process.hrtime.bigint(); const e = put('EARTH'); e.settle(10000); console.log(`     one round of the air: ${(Number(process.hrtime.bigint() - t0) / 1e10).toFixed(4)} ms`);
process.exitCode = bad ? 1 : 0;
