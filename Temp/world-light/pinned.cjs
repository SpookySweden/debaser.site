/* eslint-disable */
/**
 * The prints of the worlds other checks hold (Temp/eye-digest.cjs), when ONE LIGHT is changed on purpose: with it OFF they must be OLD (a folder with the prints made before it), so that nothing but the light has moved;
 * with it on they are printed anew (PINS), and the pictures in them are drawn, without this light and with it, to be looked at first.
 *   node Temp/world-light/pinned.cjs <eye | shattered> <folder for the pictures> [folder of the old prints]
 */
const fs = require('node:fs'), path = require('node:path'), sharp = require('sharp'); const [way, out, before] = process.argv.slice(2); const NAME = way === 'eye' ? 'terrain-eye-others.json' : 'terrain-others.json';
const B = require('../terrain-bake2/loader.cjs'); if (way === 'shattered') B.switchOn(...B.KINDS_ON, 'READ.on'); const load = B.makeLoader(); const T = path.join(B.TERRAIN); const D = require('../eye-digest.cjs');
const ONE = load(path.join(T, 'one-light.ts')).ONE_LIGHT; if (way === 'eye') { load(path.join(T, 'finish.ts')).READ.on = false; load(path.join(T, 'sunair.ts')).EVENING.on = false; }
fs.mkdirSync(out, { recursive: true });
(async () => {
  const frames = { false: [], true: [] }; const own = Buffer.from; // (Each picture the digest takes in is its pixels handed to Buffer.from: kept as they go by.)
  Buffer.from = function (a, ...r) { if (a instanceof ArrayBuffer && (a.byteLength === 96 * 96 * 4 || a.byteLength === 152 * 86 * 4)) frames[ONE.on].push(new Uint32Array(a.slice(0))); return own.call(Buffer, a, ...r); };
  ONE.on = false; const off = D.digest(undefined, 3, load); ONE.on = true; const on = D.digest(undefined, 3, load); Buffer.from = own;
  const old = JSON.parse(fs.readFileSync(before ? path.join(before, NAME) : path.join(__dirname, '..', NAME), 'utf8')); const moved = (a, b) => Object.keys({ ...a.worlds, ...b.worlds }).filter((k) => a.worlds[k] !== b.worlds[k]);
  console.log(`${way}: light off, others than the old prints: ${moved(old, off).join(', ') || 'none'}; facts ${off.facts === old.facts && off.counted === old.counted ? 'the same' : 'MOVED'}; light on, others: ${moved(old, on).join(', ')}`);
  console.log(`PINS ${way} ${JSON.stringify(on)}`);
  const parts = []; const Z = 3; frames.true.forEach((px, n) => { const near = px.length !== 96 * 96; const [w, h] = near ? [152, 86] : [96, 96]; for (const [row, set] of [[0, frames.false], [1, frames.true]]) parts.push({ px: set[n], w, h, left: Math.floor(n / 2) * (152 * Z + 8), top: row * ((96 + 86) * Z + 24) + (near ? 96 * Z + 4 : 0) }); });
  const comp = []; for (const p of parts) { const raw = Buffer.alloc(p.w * p.h * 3); for (let i = 0; i < p.w * p.h; i += 1) { raw[i * 3] = Math.max(11, p.px[i] & 255); raw[i * 3 + 1] = Math.max(13, (p.px[i] >>> 8) & 255); raw[i * 3 + 2] = Math.max(16, (p.px[i] >>> 16) & 255); } comp.push({ input: await sharp(raw, { raw: { width: p.w, height: p.h, channels: 3 } }).resize(p.w * Z, p.h * Z, { kernel: 'nearest' }).png().toBuffer(), left: p.left, top: p.top }); }
  await sharp({ create: { width: Math.ceil(frames.true.length / 2) * (152 * Z + 8), height: 2 * ((96 + 86) * Z + 24), channels: 3, background: '#0b0d10' } }).composite(comp).png().toFile(path.join(out, `pinned-${way}.png`)); console.log(frames.true.length, 'pictures');
})().catch((e) => { console.error(e); process.exit(1); });
