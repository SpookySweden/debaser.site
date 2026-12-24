/*
 * SOFT LANDING's practice pictures beside THE NEW EVENING SKY (`EVENING.on`): what the evening keeps from picture to picture (its net of glows, its tables of colours, a still view's own sky) must not be spoilt by a small
 * picture of another world drawn in between. Down on a world, standing still, the clock taken round its day, a practice picture forced in every third picture for ever: each picture against the same with none.
 *   node Temp/soft-landing/evening.cjs [--kinds green,ocean] [--plant]        --plant: the practice leaves its inks behind (must be red)
 */
const { createHash } = require('node:crypto');
const B = require('./lib.cjs');
const arg = (name, or) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : or);
const kinds = arg('--kinds', 'green,ocean,sand,ice').split(',');
const EVERY = [
  ['globe.ts', '  if (warmed >= WARMS || ts.whole === true', '  if (ts.whole === true'],
  ['globe.ts', '  const n = warmed;\n  warmed += 1;', '  const n = warmed % WARMS;\n  warmed += 1;\n  globalThis.__practised = (globalThis.__practised ?? 0) + 1;'],
  ['globe.ts', '  if (warmed >= WARMS) {\n    standIn = null;', '  if (warmed < 0) {\n    standIn = null;'],
  ['globe.ts', 'const WARM_EVERY = { there: 4, here: 30, down: 1 };', 'const WARM_EVERY = { there: 3, here: 3, down: 3 };'],
];
const PLANT = process.argv.includes('--plant') ? [['globe.ts', '    TONE_INK.set(inks);\n', '']] : [];
async function day(kind, which) {
  globalThis.__practised = 0;
  const p = await B.orbit({ kind, plants: which === 'new' ? [...EVERY, ...PLANT] : [], which, helpers: false, even: true, settle: 0 });
  const Air = p.L('starfieldplus/terrain/sunair.ts');
  if (Air.EVENING.on !== true) throw new Error('the evening is off here: this proves nothing');
  const prints = [], glows = [];
  const keep = () => { prints.push(createHash('sha1').update(new Uint8Array(p.pixels.buffer)).digest('hex').slice(0, 12)); glows.push(Air.evenings() ? 1 : 0); };
  await B.fall(p, 1.5, { low: 0.02, each: keep });
  // (Down there a day is some four minutes of the clock: forty moments of it, thirteen pictures at each.)
  for (let hour = 0; hour < 40; hour += 1) { p.pace.now += 8000; await B.play(p, 13, undefined, keep); }
  return { prints, glows, practised: globalThis.__practised, high: B.high(p) };
}
(async () => {
  let bad = 0;
  for (const kind of kinds) {
    const was = await day(kind, 'old'), now = await day(kind, 'new');
    const others = was.prints.map((x, i) => (x === now.prints[i] ? -1 : i)).filter((i) => i >= 0);
    const glowing = was.glows.reduce((a, b) => a + b, 0);
    const good = others.length === 0 && now.practised > 60 && glowing > 30;
    if (!good) bad += 1;
    console.log(`${good ? 'ok ' : 'RED'} ${kind}: ${was.prints.length} pictures, ${new Set(was.prints).size} different, ${glowing} of them with a low sun's glow, ${now.practised} practice pictures between them (${was.practised} in the other; glow at moments ${[...new Set(was.glows.map((g, i) => (g ? Math.floor((i - 150) / 13) : -1)).filter((x) => x >= 0))].join(" ")}): ${others.length} are not the same${others.length ? `, the first ${others.slice(0, 6).join(', ')}` : ''}; ${was.high.toFixed(4)} high`);
  }
  process.exit(bad === 0 ? 0 : 1);
})().catch((e) => { console.log('RED', e.stack); process.exit(1); });
