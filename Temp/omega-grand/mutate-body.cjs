// OMEGA GRAND part 2 and 9's check, shown red: each plant breaks one promise in a copy of body.ts or grains.ts (the real
// files are never touched) and Temp/check-starfieldplus-body.cjs, pointed at the copy, must fail on it. Unplanted it must be green
// (run first). Run: node Temp/omega-grand/mutate-body.cjs [a word of the plants wanted]
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
setTimeout(() => process.exit(3), 25 * 60_000).unref();

const ROOT = path.join(__dirname, '..', '..');
const OWN = (what) => path.join(ROOT, 'app', 'lib', 'backdrops', what === 'grains' ? 'cyclical' : 'starfieldplus', `${what}.ts`);
const CHECK = path.join(ROOT, 'Temp', 'check-starfieldplus-body.cjs');

/** File, name, then pairs of text, each changed at its first place. */
const PLANTS = [
  ['body', 'the near cut removed', ['if (d2 < near2) continue;', '']],
  ['body', 'grains at the sun you are at', ['Math.max(least, BODY_SHARE *', 'Math.max(least, 0 *']],
  ['body', 'they come in at once', ['if (d2 < whole2) fade =', 'if (d2 < 0) fade =']],
  ['body', "grains on the band's fixed plane", ['let dx = x[n] - cx;', 'let dx = x[n];'], ['let dy = y[n] - cy;', 'let dy = y[n];'], ['let dz = z[n] - cz;', 'let dz = z[n];']],
  ['body', 'piling up off', ['const PILE = [2, 4, 8] as const;', 'const PILE = [999, 999, 999] as const;']],
  ['body', 'near ones no brighter', ['const CLOSER = 1.6;', 'const CLOSER = 0;']],
  ['body', 'dust hides what is before it too', ['shut[t] > 0 && depth > shutAt[t]', 'shut[t] > 0']],
  ['body', 'dust hides nothing', ['const DUST = 0.85;', 'const DUST = 0;']],
  ['body', 'the haze over lit cells', ['      if (pixels[i] !== 0) continue;\n      const p =', '      const p =']],
  ['body', "the haze off the band's cells", ['for (let sx = (sy >> 1) & 1; sx < w; sx += 2)', 'for (let sx = 0; sx < w; sx += 2)']],
  ['body', 'its colours not told', ['for (const c of hazeInks) into.push(c);', 'for (const c of hazeInks.slice(1)) into.push(c);']],
  ['body', 'the haze all gold', ['[r, g, b] = [(r - grey) / most, (g - grey) / most, (b - grey) / most];', '[r, g, b] = [1, 0.7, 0.2];']],
  ['body', 'nothing bent', ['const bend = grand.on ? (view.bend ?? 1) : 0;', 'const bend = 0;']],
  ['body', 'what is before the hole bent too', ['if (toward > holeAt) {', 'if (toward > 0) {'], ['const share = (bend * (toward - holeAt)) / toward;', 'const share = bend;']],
  ['body', 'a bubble round the hole', ['const SOFT = 0.4;', 'const SOFT = 0;'], ['const TWIN_SOFT = 0.3;', 'const TWIN_SOFT = 0;']],
  ['body', 'the bend never eased', ['const bend = grand.on ? (view.bend ?? 1) : 0;', 'const bend = grand.on ? 1 : 0;']],
  ['body', 'the nearest go quiet', ['|| d <= nearest[NEAREST - 1] ? 0', '? 0']],
  ['body', 'the hottest go quiet', ['systems[k].heat >= hot || d <=', 'd <=']],
  ['body', 'none go quiet', ['Math.max(0, Math.min(1, (d - QUIET_FROM) / (QUIET - QUIET_FROM)))', '0']],
  ['body', 'grains by a sun put out', ['sun === 0 ? ink : mix(', 'false ? ink : mix(']],
  ['body', 'grains by a sun not its own colour', ['mix(ink, sun, STAIN[g] * stain)', 'ink']],
  ['body', 'all of them from outside', ['if (far !== undefined && far[n] === 0 &&', 'if (false &&']],
  ['body', 'gone from outside at once', ['const gone = Math.round(outside * 256);', 'const gone = 256;']],
  ['body', "the suns' colours from outside", ['(1 - Math.round(outside * 8) / 8) ** 2', '1']],
  ['body', 'too few from outside', ['count / (1 - outside * (1 - share))', 'count']],
  ['grains', 'as many between the arms', ['const FAR_BETWEEN = 0.13;', 'const FAR_BETWEEN = 0.6;']],
  ['body', 'the crowd stands', ['if (heart <= 0 || clock === 0) return 0;', 'return 0;']],
  ['body', 'all of it wheels alike', ['const pace = WHEEL * ((edge / r) ** 1.5 - WHEEL_OUT ** -1.5);', 'const pace = k > 200 ? 0 : 0.06;']],
  ['body', 'haze from outside', [' * view.light * (1 - outside);', ' * view.light;']],
  ['body', 'from outside no brighter', ['(OUT_TONES[n] - t) * outside', '0']],
  ['grains', 'a gulf round the heart', ['const CROWD_BULGE = 0.55;', 'const CROWD_BULGE = 0;'], ['const CROWD_GIANT = 0.16;', 'const CROWD_GIANT = 0;']],
  ['grains', "as thick under the hole's own stars", ['export const UNDER = 0.3;', 'export const UNDER = 1;']],
  ['grains', 'the crowd on one side of it', ['return [dx * r, dy * r * 0.6, dz * r];\n  };\n  /** A place in one', 'return [Math.abs(dx * r), dy * r * 0.6, dz * r];\n  };\n  /** A place in one']],
  ['grains', 'the lane removed', ['return inside > LANE.from && inside < LANE.to;', 'return false;']],
  ['grains', 'Math.random', ['const random = seeded((seed ^ 0x6b43a9b5) >>> 0);', 'const random = Math.random;']],
  ['grains', 'as many lit brightest', ['lit < GRAIN_SHARE[0] ? 0', 'lit < 0.5 ? 0']],
  ['grains', 'the lights at the end of the list', ['const lit = frac(i * PLASTIC + 0.5);', 'const lit = i / n;']],
  ['grains', 'strewn evenly', ['const BULGE = 0.26;', 'const BULGE = 0;'], ['const ARMS = 0.79;', 'const ARMS = 0;'], ['const way = t ** 0.5;', 'const way = t ** 0.33;'], ['const y = normal() * (h < 0.75 ? 30 : 80) * g;', 'const y = normal() * 900 * g;']],
  ['grains', "stars in the heart's dark", ['export const HEART_CLEAR = 11;', 'export const HEART_CLEAR = 3;']],
  // THE HOLE IS FAR (2026-12-24):
  ['grains', 'a grain of the crowd in the hole', ['if (r < least || inLane(x, z)) continue;', 'if (inLane(x, z)) continue;']],
  ['grains', 'those moved in to it all on one side', ['      out.x[i] = x;\n      out.y[i] = up * r', '      out.x[i] = Math.abs(x);\n      out.y[i] = up * r']],
  ['grains', 'the crowd not moved in to it', ['const CUSP_SHARE = 0.6;', 'const CUSP_SHARE = 0;']],
  ['grains', 'lit by a sun too far', ['export const LIT_REACH = 300;', 'export const LIT_REACH = 700;']],
  ['grains', 'lit by any sun, not the nearest', ['if (d2 >= best[i]) continue;', 'if (d2 >= LIT_REACH * LIT_REACH) continue;']],
];

const only = process.argv[2];
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'body-plant-'));
const run = (env) => spawnSync(process.execPath, [CHECK], { encoding: 'utf8', env: { ...process.env, ...env } });
let bad = 0;
let total = 0;
try {
  const base = run({});
  console.log(`${base.status === 0 ? 'green' : 'RED  '}  unplanted: ${(base.stdout + base.stderr).split('\n').find((l) => l.trim()) ?? ''}`);
  if (base.status !== 0) bad += 1;
  else
    for (const [what, name, ...swaps] of PLANTS) {
      if (only && !name.includes(only)) continue;
      total += 1;
      let text = fs.readFileSync(OWN(what), 'utf8').replace(/\r\n/g, '\n');
      const missing = swaps.find(([from]) => !text.includes(from));
      if (missing) {
        console.log(`MISSING ${what}: ${name}: "${missing[0]}"`);
        bad += 1;
        continue;
      }
      for (const [from, to] of swaps) text = text.replace(from, () => to);
      const plant = path.join(dir, `${what}.ts`);
      fs.writeFileSync(plant, text);
      const r = run({ [`${what.toUpperCase()}_SRC`]: plant });
      const why = /AssertionError[^:]*: ([^\n]*)/.exec(r.stderr)?.[1] ?? r.stderr.split('\n').find((l) => l.trim()) ?? '';
      const red = r.status !== 0 && /AssertionError/.test(r.stderr);
      if (!red) bad += 1;
      console.log(`${red ? 'red' : r.status === 0 ? 'STILL GREEN' : 'FELL OVER'}  ${what}: ${name}: ${why.slice(0, 130)}`);
    }
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log(bad === 0 ? `mutate-body: unplanted green, all ${total} plants turned the check red` : `mutate-body: ${bad} problem(s)`);
process.exit(bad === 0 ? 0 : 1);
