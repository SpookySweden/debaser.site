// Plants bugs in copies of layout.ts and skydial.ts; Temp/check-omega-sunrank.cjs (LAYOUT_SRC, SKYDIAL_SRC) must go red on each.
// Run: node Temp/LIVING-SKY/mutate-sunrank.cjs
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
setTimeout(() => process.exit(3), 25 * 60_000).unref();
const BD = path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops');
const CHECK = path.join(__dirname, '..', 'check-omega-sunrank.cjs');
const read = (f) => fs.readFileSync(path.join(BD, f), 'utf8').replace(/\r\n/g, '\n');
const LAYOUT = read('cyclical/layout.ts');
const DIAL = read('starfieldplus/skydial.ts');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sunrank-plant-'));
const L = (name, from, to) => ({ file: 'layout', name, from, to });
const D = (name, from, to) => ({ file: 'dial', name, from, to });
const PLANTS = [
  L('the extras drawing from the stream before the holes (only when RICH is asked: the holes move)', '  const holes: (Hole | HeartHole)[] = [];', '  if (opts.rich) random();\n  const holes: (Hole | HeartHole)[] = [];'),
  L('the extras too close to a sun', 'clear(p, minApart) && holes.every', 'holes.every'),
  L('the extras on a black hole', '>= HOLE_CLEAR);\n    if (fits', '>= 0);\n    if (fits'),
  L('the extras inside the gulf', 'const fits = Math.hypot(p.x, p.y, p.z) >= gulf && clear', 'const fits = clear'),
  L('the extras the universe\'s first suns again', 'input[core + i], x: more[i].x', 'input[i], x: more[i].x'),
  L('the extras marked as the swarm', 'new Uint8Array(total).fill(ROLE.rich)', 'new Uint8Array(total).fill(ROLE.swarm)'),
  L('extras dealt when nothing is asked', 'Math.floor(opts.rich ?? 0)', 'Math.floor(opts.rich ?? 400)'),
  L('the core counted as everything', '  return { kind, span: SPAN, systems: placed, holes, heart, gulf, court, radius, acrossLy: radius * 2 * LY_PER_UNIT, arms, minApart, version: LAYOUT_VERSION, roles: richRoles, armOf: richArm, lonely: richLonely, core };', '  return { kind, span: SPAN, systems: placed, holes, heart, gulf, court, radius, acrossLy: radius * 2 * LY_PER_UNIT, arms, minApart, version: LAYOUT_VERSION, roles: richRoles, armOf: richArm, lonely: richLonely, core: total };'),
  L('the extras in the empty dark (the field ignored)', 'random() < Math.min(1, seen(p).stars / 0.1)', 'true'),
  L('the extras making the galaxy wider', 'shape(g * (1 + Math.min(0.3, fails / 4000)))', 'shape(g * 1.3)'),
  L('the core lonely read again with the extras among them', '  for (let i = core; i < total; i += 1) {\n    let a = Infinity;', '  for (let i = 0; i < total; i += 1) {\n    let a = Infinity;'),
  D('the dial not applied (always today)', 'Math.round(f * sunCount(kind, c, dial))', 'Math.round(f * c)'),
  D('the phase\'s thinning ignored', 'const f = Math.max(0, Math.min(c, laid)) / c;', 'const f = 1;'),
  D('a thicker phase than the core counted as more', 'const f = Math.max(0, Math.min(c, laid)) / c;', 'const f = Math.max(0, laid) / c;'),
  D('the pins a prefix again (the visit fills the sky up to it)', 'if (k >= 0 && k < n && out[k] === 0) out[k] = 1;', 'if (k >= 0 && k < n) for (let j = 0; j <= k; j += 1) out[j] = 1;'),
  D('the visited sun not pinned', '  pin(visit);', ''),
  D('the HOME five not pinned', '  for (const k of always) pin(k);', ''),
  D('a pushed, dwarfed or gone sun not pinned', '  for (let k = 0; k < n; k += 1) if (how[k] !== whole) pin(k);', ''),
  D('a moving sun not pinned', '  for (const k of moving) pin(k);', ''),
  D('the top not the highest', 'if (k >= 0 && k < n && k > top) top = k;', 'if (k >= 0 && k < n) top = k;'),
  D('a pin beyond the galaxy kept', 'if (k >= 0 && k < n && out[k] === 0) out[k] = 1;', 'if (k >= 0 && out[k] === 0) out[k] = 1;'),
  D('more than the pool', 'Math.min(Math.max(1, pool), Math.max(1,', 'Math.min(Math.max(1, 9999), Math.max(1,'),
  D('the extras\' RICH ignored (a spiral stays at 224)', 'const rich = Math.max(today, RICH_SUNS[kind]);', 'const rich = today;'),
  D('SPARSE not thinning', 'return Math.round(threeStops(dial, today * 0.6, today, rich));', 'return Math.round(threeStops(dial, today, today, rich));'),
  D('the core not per galaxy', 'export const coreOf = (systems: ReadonlyArray<unknown>): number => CORES.get(systems) ?? systems.length;', 'export const coreOf = (systems: ReadonlyArray<unknown>): number => (CORES.size > 0 ? [...CORES.values()][0] : systems.length);'),
];
function run(env) {
  return spawnSync(process.execPath, [CHECK], { encoding: 'utf8', env: { ...process.env, ...env } });
}
const files = { layout: path.join(dir, 'layout.ts'), dial: path.join(dir, 'skydial.ts') };
const envFor = () => ({ LAYOUT_SRC: files.layout, SKYDIAL_SRC: files.dial });
fs.writeFileSync(files.layout, LAYOUT);
fs.writeFileSync(files.dial, DIAL);
const first = run(envFor());
if (first.status !== 0) {
  console.log('UNPLANTED IS RED:\n' + first.stdout + first.stderr);
  process.exit(1);
}
console.log('unplanted: green');
let bad = 0;
for (const p of PLANTS) {
  const base = p.file === 'layout' ? LAYOUT : DIAL;
  if (base.split(p.from).length !== 2) {
    console.log(`PLANT NOT APPLIED: ${p.name}`);
    bad += 1;
    continue;
  }
  fs.writeFileSync(files.layout, LAYOUT);
  fs.writeFileSync(files.dial, DIAL);
  fs.writeFileSync(files[p.file], base.replace(p.from, () => p.to));
  const red = run(envFor()).status !== 0;
  if (!red) bad += 1;
  console.log(`${red ? 'caught' : 'MISSED'}: ${p.name}`);
}
fs.rmSync(dir, { recursive: true, force: true });
console.log(bad === 0 ? 'all planted faults caught' : `${bad} not caught`);
process.exit(bad === 0 ? 0 : 1);
