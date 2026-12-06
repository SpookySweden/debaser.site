// CYCLICAL OMEGA as pictures (R1205-12): the engine's own frames at chosen points of the cycle, 1366 x 768 (456 x 256
// squares of 3 pixels), in the site's own dyes (app/lib/ui/themes.ts) on the default theme's ground with THEME on (theme.ts:
// themeGround, black 84% of the way to Brilliant Pink), as the page draws it. Reads the compile in Temp/cyclical-out (run
// the check, or `node scripts/cyclical-frame.cjs`, first). Light: Node only, a few seconds.
//   node Temp/cyclical/pictures.cjs <out folder> <name>=<point>[:<knob>=<value>,...] ...   (a point past 1 is the next cycle: 1.02 is its 0.02)
//   Push 4: knobs after a colon, like p4=0.33:parallel=4,spread=step.
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
setTimeout(() => process.exit(3), 2 * 60_000).unref();
const OUT = path.join(__dirname, '..', 'cyclical-out');
const C = require(path.join(OUT, 'cyclical', 'cycle.js'));
const S = require(path.join(OUT, 'cyclical', 'sim.js'));
const E = require(path.join(OUT, 'engine.js'));

const themes = fs.readFileSync(path.join(__dirname, '..', '..', 'app', 'lib', 'ui', 'themes.ts'), 'utf8');
const dyeHex = (camel) => {
  const found = new RegExp(`\\n\\s*${camel}: '(#[0-9a-f]{6})'`, 'i').exec(themes);
  if (!found) throw new Error(`no dye ${camel}`);
  return E.pixelFromHex(found[1]);
};
const kebab = (camel) => camel.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
const palette = {};
for (const name of ['lightBlue', 'white', 'daffodil', 'tangerine', 'salmon', 'deepRed', 'ash', 'moonInk']) palette[kebab(name)] = dyeHex(name);
const ground = E.mix(dyeHex('black'), dyeHex('brilliantPink'), 0.16);

const [folder, ...asks] = process.argv.slice(2);
fs.mkdirSync(folder, { recursive: true });
const w = 456;
const h = 256;
const CELL = 3;
const env = { w, h, pointer: null, solids: [], random: Math.random, ground };
const VALUES = { minutes: 60, detail: 'high', cell: 3 };
const base = C.CYCLE_EPOCH + 24 * 60 * 60_000;

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (type, data) => {
  const head = Buffer.alloc(8);
  head.writeUInt32BE(data.length, 0);
  head.write(type, 4, 'latin1');
  const tail = Buffer.alloc(4);
  tail.writeUInt32BE(crc(Buffer.concat([head.subarray(4), data])), 0);
  return Buffer.concat([head, data, tail]);
};
const png = (pixels, file) => {
  const W2 = w * CELL;
  const H2 = h * CELL;
  const raw = Buffer.alloc((W2 * 3 + 1) * H2);
  for (let y = 0; y < H2; y += 1) {
    const at = y * (W2 * 3 + 1);
    raw[at] = 0;
    for (let x = 0; x < W2; x += 1) {
      let p = pixels[((y / CELL) | 0) * w + ((x / CELL) | 0)];
      if (p === 0) p = ground;
      raw[at + 1 + x * 3] = p & 0xff;
      raw[at + 2 + x * 3] = (p >>> 8) & 0xff;
      raw[at + 3 + x * 3] = (p >>> 16) & 0xff;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W2, 0);
  ihdr.writeUInt32BE(H2, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
};

for (const ask of asks) {
  const [head, knobs = ''] = ask.split(':');
  const [name, point] = head.split('=');
  const f = Number(point);
  const asked = Object.fromEntries(knobs.split(',').filter(Boolean).map((kv) => kv.split('=')));
  // pulse=1 (not a knob): the run is moved so its last frame is a realm flicker's peak, and a second picture, <name>-off,
  // is the same moment drawn once more with the clock just before that flicker (no step between: only the flicker differs).
  const pulse = asked.pulse === '1';
  delete asked.pulse;
  const values = { ...VALUES, ...asked };
  // Run in from a little before (as the page would have), so the goo's slices and bands are those of a running sky.
  let start = base + (f * 60 - 0.2) * 60_000;
  let peak = 0;
  if (pulse) {
    const end = start + 360 * 33.4;
    // realmStart counts from the epoch of cycles.
    const slot = Math.round((end - C.CYCLE_EPOCH) / S.REALM.slot);
    peak = C.CYCLE_EPOCH + S.realmStart(slot) + S.REALM.lasts / 2;
    if (!(S.realmPulse(peak) > 0.99)) throw new Error(`pictures: no flicker at ${peak}`);
    start += peak - end;
  }
  S.CYCLICAL_CLOCK.now = () => start;
  const state = S.cyclicalEngine.init(env, values);
  const pixels = new Uint32Array(w * h);
  for (let k = 1; k <= 360; k += 1) {
    S.CYCLICAL_CLOCK.now = () => start + k * 33.4;
    S.cyclicalEngine.step(state, values, env);
    if (k > 360 - 2 * S.GOO_PARTS) S.cyclicalEngine.render(state, values, pixels, palette, env);
  }
  const file = path.join(folder, `${name}.png`);
  png(pixels, file);
  if (pulse) {
    const lit = pixels.slice();
    S.CYCLICAL_CLOCK.now = () => peak - S.REALM.lasts;
    S.cyclicalEngine.render(state, values, pixels, palette, env);
    png(pixels, path.join(folder, `${name}-off.png`));
    const changed = pixels.reduce((n, p, i) => n + (p !== lit[i] ? 1 : 0), 0);
    const fAt = ((peak - base) / 60_000 / 60) % 1;
    console.log(`${name}: flicker peak at ${fAt.toFixed(3)} of the cycle (asked ${point}); ${changed} squares differ from ${name}-off`);
  }
  const lit = pixels.reduce((n, p) => n + (p !== 0 ? 1 : 0), 0);
  console.log(`${name} ${point}: ${C.phaseAt(f % 1).word}, scale ${C.scaleAt(f % 1).toFixed(3)}, ${lit} of ${w * h} squares lit -> ${file}`);
}
