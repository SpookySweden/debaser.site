// CROWD's checks, shown red: each plant breaks one promise in a copy of paths.ts or light.ts (the real file is never
// touched) and its check, pointed at the copy, must fail on it. Unplanted each must be green (run first).
// And R11 CRASH's (powers.ts, Temp/check-starfieldplus-crash.cjs). Run: node Temp/omega-crowd/mutate-crowd.cjs [paths|light|crash]
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
setTimeout(() => process.exit(3), 10 * 60_000).unref();

const ROOT = path.join(__dirname, '..', '..');
const OWN = (what) => path.join(ROOT, 'app', 'lib', 'backdrops', ...(what === 'crash' ? ['starfieldplus', 'powers.ts'] : ['cyclical', 'crowd', `${what}.ts`]));
const CHECK = (what) => path.join(ROOT, 'Temp', what === 'crash' ? 'check-starfieldplus-crash.cjs' : `check-cyclical-crowd-${what}.cjs`);
const ENV = (what) => (what === 'crash' ? 'POWERS_SRC' : `${what.toUpperCase()}_SRC`);

/** `swaps`: pairs of text, each changed at its first place. */
const PLANTS = {
  paths: [
    { name: 'the wrong G', swaps: [['const mu = G * mass;', 'const mu = 1.02 * G * mass;']] },
    { name: 'the starting angle dropped (the grain jumps)', swaps: [['g.m0[i] = wrap(big - es - wrap(n * t));', 'g.m0[i] = 0;']] },
    { name: 'the time it was fitted at forgotten', swaps: [['g.m0[i] = wrap(big - es - wrap(n * t));', 'g.m0[i] = wrap(big - es);']] },
    { name: 'an open orbit accepted', swaps: [['if (!(inv > 1 / WIDEST)) return false;', ''], ['const a = 1 / inv;', 'const a = 1 / Math.abs(inv);']] },
    { name: 'a lap takes the wrong time', swaps: [['const n = Math.sqrt(mu * inv * inv * inv);', 'const n = Math.sqrt(mu * inv * inv);']] },
    { name: 'it goes round the other way', swaps: [['g.plane[k + 3] = qx / ql;', 'g.plane[k + 3] = -qx / ql;']] },
    { name: 'a nearly straight line loses its last digits', swaps: [['e2 < 0.9 ? e2 :', 'true ? e2 :']] },
    { name: 'one pass only, and no finish', swaps: [['pass < 40', 'pass < 1'], ['const turned = s - d * c - h * s + k * c;', 'const turned = s;']] },
    { name: 'a planet forgets its sun', swaps: [['to[at + 1] += y;', '']] },
    { name: 'a grain goes round the wrong thing', swaps: [['const from = (parent[i] + 1) * 3;', 'const from = 0;']] },
    { name: 'the speed of a circle for every ellipse', swaps: [['const rate = n / (1 - e * c);', 'const rate = n;']] },
  ],
  light: [
    { name: 'a grain given pulling mass', swaps: [['    sx += gx * half;', '    if (np > 0) pullers.x[0] -= 1e-9 * gx;\n    sx += gx * half;']] },
    { name: "an eaten grain's mass dropped", swaps: [['if (j >= 0) pullers.ate[j] += mass;', '']] },
    { name: 'the wake limit off', swaps: [['export const WAKE_MOST = 60;', 'export const WAKE_MOST = 600;']] },
    { name: 'sleep allowed on an open orbit', swaps: [['if (fitGrain(light, i, home, parent, t) && nearEnd', 'if ((fitGrain(light, i, home, parent, t) || true) && nearEnd']] },
    { name: 'one array left out of the rewind copy (the calm)', swaps: [['for (const name of F64) light[name].set(copy.f[name]);', "for (const name of F64) if (name !== 'calm') light[name].set(copy.f[name]);"]] },
    { name: 'one array left out of the rewind copy (a pull)', swaps: [['for (const name of F64) light[name].set(copy.f[name]);', "for (const name of F64) if (name !== 'az') light[name].set(copy.f[name]);"]] },
    { name: "the rewind's own rows written over", swaps: [['  if (home.shared) {', '  if (home.key < 0) {']] },
    { name: 'the rewind leaves the ranks', swaps: [['home.rank = c.rank;', '']] },
    { name: 'a far heavy sun wakes every crowd (no cap on the reach)', swaps: [['Math.min(WAKE_SHARE, Math.cbrt(m / (3 * sun)))', 'Math.cbrt(m / (3 * sun))'], ['if (sunFar > widest + home.far) continue;', '']] },
    { name: 'its own sun wakes a crowd', swaps: [['|| pullers.key[j] === home.key) continue;', ') continue;']] },
    { name: 'what only pulls wakes a crowd', swaps: [['if (pullers.wakes[j] === 0 || ', 'if (']] },
    { name: 'the first sixty wake, not the nearest', swaps: [['if (best === most && d > bestD[best - 1]) return;', 'if (best === most) return;']] },
    { name: 'the room ignored', swaps: [['Math.min(WAKE_MOST, light.room - light.count)', 'WAKE_MOST']] },
    { name: 'a softer pull than a body feels', swaps: [['options.soft ?? 0.05', 'options.soft ?? 0.06']] },
    { name: 'the closing half kick dropped (its speed drifts)', swaps: [['    sz += gz * half;', '']] },
    { name: 'a grain goes through a sun', swaps: [['if (hit !== -1) {', 'if (hit === -5) {']] },
    { name: 'a lost grain takes its mass with it', swaps: [['light.lost += own(light, home).mass[light.row[i]];', 'own(light, home);']] },
    { name: 'asleep on a path through its sun', swaps: [['nearEnd(spare, 0) > body * CLEAR_OF', 'nearEnd(spare, 0) > -1']] },
    { name: 'asleep beside what would wake it', swaps: [['&& !stirring(light, i, home, parent, pullers)', '']] },
    { name: 'asleep on a path of another time', swaps: [['home.m, t);\n  }', 'home.m, t + 0.01);\n  }']] },
    { name: 'never asleep', swaps: [['export const REST_SECONDS = 2;', 'export const REST_SECONDS = 2000;']] },
    { name: 'a moving sun leaves its grains behind', swaps: [['light.vx[i] = home.vx + state[3];', 'light.vx[i] = state[3];']] },
    { name: 'a ring grain forgets its planet', swaps: [['if (light.parent[i] >= 0) {', 'if (light.parent[i] >= 99) {']] },
    { name: 'a sun grows and its paths do not', swaps: [['if (home.gone || Math.abs(mass / home.fitted - 1) < REFIT_FROM) return;', 'return;']] },
    { name: 'a sun grows and its sleepers jump', swaps: [['state[5], mass, t)) continue;', 'state[5], mass, t + 1)) continue;']] },
    { name: "a gone sun's crowd never hears", swaps: [['  home.gone = true;', '  home.gone = true;\n  if (home.gone) return;']] },
    { name: 'the room comes down and the calmest are lost', swaps: [['if (home === undefined || !rest(light, i, home, t)) continue;', 'if (home !== undefined) continue;']] },
    { name: 'another sun never takes a grain', swaps: [['if (!calm && to !== undefined && to !== home', 'if (calm && to !== undefined && to !== home']] },
    { name: 'every disturbed system kept for ever', swaps: [['export const KEEP_HOMES = 64;', 'export const KEEP_HOMES = 6400;']] },
    { name: 'a random number', swaps: [['  light.frame += 1;', '  light.frame += 1 + 0 * Math.random();']] },
  ],
  crash: [
    { name: "asked about a hole's swallow", swaps: [['const [hole, food] = a.kind === HOLE', 'if (sb.crash) sb.crash(sb, a.m >= b.m ? a : b, a.m >= b.m ? b : a, true);\n        const [hole, food] = a.kind === HOLE']] },
    { name: 'never asked', swaps: [['if (sb.crash && a.alive', 'if (sb.edge === -1 && sb.crash && a.alive']] },
    { name: 'its yes ignored (sparks as well)', swaps: [['handled = true;\n        continue;', 'handled = true;']] },
    { name: 'its no taken for yes', swaps: [['        handled = true;\n        continue;\n      }', '        handled = true;\n        continue;\n      }\n      if (sb.crash) continue;']] },
    { name: 'the lighter named first', swaps: [['sb.crash(sb, big, small, fast)', 'sb.crash(sb, small, big, fast)']] },
    { name: 'told slow for fast', swaps: [['sb.crash(sb, big, small, fast)', 'sb.crash(sb, big, small, !fast)']] },
    { name: 'only fast crashes asked about', swaps: [['if (sb.crash && a.alive', 'if (fast && sb.crash && a.alive']] },
    { name: 'only slow crashes asked about', swaps: [['if (sb.crash && a.alive', 'if (!fast && sb.crash && a.alive']] },
    { name: 'what it adds meets at once', swaps: [['const met = free.length;', 'const met = 1e9;']] },
    { name: 'a body it killed meets on, as one to ask about', swaps: [['if (handled && !a.alive) break;', ''], ['if (sb.crash && a.alive', 'if (sb.crash']] },
    { name: 'a body it killed meets on, by the old rule', swaps: [['if (handled && !a.alive) break;', '']] },
    { name: 'past the end of the list at the cap', swaps: [['i < met && i < free.length', 'i < met'], ['j < met && j < free.length', 'j < met']] },
    { name: 'CLEAR takes the hook', swaps: [['  sb.touched = false;\n}', '  sb.touched = false;\n  sb.crash = null;\n}']] },
    { name: 'with no hook, the guard against one already gone (a crash is not what it was)', swaps: [['if (handled && !a.alive) break;', 'if (!a.alive) break;']] },
    { name: 'with no hook, one roll more', swaps: [['if (sb.crash && a.alive', 'if (!sb.crash) random();\n      if (sb.crash && a.alive']] },
    { name: 'a slow speed shatters (a crash is not what it was)', swaps: [['const SHATTER = 22;', 'const SHATTER = 3;']] },
  ],
};

const only = process.argv[2];
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'crowd-plant-'));
let bad = 0;
let total = 0;
try {
  for (const what of Object.keys(PLANTS)) {
    if (only && only !== what) continue;
    const source = fs.readFileSync(OWN(what), 'utf8').replace(/\r\n/g, '\n');
    const plant = path.join(dir, `${what}.ts`);
    const check = CHECK(what);
    const run = (src) => spawnSync(process.execPath, [check], { encoding: 'utf8', env: { ...process.env, [ENV(what)]: src } });
    const base = run(OWN(what));
    console.log(`${base.status === 0 ? 'green' : 'RED  '}  ${what}, unplanted: ${(base.stdout + base.stderr).split('\n').find((l) => l.trim()) ?? ''}`);
    if (base.status !== 0) {
      bad += 1;
      continue;
    }
    for (const p of PLANTS[what]) {
      total += 1;
      let text = source;
      const missing = p.swaps.find(([from]) => !text.includes(from));
      if (missing) {
        console.log(`MISSING ${what}: ${p.name}: "${missing[0]}"`);
        bad += 1;
        continue;
      }
      for (const [from, to] of p.swaps) text = text.replace(from, () => to);
      fs.writeFileSync(plant, text);
      const r = run(plant);
      const why = /AssertionError[^:]*: ([^\n]*)/.exec(r.stderr)?.[1] ?? r.stderr.split('\n').find((l) => l.trim()) ?? '';
      const red = r.status !== 0 && /AssertionError/.test(r.stderr);
      if (!red) bad += 1;
      console.log(`${red ? 'red' : r.status === 0 ? 'STILL GREEN' : 'FELL OVER'}  ${what}: ${p.name}: ${why.slice(0, 130)}`);
    }
  }
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log(bad === 0 ? `mutate-crowd: unplanted green, all ${total} plants turned their check red` : `mutate-crowd: ${bad} problem(s)`);
process.exit(bad === 0 ? 0 : 1);
