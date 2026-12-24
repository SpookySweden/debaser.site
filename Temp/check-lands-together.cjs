// THE LANDS TOGETHER (docs/lanes/lands-together/): land grown by rain, who lives where, dunes, thirst, dried seas and fire on one world. Files it reads and plants on (named in full so
// checks:changed picks it up): app/lib/backdrops/starfieldplus/terrain/biome.ts, palette.ts, read.ts, tiles.ts, globe.ts, planet.ts, grown/life.ts, grown/dunes.ts, grown/thirst.ts, grown/water.ts,
// grown/fire-land.ts, app/lib/backdrops/seeing/looking.ts, app/lib/backdrops/cyclical/ground-words.ts.
//   AIMED   every plant's target text is still in its file
//   OFF     every land's switch is off as it ships
//   KINDS   every kind of ground has a name and a number of its own, none left out, their count is counted; each has its inks in every world's palette, its warmth in HEAT, and every table by kind holds them all, twice
// Run: node Temp/check-lands-together.cjs [--only KINDS] [--plants: every plant, three at a time]
const fs = require('node:fs'); const path = require('node:path'); const { spawn } = require('node:child_process'); const assert = require('node:assert/strict');
const B = require('./lands-together/lib.cjs'); const ROOT = path.join(__dirname, '..'); const TERRAIN = path.join(ROOT, 'app/lib/backdrops/starfieldplus/terrain'); const text = (f) => fs.readFileSync(path.join(TERRAIN, f), 'utf8').replace(/\r\n/g, '\n');
const PLANTS = [
  { red: 'KINDS', what: "two lanes' kinds with one number", at: [['biome.ts', 'BARE: 31,', 'BARE: 30,']] },
  { red: 'KINDS', what: 'a kind without inks', at: [['palette.ts', "  [BIOME.MUD]: ['sepia-paper', 'sepia-ink', 0.26, 'tangerine', 0.08],\n", '']] },
  { red: 'KINDS', what: 'the count written by hand', at: [['biome.ts', 'export const BIOMES = Object.keys(BIOME).length;', 'export const BIOMES = 36;']] },
];
const say = (name, t) => console.log(`ok   ${name.padEnd(7)} ${t}`);
const CLAIMS = {
  AIMED() { for (const p of PLANTS) for (const [f, find] of p.at) assert.ok(text(f).includes(find), `AIMED: ${p.what}: ${f} has no "${find.slice(0, 60)}"`); say('AIMED', `${PLANTS.length} plants, each still has its text`); },
  OFF() {
    const L = B.open('none', { read: false });
    const on = { 'GROWN.on (who lives where)': L.LIFE.GROWN.on, 'GROWN.dunes': L.LIFE.GROWN.dunes, 'GROWN.thirst': L.LIFE.GROWN.thirst.on };
    for (const [f, find] of [['grown/switch.ts', 'export const GROWN = { rain: false as boolean };'], ['grown/dry.ts', 'export const GROWN: { dry: boolean } = { dry: false };'], ['grown/thirst.ts', 'GROWN.thirst = { on: false };'], ['grown/life.ts', '= { on: false, dunes: false, thirst: { on: false } };'], ['planet.ts', '= { salt: false, drowned: false, shattered: false };']]) assert.ok(text(f).includes(find), `OFF: ${f} does not ship "${find}"`);
    assert.match(text('grown/fire.ts'), /GROWN_FIRE[^=]*= \{ on: false/, 'OFF: fire'); for (const [k, v] of Object.entries(on)) assert.equal(v, false, `OFF: ${k}`); say('OFF', 'rain, who lives where, dunes, thirst, dried seas, the three new kinds of world and fire: all off');
  },
  KINDS(plants) {
    const L = B.open('all', { plants }); const K = L.T.BIOME; const names = Object.keys(K); const numbers = Object.values(K);
    assert.equal(new Set(numbers).size, names.length, `KINDS: ${names.length} names, ${new Set(numbers).size} numbers`); assert.deepEqual([...numbers].sort((a, b) => a - b), names.map((_, n) => n), 'KINDS: a number left out'); assert.equal(L.T.BIOMES, names.length, `KINDS: counted ${L.T.BIOMES} of ${names.length}`); assert.ok(L.T.BIOMES * 2 < 255, 'KINDS: more than a byte holds twice');
    const palette = L.bench.paletteOf(L); let inks = 0;
    for (const kind of ['temperate', 'ocean', 'desert', 'ice', 'eye', 'salt']) { const { w } = L.bench.worldOf(L, kind, 0); let pal; try { pal = L.T.huedPaletteOf(w, palette, { world: 0xff88aacc, sun: 0xffaaddff }, true); } catch (e) { assert.fail(`KINDS: a kind has no inks on ${kind}: ${e.message}`); } assert.equal(pal.length, L.T.BIOMES * L.T.TONES * 2, `KINDS: ${kind}: ${pal.length} inks`); const four = L.READ.fourInks(w, pal, L.HUE.hueOf(w), L.READ.kindsOn(w), palette, 0xffffffff);
      for (const p of [pal, four]) for (const [name, b] of Object.entries(K)) for (const half of [0, L.T.BIOMES]) { const c = p[(b + half) * L.T.TONES + 2]; const lum = (c & 255) * 0.3 + ((c >>> 8) & 255) * 0.59 + ((c >>> 16) & 255) * 0.11; inks += 1; assert.ok(c >>> 24 === 255 && (lum > 24 || ['MARE', 'BASALT', 'DEEP'].includes(name)), `KINDS: ${name} has no ink on ${kind} (${lum.toFixed(0)})`); } }
    const list = /const GROUND: Readonly<Record<keyof typeof BIOME, number>> = \{([^}]*)\}/.exec(fs.readFileSync(path.join(ROOT, 'app/lib/backdrops/seeing/looking.ts'), 'utf8'))[1]; const warm = [...list.matchAll(/(\w+): /g)].map((m) => m[1]); assert.deepEqual([...warm].sort(), [...names].sort(), 'KINDS: HEAT');
    // Nobody writes the count down: the only 27, 31, 32, 33, 36 or 42 beside the word for it is no number at all.
    const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith('.ts') ? [path.join(d, e.name)] : [])); for (const f of walk(path.join(ROOT, 'app/lib/backdrops'))) for (const l of fs.readFileSync(f, 'utf8').split('\n')) assert.ok(!/BIOMES = \d|biome\w*(?:\[\w+\])? [%<] \d\d/i.test(l), `KINDS: ${path.basename(f)}: ${l.trim().slice(0, 90)}`);
    say('KINDS', `${names.length} kinds, each once, counted; ${inks} inks on six kinds of world; HEAT knows them all`);
  },
};
module.exports = { CLAIMS, PLANTS };
const opt = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1]; };
const run = (args) => new Promise((ok) => { let out = ''; const c = spawn(process.execPath, [__filename, ...args]); c.stdout.on('data', (d) => { out += d; }); c.stderr.on('data', (d) => { out += d; }); c.on('close', (code) => ok({ code, out })); });
const side = async (jobs, many) => { const left = [...jobs]; await Promise.all(Array.from({ length: many }, async () => { while (left.length > 0) await left.shift()(); })); };
(async () => {
  if (process.argv.includes('--plants')) {
    let missed = 0; const all = PLANTS.map((p, n) => ({ ...p, n })).filter((p) => opt('only', p.red).split(',').includes(p.red));
    await side(all.map((p) => async () => { const r = await run(['--one', p.red, '--plant', String(p.n)]); const seen = r.code !== 0 && new RegExp(`${p.red}: `).test(r.out); if (!seen) missed += 1; console.log(`${seen ? 'red ' : 'MISSED'} ${p.red.padEnd(7)} ${p.what}: ${(new RegExp(`${p.red}: [^\\n]*`).exec(r.out)?.[0] ?? r.out.slice(-300)).slice(0, 170)}`); }), 3);
    assert.equal(missed, 0, `${missed} plants missed`); return;
  }
  const one = opt('one', ''); if (one !== '') { const n = opt('plant', ''); await CLAIMS[one](n === '' ? [] : PLANTS[+n].at); return; }
  let bad = 0; await side(Object.keys(CLAIMS).filter((c) => opt('only', c).split(',').includes(c)).map((c) => async () => { const r = await run(['--one', c]); process.stdout.write(r.code === 0 ? r.out : `RED  ${c}\n${r.out.slice(-1500)}\n`); if (r.code !== 0) bad += 1; }), 3);
  if (bad > 0) { console.log(`check-lands-together: ${bad} claims fail`); process.exit(1); } console.log('check-lands-together: all claims held');
})();
