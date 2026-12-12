/**
 * LIVING SKY part 2's strip: HOME's clouds by place. Top row: part 1's gas map of HOME from above (grey: the field's gas; marks
 * where the clouds are dealt: rose lit, blue young, red dark), then HOME half way out the roll (the whole galaxy) as the sim draws
 * it BEFORE part 2 (the even deal; sources from git at 2e41e4b8) and AFTER. Bottom row: three suns on one arm in its gas,
 * as the sim draws them now, at the sun (the clouds and the near wisps: the faint veils). The sim's own pictures; no art, no browser.
 * Run: node scripts/omega-clouds-strip.cjs [out.png]
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const zlib = require('node:zlib');
const { spawnSync } = require('node:child_process');

const [PW, PH] = [480, 270];
const TILT = 0.12;
// How far out the roll the HOME pictures are (1: its far end, where the galaxy is a speck in its universe; half: the whole galaxy).
const FAR = Number(process.env.FAR || 0.5);
const ROOT = path.join(__dirname, '..');

// A child that draws HOME at the far end with the sources before part 2 (its env names them), into a file.
if (process.argv[2] === '--before') {
  const kit = require('../Temp/omega-crowd/portrait-kit.cjs');
  kit.of('starfieldplus', 'bloom.ts').BLOOM.on = false;
  const { lay, world } = kit.galaxy('spiral', 1998, { home: true, tilt: TILT });
  const values = kit.VALUES({ orbits: 0 });
  const { state, e } = kit.stateAt(world, PW, PH, values, 0, FAR);
  fs.writeFileSync(process.argv[3], Buffer.from(kit.picture(state, values, PW, PH, e).buffer));
  console.log(`before: ${world.portrait.clouds.length} clouds (radius ${lay.radius})`);
  process.exit(0);
}

const out = process.argv[2] || 'I:/DEBASER/sessions/handovers/living-sky-part2-strip.png';
const kit = require('../Temp/omega-crowd/portrait-kit.cjs');
kit.of('starfieldplus', 'bloom.ts').BLOOM.on = false;
const { L } = kit;
const { lay, world } = kit.galaxy('spiral', 1998, { home: true, tilt: TILT });
const R = lay.radius;
const field = world.portrait.field;
const clouds = world.portrait.clouds;
const values = kit.VALUES({ orbits: 0 });
const panels = [];
const notes = [];

// 1. The gas map, with where the clouds are dealt.
{
  const px = new Uint32Array(PW * PH);
  const o = { stars: 0, gas: 0, dust: 0, young: 0, arm: 0 };
  const unit = (2.3 * R) / PH;
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const grey = kit.E.pixel(70, 64, 96);
  for (let j = 0; j < PH; j += 1) for (let i = 0; i < PW; i += 1) {
    const g = field.at((i - PW / 2) * unit, 0, (j - PH / 2) * unit, o).gas;
    if (g > 0.05 && Math.min(1, g) * 16 > BAYER[(j % 4) * 4 + (i % 4)] + 0.5) px[j * PW + i] = grey;
  }
  const ink = { lit: kit.E.pixel(236, 96, 150), blue: kit.E.pixel(110, 160, 255), dark: kit.E.pixel(170, 30, 30) };
  for (const c of clouds) {
    const [cx, cy] = [Math.round(PW / 2 + c.x / unit), Math.round(PH / 2 + c.z / unit)];
    const r = Math.max(2, Math.round((c.r / unit) * 0.3 * (c.strength ?? 1)));
    for (let dy = -r; dy <= r; dy += 1) for (let dx = -r; dx <= r; dx += 1) {
      if (dx * dx + dy * dy > r * r) continue;
      const [x, y] = [cx + dx, cy + dy];
      if (x >= 0 && y >= 0 && x < PW && y < PH) px[y * PW + x] = ink[c.kind];
    }
  }
  panels.push({ px, label: 'GAS MAP + DEAL' });
  notes.push(`after: ${clouds.length} clouds (${['lit', 'blue', 'dark'].map((k) => `${clouds.filter((c) => c.kind === k).length} ${k}`).join(', ')}), strengths ${Math.min(...clouds.map((c) => c.strength)).toFixed(2)} to ${Math.max(...clouds.map((c) => c.strength)).toFixed(2)}`);
}

// 2. Before: a child with the sources from git.
{
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'clouds-strip-'));
  const env = { ...process.env };
  const old = { CLOUDS_SRC: 'cyclical/clouds.ts', STRUCTURE_SRC: 'cyclical/structure.ts', NEBULAE_SRC: 'starfieldplus/nebulae.ts', SIM_SRC: 'starfieldplus/sim.ts', PORTRAIT_SRC: 'starfieldplus/portrait.ts' };
  let had = true;
  for (const [key, file] of Object.entries(old)) {
    const got = spawnSync('git', ['show', `2e41e4b8:app/lib/backdrops/${file}`], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 << 20 });
    if (got.status !== 0) { had = false; break; }
    env[key] = path.join(dir, path.basename(file));
    fs.writeFileSync(env[key], got.stdout);
  }
  const bin = path.join(dir, 'before.bin');
  if (had) {
    const run = spawnSync(process.execPath, [__filename, '--before', bin], { env, encoding: 'utf8', timeout: 180_000 });
    notes.push((run.stdout || run.stderr).trim().split('\n').pop());
  }
  const px = fs.existsSync(bin) ? new Uint32Array(new Uint8Array(fs.readFileSync(bin)).buffer) : new Uint32Array(PW * PH);
  panels.push({ px, label: had ? 'HOME BEFORE (EVEN DEAL)' : 'BEFORE: NO GIT HERE' });
  fs.rmSync(dir, { recursive: true, force: true });
}

// 3. After.
{
  const { state, e } = kit.stateAt(world, PW, PH, values, 0, FAR);
  panels.push({ px: kit.picture(state, values, PW, PH, e), label: 'HOME AFTER (BY PLACE)' });
}

// 4-6. Along one arm: the suns in its thickest gas, inner to outer.
{
  const arms = L.armsOf('spiral', 1998);
  const o = { stars: 0, gas: 0, dust: 0, young: 0, arm: 0 };
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const on = world.systems
    .map((s, k) => ({ k, r: Math.hypot(s.x, s.z), s }))
    .filter(({ s, r }) => r > 0.2 * R && Math.abs(r * wrap(Math.atan2(s.z, s.x) - L.armAngle(arms, 0, r, 1))) < 0.1 * R && field.at(s.x, s.y, s.z, o).gas > 0.15)
    .sort((a, b) => a.r - b.r);
  const picks = on.length >= 3 ? [on[0], on[Math.floor(on.length / 2)], on[on.length - 1]] : on;
  for (const pick of picks) {
    const { state, e } = kit.stateAt(world, PW, PH, values, pick.k, 0.05);
    // A few frames on, so the wisps have faded in.
    for (let n = 0; n < 40; n += 1) kit.ST.starfieldplusEngine.step(state, values, { ...e });
    panels.push({ px: kit.picture(state, values, PW, PH, e), label: `ARM, SUN ${pick.k} AT ${(pick.r / R).toFixed(2)} R` });
    pick.wisps = kit.of('starfieldplus', 'nebulae.ts').WISPS_DREW.wisps;
  }
  notes.push(`arm suns: ${picks.map((p) => `${p.k} (gas ${field.at(p.s.x, p.s.y, p.s.z, o).gas.toFixed(2)}, ${p.wisps} wisps drawn)`).join(', ')}`);
}

// The strip: 3 by 2, the ground where the sim left a cell empty.
const GAP = 8, COLS = 3, ROWS = 2;
const Wd = COLS * PW + (COLS + 1) * GAP, Hd = ROWS * PH + (ROWS + 1) * GAP;
const rgb = Buffer.alloc(Wd * Hd * 3, 10);
const g = kit.ground;
panels.slice(0, 6).forEach((p, n) => {
  const x0 = GAP + (n % COLS) * (PW + GAP), y0 = GAP + Math.floor(n / COLS) * (PH + GAP);
  for (let j = 0; j < PH; j += 1) for (let i = 0; i < PW; i += 1) {
    const c = p.px[j * PW + i] || g;
    const at = ((y0 + j) * Wd + x0 + i) * 3;
    rgb[at] = c & 255; rgb[at + 1] = (c >>> 8) & 255; rgb[at + 2] = (c >>> 16) & 255;
  }
});
const crcTable = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
const crc = (buf) => { let c = -1; for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const body = Buffer.concat([Buffer.from(type), data]); const sum = Buffer.alloc(4); sum.writeUInt32BE(crc(body)); return Buffer.concat([len, body, sum]); };
const raw = Buffer.alloc((Wd * 3 + 1) * Hd);
for (let y = 0; y < Hd; y += 1) { raw[y * (Wd * 3 + 1)] = 0; rgb.copy(raw, y * (Wd * 3 + 1) + 1, y * Wd * 3, (y + 1) * Wd * 3); }
const head = Buffer.alloc(13); head.writeUInt32BE(Wd, 0); head.writeUInt32BE(Hd, 4); head[8] = 8; head[9] = 2;
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
console.log('panels, left to right, top to bottom: ' + panels.map((p, i) => `${i + 1} ${p.label}`).join(', '));
for (const note of notes) console.log(note);
console.log(`wrote ${out}`);
