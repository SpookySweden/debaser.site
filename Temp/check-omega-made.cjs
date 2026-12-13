// check-omega-made (GALAXY-MEANING M3, STARFIELD's one change, 2026-12-12): `makeBodies` draws its three numbers (spin, metal,
// pattern) for every planet the universe made, in the order it made the systems, so a system re-dealt poorer (planets let go,
// each kept one carrying `made`) or swapped to another place (carrying `from`) moves nobody's numbers.
//
// Claims:
//   1. UNSET: the universe as made gives every body as it was, number for number (a fingerprint of every body's kind, spin,
//      axis, pattern and lock, pinned from the code before M3).
//   2. RE-DEALT: every third system keeps only some of its planets (each with `made`, the system with `made`), and two pairs of
//      systems swap places (each with `from`): every kept planet's kind, spin, axis, pattern and lock are its own as made,
//      and every untouched system's bodies are as they were.
// Plant: the code before M3 (draws three numbers a planet as listed): claim 2 fails.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const REPO = process.cwd();
const OUT_DIR = path.join(REPO, 'Temp', 'made-out');
fs.rmSync(OUT_DIR, { recursive: true, force: true });
const lib = path.join(REPO, 'app', 'lib');
execFileSync(process.execPath, [require.resolve('typescript/bin/tsc'), path.join(lib, 'backdrops', 'starfieldplus', 'bodies.ts'),
  '--outDir', OUT_DIR, '--rootDir', lib, '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop', '--strict'], { stdio: 'inherit' });
const B = require(path.join(OUT_DIR, 'backdrops', 'starfieldplus', 'bodies.js'));
const U = require(path.join(OUT_DIR, 'backdrops', 'starfieldplus', 'universe.js'));

const own = (b) => [b.kind, b.spin.toFixed(9), b.axis.toFixed(9), b.pattern, b.locked === true ? 1 : 0].join(',');
const planetsOf = (sb) => sb.bodies.filter((b) => b.moon < 0);
const fingerprint = (all) => {
  let h = 2166136261;
  for (const sb of all) for (const b of sb.bodies) for (const c of `${b.id}:${own(b)};`) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return h.toString(16);
};

const universe = U.makeUniverse();
const whole = B.makeBodies(universe);
const fails = [];

// 1. UNSET.
const print = fingerprint(whole);
console.log(`  the universe as made: ${whole.length} systems, ${whole.reduce((n, sb) => n + sb.bodies.length, 0)} bodies, fingerprint ${print}`);
if (print !== FINGERPRINT()) fails.push(`1. UNSET: the bodies changed (fingerprint ${print}, pinned ${FINGERPRINT()})`);

// 2. RE-DEALT and swapped.
const ODD = new Set([0, 3, 7, 14, 29]);
const dealt = universe.map((sys, k) => {
  if (ODD.has(k) || k % 3 !== 1 || sys.planets.length < 2) return sys;
  // Keep every other planet, from the second (so every kept one's place moves).
  const kept = sys.planets.map((planet, p) => ({ ...planet, made: p })).filter((_, p) => p % 2 === 1);
  return { ...sys, planets: kept, made: sys.planets.length };
});
const swaps = [[40, 41], [100, 250]];
for (const [a, b] of swaps) {
  const [sa, sb] = [{ ...dealt[a], from: a }, { ...dealt[b], from: b }];
  [dealt[a], dealt[b]] = [sb, sa];
}
const after = B.makeBodies(dealt);
let compared = 0;
let reDealt = 0;
after.forEach((sbNow, k) => {
  const sys = dealt[k];
  const was = whole[sys.from ?? k];
  const wasPlanets = planetsOf(was);
  planetsOf(sbNow).forEach((body, p) => {
    const at = sys.planets[p].made ?? p;
    const before = wasPlanets[at];
    compared += 1;
    if (own(body) !== own(before)) fails.push(`2. RE-DEALT: system ${k} (made as ${sys.from ?? k}) planet ${p} (made ${at}): ${own(body)} against ${own(before)} as made`);
  });
  if (sys.made !== undefined) reDealt += 1;
});
console.log(`  re-dealt ${reDealt} systems, swapped ${swaps.length} pairs: ${compared} kept planets compared with themselves as made`);
assert.ok(reDealt > 50 && compared > 500, `the re-deal touched enough (${reDealt} systems, ${compared} planets)`);

if (fails.length > 0) console.log(fails.slice(0, 6).map((f) => `  ${f}`).join('\n') + (fails.length > 6 ? `\n  ... and ${fails.length - 6} more` : ''));
fs.rmSync(OUT_DIR, { recursive: true, force: true });
assert.equal(fails.length, 0, fails.slice(0, 3).join(' | '));
console.log('check-omega-made: the universe as made is unchanged; a re-dealt or swapped world keeps its spin, metal, pattern and turn');

/** The fingerprint of the universe's bodies from the code before M3 (bodies.ts at a095e657). */
function FINGERPRINT() {
  return 'd039c3aa';
}
