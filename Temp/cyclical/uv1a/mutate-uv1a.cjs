// UV1a hook's plants: each breaks one piece of CYCLICAL's stamp hook in a copy of app/lib; check-cyclical-uv1a must go red on every one.
// Caught is a claim gone RED, nothing else: a check that crashes has asked nothing. And with nothing planted it must be green first.
// `node Temp/cyclical/uv1a/mutate-uv1a.cjs [part of a name]` (through heavy-step).
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..', '..', '..');
const SIM = 'backdrops/cyclical/sim.ts';
const STAMPS = 'backdrops/cyclical/stamps.ts';
const PLANTS = {
  'the stamp from another galaxy\'s seed': [SIM, 'galaxySeed(state.u, state.n, state.cycle.matter, i), a, flat, tilt)', 'galaxySeed(state.u, state.n, state.cycle.matter, i + 1), a, flat, tilt)'],
  'every stamp a spiral\'s look': [SIM, '  const look = lookOf(kind);\n  const long = longOf(c.zoom[j]);', "  const look = lookOf('spiral');\n  const long = longOf(c.zoom[j]);"],
  'the tilt twice the oval\'s': [SIM, '  const tilt = kindIx === 1 ? (((trait >> 3) & 31) * Math.PI) / 32 : 0;', '  const tilt = kindIx === 1 ? (((trait >> 3) & 31) * Math.PI) / 16 : 0;'],
  'the colour baked in': [SIM, '    const base = litOf(inkOf(state, i, heat, s), light, floor);', '    const base = litOf(pixel(170, 190, 255), light, floor);'],
  'the ink never aged': [SIM, '    const base = litOf(inkOf(state, i, heat, s), light, floor);', '    const base = litOf(inkOf(state, i, heat, 0), light, floor);'],
  'the ink not lit': [SIM, '    const base = litOf(inkOf(state, i, heat, s), light, floor);', '    const base = inkOf(state, i, heat, s);'],
  'stamped while gliding': [SIM, 'gliding: c.moving === true', 'gliding: false'],
  'the deep view never pans': [SIM, '  crowd.moving = pannedFast(pixels, true, view.height, view.x, view.y, baseOf(w, h) * view.seen * (view.k ?? 1));', '  crowd.moving = false;'],
  'the part dropped': [SIM, 'STAMP_NOW.ink, STAMP_NOW.young, shown);', 'STAMP_NOW.ink, STAMP_NOW.young);'],
  'the body drawn under the stamp': [SIM, '      if (!body) continue;\n', ''],
  'no core on a stamp': [SIM, '        coreAt(pixels, w, h, c.x[j], c.y[j], c.colour[j], c.trait[j], zoom, STAMP_NOW.cells, shown);\n', ''],
  'no halo round a stamp': [SIM, '        shapeAt(pixels, w, h, c.x[j], c.y[j], c.r[j], c.colour[j], c.trait[j], zoom, longOf(zoom), shown, false);\n', ''],
  'no most a frame': [SIM, '  const kept = STAMP_LOOK.most + STAMP_LOOK.keep;\n  for (let q = 0; q < Math.min(kept, shaped.length); q += 1) {\n    if (q < STAMP_LOOK.most || (last !== undefined && last.has(c.dot[shaped[q]]))) ALLOWED[shaped[q]] = 1;\n  }', '  for (let q = 0; q < shaped.length; q += 1) ALLOWED[shaped[q]] = 1;'],
  'the smallest stamped first': [SIM, '  if (shaped.length > STAMP_LOOK.most) shaped.sort((a, b) => sizeOf(b) - sizeOf(a));', '  if (shaped.length > STAMP_LOOK.most) shaped.sort((a, b) => sizeOf(a) - sizeOf(b));'],
  'the cap with no memory': [SIM, '    if (q < STAMP_LOOK.most || (last !== undefined && last.has(c.dot[shaped[q]]))) ALLOWED[shaped[q]] = 1;', '    if (q < STAMP_LOOK.most) ALLOWED[shaped[q]] = 1;'],
  'STAMPS.on ignored': [STAMPS, '  if (!STAMPS.on || now.gliding) return false;', '  if (now.gliding) return false;'],
  // (No plant of stampable's `left`: a galaxy is shaped only inside SMUDGE.cells, so here that test never binds and the plant changes no cell.)
  'the stamps\' part ignored': [STAMPS, '      if (part < 1 && grainOf(i, j, seed + 3) >= part) continue;\n', ''],
};
const only = process.argv[2];
let bad = 0;
const asked = (more) => {
  const run = spawnSync(process.execPath, [path.join(ROOT, 'Temp', 'check-cyclical-uv1a.cjs')], { env: { ...process.env, ...more }, encoding: 'utf8', maxBuffer: 64 << 20 });
  return { reds: (run.stdout || '').split('\n').filter((l) => l.startsWith('RED ')), ended: /check-cyclical-uv1a: \d+ (?:of \d+ )?claims/.test(run.stdout || ''), ok: run.status === 0, why: ((run.stderr || '').match(/[^\n]*Error[^\n]*/) || [''])[0].slice(0, 190) };
};
const bare = asked({});
console.log(bare.ok && bare.ended ? 'GREEN   with nothing planted' : `RED     with nothing planted, so no plant can be judged: ${bare.reds[0] || bare.why}`);
if (!bare.ok || !bare.ended) process.exit(1);
const lib = path.join(ROOT, 'Temp', 'uv1a-plant-lib');
for (const [name, [file, from, to]] of Object.entries(PLANTS)) {
  if (only && !name.includes(only)) continue;
  fs.rmSync(lib, { recursive: true, force: true });
  fs.cpSync(path.join(ROOT, 'app', 'lib'), lib, { recursive: true });
  const f = path.join(lib, file);
  const raw = fs.readFileSync(f, 'utf8');
  const crlf = raw.includes('\r\n');
  const s = raw.replace(/\r\n/g, '\n');
  if (s.split(from).length !== 2) throw new Error(`plant "${name}" does not fit`);
  fs.writeFileSync(f, (crlf ? (x) => x.replace(/\n/g, '\r\n') : (x) => x)(s.replace(from, () => to)));
  const r = asked({ UV1A_LIB: lib });
  const caught = r.reds.length > 0 && r.ended;
  console.log(`${caught ? 'CAUGHT ' : r.ok ? 'MISSED ' : 'CRASHED'} ${name}${caught ? `: ${r.reds.length} red, ${r.reds.map((l) => l.slice(4, 5)).filter((l, k, all) => all.indexOf(l) === k).join(' ')}; ${r.reds[0].slice(4, 170)}` : r.ok ? '' : `: ${r.why}`}`);
  if (!caught) bad += 1;
}
fs.rmSync(lib, { recursive: true, force: true });
console.log(bad === 0 ? 'every plant caught' : `${bad} plant(s) missed`);
process.exit(bad === 0 ? 0 : 1);
