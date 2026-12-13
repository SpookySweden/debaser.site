// Plants bugs in copies of layout.ts and seats.ts; Temp/check-omega-seats.cjs (LAYOUT_SRC, SEATS_SRC) must go red on each. Unplanted: green first.
// Run: node Temp/OMEGA-ISLANDS/mutate-seats.cjs
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
setTimeout(() => process.exit(3), 30 * 60_000).unref();
const BD = path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops', 'cyclical');
const CHECK = path.join(__dirname, '..', 'check-omega-seats.cjs');
const read = (f) => fs.readFileSync(path.join(BD, f), 'utf8').replace(/\r\n/g, '\n');
const SOURCES = { layout: read('layout.ts'), seats: read('seats.ts') };
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'seats-plant-'));
const PLANTS = [
  { file: 'seats', name: 'seats filled by a shuffle (the other seats in reverse)', from: 'for (let i = 0; i < seats.length; i += 1) {\n    if (out[i] >= 0) continue;', to: 'for (let i = seats.length - 1; i >= 0; i -= 1) {\n    if (out[i] >= 0) continue;' },
  { file: 'seats', name: 'the court not at places 0 to 5', from: 'skeleton.court.forEach((seat, n) => give(seat, n));', to: 'skeleton.court.forEach((seat, n) => give(seat, n + 1));' },
  { file: 'seats', name: 'anchors one place off the rule', from: 'const place = places[rank];', to: 'const place = places[rank + 1];' },
  { file: 'layout', name: "the cluster's middle off its seat", from: 'centres.push({ p: knotSeat.p, arm: knotSeat.arm', to: 'centres.push({ p: { x: knotSeat.p.x + 120, y: knotSeat.p.y, z: knotSeat.p.z }, arm: knotSeat.arm' },
  { file: 'layout', name: 'charted ignored', from: 'SK.roughAt(every[i].x, every[i].y, every[i].z) < 0.5 ? 1 : 0', to: '1' },
  { file: 'layout', name: 'the rogue holes not used', from: "const rogue = SK !== undefined && SK.cause === 'holes' ? SK.rogue[n] : undefined;", to: 'const rogue = undefined as { x: number; y: number; z: number; r: number } | undefined;' },
  { file: 'layout', name: 'suns not kept clear of the rogue holes', from: "const rogueAt: Pt[] = SK === undefined || SK.cause !== 'holes' ? [] :", to: 'const rogueAt: Pt[] = true ? [] :' },
  { file: 'layout', name: 'the court off its seats', from: 'add(seat !== undefined ? { x: seat.x, y: seat.y, z: seat.z } : { x: u.x * c', to: 'add({ x: u.x * c' },
  { file: 'layout', name: 'no sun on the seats', from: "if (s.role === 'court' || place === undefined || place < 0 || place >= count) return;", to: 'return;' },
  { file: 'layout', name: 'the seat roles ignored', from: 'const role = s.anchor ? ROLE.anchor :', to: 'const role = false ? ROLE.anchor :' },
  { file: 'layout', name: 'Math.random breaks determinism', from: 'const random = seeded((seed ^ 0x51ed270b) >>> 0);', to: 'const random = Math.random;' },
  { file: 'layout', name: 'a seated layout 40 ms slower', from: 'const PLACES = opts.seated?.places;', to: 'const PLACES = opts.seated?.places;\n  if (SK !== undefined) for (let w = 0, t = Date.now(); Date.now() - t < 40; w += 1);' },
  { file: 'layout', name: 'a seated galaxy dealt as the plain one (seats empty)', from: 'const seats = new Int16Array(PLACES === undefined ? 0 : PLACES.length);', to: 'const seats = new Int16Array(0);' },
];
const run = (files) => {
  const env = { ...process.env };
  for (const [k, v] of Object.entries(files)) env[k === 'layout' ? 'LAYOUT_SRC' : 'SEATS_SRC'] = v;
  return spawnSync(process.execPath, [CHECK], { encoding: 'utf8', env });
};
const copy = (which, text) => {
  const file = path.join(dir, `${which}.ts`);
  fs.writeFileSync(file, text);
  return file;
};
const first = run({ layout: copy('layout', SOURCES.layout), seats: copy('seats', SOURCES.seats) });
if (first.status !== 0) {
  console.log('UNPLANTED IS RED:\n' + first.stdout + first.stderr);
  process.exit(1);
}
console.log('unplanted: green');
let bad = 0;
for (const p of PLANTS) {
  if (!SOURCES[p.file].includes(p.from)) {
    console.log(`PLANT NOT APPLIED: ${p.name}`);
    bad += 1;
    continue;
  }
  const files = { layout: copy('layout', SOURCES.layout), seats: copy('seats', SOURCES.seats) };
  files[p.file] = copy(p.file, SOURCES[p.file].replace(p.from, p.to));
  const red = run(files).status !== 0;
  if (!red) bad += 1;
  console.log(`${red ? 'red  ' : 'GREEN'} ${p.name}${red ? '' : '   <-- NOT CAUGHT'}`);
}
fs.rmSync(dir, { recursive: true, force: true });
console.log(bad === 0 ? `all ${PLANTS.length} plants red` : `${bad} problems`);
process.exit(bad === 0 ? 0 : 1);
