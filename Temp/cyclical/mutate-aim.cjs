// The aim line's check, shown red: each plant breaks one promise in a copy of aim-ahead.ts (the real file is never touched)
// and Temp/check-cyclical-aim.cjs, pointed at the copy with AIM_SRC, must fail on it. Unplanted it must be green (run first).
// Run: node Temp/cyclical/mutate-aim.cjs
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
setTimeout(() => process.exit(3), 15 * 60_000).unref();

const REAL = path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops', 'cyclical', 'aim-ahead.ts');
const CHECK = path.join(__dirname, '..', 'check-cyclical-aim.cjs');
const source = fs.readFileSync(REAL, 'utf8').split(String.fromCharCode(13, 10)).join(String.fromCharCode(10)) + '';
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aim-plant-'));
const PLANT = path.join(dir, 'aim-ahead.ts');

const PLANTS = [
  { name: 'the copy shares the free list (the held body is the real one)', from: '    mine.vx = v[0];', to: '    s.free = sb.free as Free[];\n    mine = body;\n    mine.vx = v[0];' },
  { name: 'the held body is left grabbed (it does not move)', from: '    mine.alive = true;\n', to: '    mine.alive = true;\n    s.grab = { ...(sb.grab as object), body: mine } as never;\n' },
  { name: 'a different h from the one asked', from: '      stepper(s, systems, n, h, strength);', to: '      stepper(s, systems, n, h * 2, strength);' },
  { name: 'the hit test is off', from: 'if (dx * dx + dy * dy + dz * dz <= r * r) {', to: 'if (false) {' },
  { name: 'points written every substep, whatever `every` says', from: 'if (step % stride === 0 || (stop', to: 'if (true || (stop' },
  { name: "the systems' off is ignored (suns at their seeded places)", from: '      s.off[i] = sb.off[i];', to: '' },
  { name: "the systems' how is ignored (GONE and dwarf suns pull and hit)", from: '      s.how[i] = sb.how[i];', to: '' },
  { name: "the systems' grown is ignored", from: '      s.grown[i] = sb.grown[i];', to: '' },
  { name: "the systems' speed (vel) is ignored", from: '      s.vel[i] = sb.vel[i];', to: '' },
  { name: 'the pushed-systems list is not copied (they do not move)', from: '    for (let i = 0; i < moving; i += 1) s.moving[i] = sb.moving[i];', to: '' },
  { name: 'the scratch shares the real moving list', from: '    const moving = sb.moving.length;', to: '    s.moving = sb.moving;\n    const moving = sb.moving.length;' },
  { name: 'the well is dropped', from: '    } else s.well = null;', to: '    } else s.well = null;\n    s.well = null;' },
  { name: 'the velocity v is ignored (the body flies at its own)', from: '    mine.vx = v[0];', to: '    mine.vx = mine.vx;' },
  { name: "the line stops at 1500 whatever the galaxy's span", from: 'const lost = sb.edge ?? LOST;', to: 'const lost = LOST;' },
  { name: "the span is lost when the line resumes", from: '    s.edge = sb.edge;\n', to: '    s.edge = undefined;\n' },
  { name: 'the path goes on after the hit', from: 'if (stop || points >= room) break;', to: 'if (points >= room) break;' },
  { name: 'the hit reports the wrong index', from: 'res.hit = k;', to: 'res.hit = k + 1;' },
  { name: 'the sun is taken as half its size (hit late)', from: ': sunRadiusOf(s, systems[k], k);', to: ': sunRadiusOf(s, systems[k], k) * 0.5;' },
  { name: 'a gone system still counts as a sun', from: 's.how[k] === GONE ? -1 : ', to: '' },
  { name: 'the hit last point is not written (between points)', from: '(stop && points < room)', to: '(false && points < room)' },
  { name: 'the path is not stopped when the body leaves the universe', from: 'if (!stop && (Math.abs(mine.x) > lost', to: 'if (false && (Math.abs(mine.x) > lost' },
  { name: 'a NaN v is not refused', from: '!Number.isFinite(v[0]) || !Number.isFinite(v[1]) || !Number.isFinite(v[2])', to: 'false' },
  { name: 'a throwing stepper throws out of the call', from: '  } catch {\n    return res;\n  }', to: '  } finally {\n    // nothing\n  }' },
  { name: 'aim.most is ignored', from: 'const room = Math.min(aim.most, Math.floor(out.length / 3));', to: 'const room = Math.floor(out.length / 3);' },
  { name: 'allocates a typed array per call', from: '    let points = 0;', to: '    (aim as unknown as { tmp: unknown }).tmp = new Float64Array(64);\n    let points = 0;' },
  { name: 'uses Math.random', from: '    let points = 0;', to: '    Math.random();\n    let points = 0;' },
  { name: 'reads the clock', from: '    let points = 0;', to: '    Date.now();\n    let points = 0;' },
];

function runCheck(src) {
  return spawnSync(process.execPath, [CHECK], { encoding: 'utf8', env: { ...process.env, AIM_SRC: src } });
}

let bad = 0;
try {
  const base = runCheck(REAL);
  console.log(`${base.status === 0 ? 'green' : 'RED  '}  unplanted: ${(base.stdout + base.stderr).split('\n').find((l) => l.trim()) ?? ''}`);
  if (base.status !== 0) {
    bad += 1;
    console.log((base.stdout + base.stderr).slice(0, 2000));
  }
  for (const p of PLANTS) {
    if (!source.includes(p.from)) {
      console.log(`MISSING ${p.name}: text not in aim-ahead.ts`);
      bad += 1;
      continue;
    }
    fs.writeFileSync(PLANT, source.replace(p.from, p.to));
    const run = runCheck(PLANT);
    const why = /AssertionError[^:]*: ([^\n]*)/.exec(run.stderr)?.[1] ?? run.stderr.split('\n').find((l) => l.trim()) ?? '';
    if (run.status === 0) bad += 1;
    console.log(`${run.status === 0 ? 'STILL GREEN' : 'red'}  ${p.name}: ${why.slice(0, 150)}`);
  }
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log(bad === 0 ? `mutate-aim: unplanted green, all ${PLANTS.length} plants turned the check red` : `mutate-aim: ${bad} problem(s)`);
process.exit(bad === 0 ? 0 : 1);
