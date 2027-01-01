// Plants for check-cyclical-crowd-hookup.cjs: each changes one line of the code AS THE CHECK READS IT (nothing on the disk is
// touched: this file, preloaded, hands the changed text over) and the check must go red.
//   node Temp/cyclical/mutate-crowd-hookup.cjs ["<name>|<name>"]
const fs = require('node:fs');
const path = require('node:path');

const BACK = path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops');
const HOOK = 'cyclical/crowd/hookup.ts';
const DIVE = 'cyclical/dive.ts';

const PLANTS = [
  { name: 'the crowd is stepped while its system is off the screen', file: HOOK, from: '        sleepHome(c.light, near.k, t);\n', to: '' },
  { name: "the crowd's dial fed to HEAVY's", file: DIVE, from: '    cap.room = rooms.bodies;', to: '    cap.room = rooms.dots;' },
  { name: "the crowd's room never read", file: DIVE, from: '    cap.dots = rooms.dots;', to: '' },
  { name: 'a re-fit skipped when a sun grows', file: HOOK, from: '    if (m !== home.m && m > 0) sunChanged(c.light, home, m, t);', to: '    if (m !== home.m && m > 0) home.m = m;' },
  { name: 'a pushed system leaves its crowd behind', file: HOOK, from: '      home.x = system.x + sb.off[k * 3];', to: '      home.x = system.x;' },
  { name: 'nothing wakes', file: HOOK, from: '  wakeNear(c.light, c.list, c.pullers, t);\n', to: '' },
  { name: 'what is awake never moves', file: HOOK, from: '  stepLight(c.light, c.pullers, h, t);\n', to: '' },
  { name: 'what is awake never sleeps', file: HOOK, from: 'if (c.light.count > 0) settleLight(c.light, c.pullers, c.seconds, t);', to: '' },
  { name: 'the pullers stand still', file: HOOK, from: '      p.x[j] = owner.x;\n      p.y[j] = owner.y;\n      p.z[j] = owner.z;\n', to: '' },
  { name: 'what is eaten goes nowhere', file: HOOK, from: "      if (typeof owner !== 'number') owner.m += ate;", to: "      if (typeof owner !== 'number') owner.m += 0;" },
  { name: 'CLEAR leaves the crowd as it was', file: HOOK, from: '    if (c.touched) startAgain(c, galaxy);', to: '' },
  { name: 'out of sight, a changed crowd is forgotten', file: HOOK, from: '  if (left) tidyHomes(c.light, (key) => c.near.has(key));', to: '  if (left) for (const key of [...c.light.homes.keys()]) if (!c.near.has(key)) c.light.homes.delete(key);' },
  { name: 'CROWD at 0 still shows some', file: HOOK, from: "num(values, 'crowd', 0) / 100;", to: "0.6;" },
  { name: 'the knob is ignored', file: HOOK, from: ' * Math.sqrt(share);', to: ';' },
  { name: 'a thin crowd (claim 1, flown to its end)', file: HOOK, from: ' * Math.sqrt(share);', to: ' * Math.sqrt(share) * 0.3;' },
  { name: 'every system has its crowd at once', file: HOOK, from: '      if (cells <= CELLS_FROM) continue;\n', to: '' },
  { name: 'a system off the screen counts as on it', file: HOOK, from: 'where.sy > h + cells ? 0 : cells;', to: 'where.sy > h + cells ? cells : cells;' },
  { name: 'the grains stand still', file: HOOK, from: '  placeRows(grains, rows, n, t, seen.origins, seen.at);', to: '  placeRows(grains, rows, n, 0, seen.origins, seen.at);' },
  { name: 'the dots are not drawn', file: HOOK, from: '  galaxy.dots = dots;', to: '' },
  { name: 'the dots stay once the crowd is gone', file: HOOK, from: '  galaxy.dots = null;\n', to: '' },
  { name: 'every dot twice', file: HOOK, from: '    dots.x[n] = x;', to: '    dots.x[n] = x;\n    n += 1;' },
  // (Dropped, 2026-12-18: 'the dots go with the galaxy out to the web' planted `galaxy.dots = null;` in dive.ts, a line 36a7bf4b and d5fe04d2 took out. Today
  // dive.ts draws the crowd only in the galaxy rung (CROWD_OF is read behind `state.rung === 'galaxy'`), and `crowdDots` clears `galaxy.dots` itself
  // (hookup.ts: 'the dots stay once the crowd is gone', above), so no line of dive.ts does that job any more.)
  { name: 'a crash leaves no grains', file: HOOK, from: '    if (home === null || perLump === 0) return true;', to: '    return true;' },
  { name: 'a crash leaves no lumps', file: HOOK, from: '    for (const lump of wreck.lumps) addFree(', to: '    for (const lump of wreck.lumps.slice(12)) addFree(' },
  { name: 'the struck one lives on', file: HOOK, from: '    small.alive = false;\n', to: '' },
  { name: 'what is struck keeps its mass', file: HOOK, from: '    [big.x, big.y, big.z, big.m] = [remnant.x, remnant.y, remnant.z, remnant.m];', to: '    [big.x, big.y, big.z] = [remnant.x, remnant.y, remnant.z];\n    big.m += small.m;' },
  { name: 'a slow crash leaves wreckage too', file: HOOK, from: '    if (!fast || !c.on', to: '    if (!c.on' },
  { name: 'a lump struck again makes lumps', file: HOOK, from: ' || small.m < WRECK_FROM', to: '' },
  { name: 'wreckage with no room for it', file: HOOK, from: ' || sb.free.length + DEBRIS_COUNT > sb.mostFree', to: '' },
  { name: 'wreckage with CROWD at 0', file: HOOK, from: '    if (!fast || !c.on || ', to: '    if (!fast || ' },
  { name: 'the crash hook never set', file: DIVE, from: '  galaxy.sb.crash = crowdCrash(crowd, galaxy);\n', to: '' },
  { name: 'the rewind leaves the crowd', file: DIVE, from: 'if (crowd !== undefined) crowdBack(crowd, galaxy, REWIND_S);', to: '' },
  { name: 'the rewind leaves what came into view since', file: HOOK, from: "  rehome(c, galaxy);\n  keepSuns(c, galaxy, orbitTime(galaxy, EVERY_SUN));\n}", to: '}' },
  { name: 'the still has the crowd\'s first moment', file: DIVE, from: ', 60);\n    crowdDots(', to: ', 1 / 60);\n    crowdDots(' },
  { name: 'the reading is the dots', file: DIVE, from: "label: 'GRAINS', value: light.count", to: "label: 'GRAINS', value: 1 + light.count" },
  { name: 'the label says no grains', file: 'cyclical/readout.ts', from: "const grains = Math.round(of('galaxy-grains') ?? 0);", to: 'const grains = 0;' },
  { name: 'part 9: the heart never handed over', file: DIVE, from: 'makeLiveStepper({ hearts: heartsOf(galaxy) })', to: 'makeLiveStepper()' },
  { name: 'part 9: no heart with BLACK HOLES at 0', file: DIVE, from: 'keepHearts(galaxy, heartOf(gv));', to: 'if (gv.holes !== 0) keepHearts(galaxy, heartOf(gv));' },
  { name: "part 9: any hole is a heart", file: 'cyclical/hearts.ts', from: '    if (hole.giant !== true) continue;\n', to: '' },
  { name: "part 9: the aim's line flies on through the heart", file: 'cyclical/aim-path.ts', from: ' || !mine.alive', to: '' },
  { name: "part 9: the aim knows no heart", file: 'cyclical/aim-path.ts', from: 'makeLiveStepper({ hearts, quiet: true })', to: 'makeLiveStepper()' },
  { name: 'G1: the dots name no system', file: HOOK, from: '    dots.system[n] = k;', to: '    dots.system[n] = -1;' },
  { name: 'G1: a system measured in the galaxy\'s numbers', file: HOOK, from: '  ({ x, y, z } = inFrameOf(galaxy, x, y, z, k, framed));\n', to: '' },
];

if (process.env.HOOKUP_PLANT !== undefined && require.main !== module) {
  const plant = PLANTS[Number(process.env.HOOKUP_PLANT)];
  const target = path.join(BACK, plant.file);
  const read = fs.readFileSync;
  fs.readFileSync = (file, ...rest) => {
    const text = read(file, ...rest);
    if (path.resolve(String(file)) !== path.resolve(target)) return text;
    return String(text).replace(/\r\n/g, '\n').split(plant.from).join(plant.to);
  };
} else {
  const { spawn } = require('node:child_process');
  const only = process.argv[2]?.split('|');
  const check = path.join(__dirname, '..', 'check-cyclical-crowd-hookup.cjs');
  const run = (n) =>
    new Promise((done) => {
      const child = spawn(process.execPath, n < 0 ? [check] : ['-r', __filename, check], { env: { ...process.env, ...(n < 0 ? {} : { HOOKUP_PLANT: String(n) }) } });
      let out = '';
      child.stdout.on('data', (d) => (out += d));
      child.stderr.on('data', (d) => (out += d));
      child.on('close', (code) => done({ code, why: /AssertionError[^\n]*|Error:[^\n]*/.exec(out)?.[0] ?? out.trim().split('\n').pop() }));
    });
  (async () => {
    let bad = 0;
    const todo = PLANTS.map((p, n) => ({ p, n })).filter(({ p }) => only === undefined || only.includes(p.name));
    for (const { p } of todo) {
      const text = fs.readFileSync(path.join(BACK, p.file), 'utf8').replace(/\r\n/g, '\n');
      if (text.split(p.from).length !== 2) {
        console.log(`STALE  ${p.name}: its line is there ${text.split(p.from).length - 1} times`);
        bad += 1;
      }
    }
    const clean = await run(-1);
    console.log(`${clean.code === 0 ? 'green' : 'RED'}  unplanted: ${clean.why.slice(0, 160)}`);
    if (clean.code !== 0) bad += 1;
    const queue = [...todo];
    const worker = async () => {
      for (let next = queue.shift(); next !== undefined; next = queue.shift()) {
        const { code, why } = await run(next.n);
        console.log(`${code === 0 ? 'GREEN (MISSED)' : 'red'}  ${next.p.name}: ${why.slice(0, 160)}`);
        if (code === 0) bad += 1;
      }
    };
    await Promise.all([worker(), worker(), worker()]);
    console.log(bad === 0 ? `mutate-crowd-hookup: unplanted green, all ${todo.length} plants red` : `mutate-crowd-hookup: ${bad} to look at`);
    process.exit(bad === 0 ? 0 : 1);
  })();
}
