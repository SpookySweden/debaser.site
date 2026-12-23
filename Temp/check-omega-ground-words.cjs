/*
 * WHERE AM I, LOW OVER A WORLD (docs/lanes/ground-words/BRIEF.md, 2026-12-22; app/lib/backdrops/cyclical/ground-words.ts and readout.ts `groundLine`):
 *   PLACE  at 200 places on 20 worlds of every kind, the word is what the ground is there: read off the tile the terrain bakes for that very
 *          place (what is drawn), and off its heights, by rules written again here;
 *   THERE  the thing named is there: walked to on the world's own ground, the way the words say and as far as they say (15 degrees, a fifth); north is
 *          the end of the axis from which the world is seen turning anticlockwise, and the KM are along the round ground, of the world's own size;
 *   LAND   over a sea what is named is land, and none lies much nearer that way;
 *   READERS two who come to one place by different roads read the same line;
 *   STEADY adrift for a minute over each of nine worlds, no line stands under three seconds, and lines do change;
 *   NONE   in the sky itself (OMEGA's own engine): a line low over a rocky world, in place of the line it replaces; none higher up, none over a gas giant, and none left behind;
 *   WORDS  a dozen words at most for a place; the distances a person would say, never more than a fifth off; with nothing to measure by, no KM;
 *   MIDDLE the place read is the one drawn in the middle of the view (the frame's own raycast);
 *   COST   a picture's share is a quarter of a millisecond and one place more: coming to a world adds no long frame.
 * Seen red: `--plants` puts one fault in at a time, and each must fail. `--say` prints every claim, `--lines` the lines.
 * Run: node Temp/check-omega-ground-words.cjs
 * @serial: COST is measured by the clock, and beside other checks it reads eight times as much.
 */
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { loadTs } = require('./cyclical/ts-load.cjs');
const LIB = path.join(__dirname, '..', 'app', 'lib', 'backdrops');
const WORDS = path.join(LIB, 'cyclical', 'ground-words.ts');
const READOUT = path.join(LIB, 'cyclical', 'readout.ts');
const DIVE = path.join(LIB, 'cyclical', 'dive.ts');
/** Each: the claim that must go red, the file, the text and what is put in its place. */
const PLANTS = {
  'north turned round': ['THERE', WORDS, '% 8) + 8) % 8 };', '% 8) + 12) % 8 };'],
  'a world that turns backwards taken for one that does not': ['THERE', WORDS, '(backwards(w) ? 4 : 0)', '0'],
  'east and west changed over': ['THERE', WORDS, 'bearing: Math.atan2(east, north)', 'bearing: Math.atan2(-east, north)'],
  'measured straight through the world': ['THERE', WORDS, 'far: Math.atan2(Math.hypot(north, east), up)', 'far: Math.hypot(up - 1, north, east)'],
  'every world the size of the Earth': ['THERE', WORDS, 'w.radius * UNITS.earthsPerRadius * 6371', '6371'],
  "the word from the picture's colour": ['PLACE', WORDS, 'if (COLD.has(biome)) return ICE;', 'if (COLD.has(biome) || biome === BIOME.SALT || biome === BIOME.DUNES || biome === BIOME.COLD_DESERT) return ICE;'],
  'the sea bed taken for ground': ['PLACE', WORDS, 'if (isSea(biome)) return biome === BIOME.SEA_ICE ? ICE : SEA;', ''],
  'the small rivers passed over': ['THERE', WORDS, 'RIVER_FLOW = 1', 'RIVER_FLOW = 6'],
  'lakes forgotten': ['PLACE', WORDS, 'if (!near) return false;', 'return false;'],
  'every rise a range': ['PLACE', WORDS, 'mountains: 0.12', 'mountains: 0.03'],
  'a crater read off the wrong lattice': ['PLACE', WORDS, 'layer += 1, s *= 1.9', 'layer += 1, s *= 1.8'],
  'the sea floor named as land': ['LAND', WORDS, 'FP, false) >= 0 ? LAND', 'FP, false) >= -0.2 ? LAND'],
  'the rings too far apart': ['LAND', WORDS, 'by: 1.15', 'by: 3'],
  'the far ring taken for the shore': ['LAND', WORDS, 'k < 3 && a < b', 'false'],
  'a line that flickers': ['STEADY', WORDS, 'HOLD = 3500', 'HOLD = 0'],
  'a line that never changes': ['STEADY', WORDS, 'HOLD = 3500', 'HOLD = 1e12'],
  'the road there remembered': ['READERS', WORDS, '(settled && moved > 0) || ', ''],
  'said from high up': ['NONE', WORDS, 'from: RAYCAST_FROM, till: RAYCAST_FROM * 1.15', 'from: 1, till: 1.2'],
  'left behind on the way out': ['NONE', DIVE, 'if (known !== undefined) GROUND_OF.delete(galaxy);', ''],
  'the straight look, the ground lying flat': ['MIDDLE', WORDS, 'STANDS = 5', 'STANDS = 0'],
  'KM with nothing to measure by': ['WORDS', READOUT, "measured ? `${kmSaid(km).toLocaleString('en-US')} KM`", "true ? `${kmSaid(km).toLocaleString('en-US')} KM`"],
  'all of it in one picture': ['COST', DIVE, '() => CYCLICAL_CLOCK.perf() - from >= SHARE_MS', 'never'],
};
const ONLY = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : null;
if (process.argv.includes('--plants')) {
  let missed = 0;
  const names = Object.keys(PLANTS);
  const run = (name) =>
    new Promise((done) => {
      const child = spawn(process.execPath, [__filename, '--plant', name, '--only', PLANTS[name][0]], { stdio: ['ignore', 'pipe', 'pipe'] });
      let said = '';
      child.stdout.on('data', (d) => (said += d));
      child.stderr.on('data', (d) => (said += d));
      child.on('close', (code) => {
        const red = new RegExp(`^RED ${PLANTS[name][0]}[^\\n]*`, 'm').exec(said);
        if (code !== 1 || red === null) missed += 1;
        console.log(code === 1 && red !== null ? `caught: ${name} (${red[0].slice(0, 190)})` : `MISSED: ${name}\n${said.slice(-600)}`);
        done();
      });
    });
  (async () => {
    await Promise.all(Array.from({ length: Math.max(1, Math.min(4, os.cpus().length)) }, async () => { while (names.length > 0) await run(names.shift()); }));
    process.exit(missed === 0 ? 0 : 1);
  })();
  return;
}
/** The whole of it: four parts side by side, each a process of its own. */
const PARTS = ['PLACE,THERE,LAND', 'READERS', 'STEADY,WORDS', 'NONE,MIDDLE,COST'];
if (ONLY === null) {
  let bad = 0;
  Promise.all(PARTS.map((part) => new Promise((done) => {
    const child = spawn(process.execPath, [__filename, '--only', part, ...process.argv.slice(2)], { stdio: ['ignore', 'pipe', 'pipe'] });
    let said = '';
    child.stdout.on('data', (d) => (said += d));
    child.stderr.on('data', (d) => (said += d));
    child.on('close', (code) => {
      if (code !== 0) bad += 1;
      console.log(`${part}\n${said.trimEnd()}`);
      done();
    });
  }))).then(() => process.exit(bad === 0 ? 0 : 1));
  return;
}
const plantAt = process.argv.indexOf('--plant');
if (plantAt > 0) {
  const [, file, from, to] = PLANTS[process.argv[plantAt + 1]];
  const real = fs.readFileSync;
  const text = real(file, 'utf8');
  if (text.split(from).length !== 2) throw new Error(`once, not ${text.split(from).length - 1} times: ${from}`);
  fs.readFileSync = (name, ...rest) => (path.resolve(String(name)) === file ? text.replace(from, () => to) : real(name, ...rest));
}
const mod = (name) => loadTs(path.join(LIB, ...`${name}.ts`.split('/')));
const T = mod('starfieldplus/terrain/index');
const PLANET = mod('starfieldplus/terrain/planet');
const G = mod('cyclical/ground-words');
const R = mod('cyclical/readout');
const systems = mod('starfieldplus/universe').makeUniverse();
const bodies = mod('starfieldplus/layers').bodiesOf(systems);

let red = 0;
let green = 0;
const claim = (name, right, what) => {
  if (right) green += 1;
  else red += 1;
  if (!right || process.argv.includes('--say')) console.log(`${right ? 'ok ' : 'RED'} ${name}: ${what}`);
};
const doing = (...names) => names.some((name) => ONLY.split(',').includes(name));

/* ---- the worlds: 20, the most of the kinds with the most to say */
const COUNT = { temperate: 5, ocean: 2, desert: 2, ice: 3, volcanic: 2, eye: 2, metal: 1, airless: 3 };
const worlds = [];
for (const system of bodies) {
  for (const body of system.bodies) {
    if (body.moon !== -1 || body.kind === 'gas' || body.kind === 'anomaly' || body.radius > 0.36) continue;
    const { kind } = PLANET.worldBasics(body, system.suns[0]);
    if (!(COUNT[kind] > 0)) continue;
    COUNT[kind] -= 1;
    worlds.push({ body, sun: system.suns[0], kind });
  }
}
const made = new Map();
/** A world, its tiles and its rivers, made when first wanted. */
function make(at) {
  let one = made.get(at);
  if (one === undefined) {
    const w = T.makeWorld(at.body, at.sun);
    T.meansOf(w);
    one = { w, net: T.makeWorldTiles(w, true).rivers, tiles: new Map() };
    made.set(at, one);
  }
  return one;
}

/* ---- the ground, by rules written again: vectors, the drawn tile, the heights */
const norm = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** Round the pole (0, 1, 0): the world turns so (`turns.ts`: right-handed), so that is east, and north is square to it on the left. */
const walk = (p, degrees, far) => {
  const east = norm(cross([0, 1, 0], p));
  const north = cross(p, east);
  const [c, s] = [Math.cos((degrees * Math.PI) / 180), Math.sin((degrees * Math.PI) / 180)];
  const way = north.map((n, i) => n * c + east[i] * s);
  return p.map((x, i) => x * Math.cos(far) + way[i] * Math.sin(far));
};
/** The rises the table in the lane's folder gives (WORDS.md), not the file's own. */
const RISE = { hills: 0.03, mountains: 0.12 };
const LEVEL = 7;
/** The drawn tile holding a place (7 levels down: a sample every 0.001 radians), its parents baked as the terrain bakes them, and where in it. */
function tileAt(one, p) {
  T.faceOf(...p);
  const [face, a, b] = [T.FA[0], T.FA[1], T.FA[2]];
  let tile = null;
  for (let level = 0; level <= LEVEL; level += 1) {
    const side = 2 / (1 << level);
    const [i, j] = [a, b].map((v) => Math.min((1 << level) - 1, Math.max(0, Math.floor((v + 1) / side))));
    const key = `${face}:${level}:${i}:${j}`;
    let t = one.tiles.get(key);
    if (t === undefined) {
      t = mod('starfieldplus/terrain/tiles').makeTile(face, level, i, j, tile, one.w.eight);
      T.bakeTile(one.w, t, 0, one.net);
      one.tiles.set(key, t);
    }
    tile = t;
  }
  return { tile, u: ((a - tile.a0) / tile.side) * (T.TILE - 1), v: ((b - tile.b0) / tile.side) * (T.TILE - 1) };
}
const B = T.BIOME;
const NAME = T.BIOME_NAMES;
/** What is drawn within `reach` samples of a place: how many samples of each biome. */
function drawnAt(one, p, reach) {
  const { tile, u, v } = tileAt(one, p);
  const out = {};
  let n = 0;
  for (let j = 0; j < T.TILE; j += 1) for (let i = 0; i < T.TILE; i += 1) {
    if (Math.hypot(i - u, j - v) > reach) continue;
    const name = NAME[tile.biome[j * T.TILE + i]];
    out[name] = (out[name] ?? 0) + 1;
    n += 1;
  }
  return { share: (...names) => names.reduce((a, name) => a + (out[name] ?? 0), 0) / n, out };
}
const heightAt = (w, q) => T.sample(w, ...q, 0.001, false);
/** The ground's rise and fall round a place: 24 places in two rings, not the six the words go by. */
function riseAt(w, p) {
  const all = [heightAt(w, p)];
  for (const [far, turn] of [[0.003, 0], [0.0018, 15]]) for (let k = 0; k < 12; k += 1) all.push(heightAt(w, walk(p, k * 30 + turn, far)));
  return Math.max(...all) - Math.max(w.hasSea ? 0 : -Infinity, Math.min(...all));
}
const out = T.makeRiverOut();
const waterNear = (one, p, reach, what) => {
  for (const far of [0, reach / 2, reach]) for (let k = 0; k < (far === 0 ? 1 : 16); k += 1) {
    const q = walk(p, k * 22.5, far);
    if (heightAt(one.w, q) < 0) continue;
    T.riverAt(one.net, ...q, 0.0005, out);
    if (what === 'LAKE' ? out.lake > 0.4 : out.river > 0.3) return true;
  }
  return false;
};
/** A bowl: from its middle or not, most ways out climb to a rim and most of those come down again past it. */
function bowlAt(w, p) {
  const h = heightAt(w, p);
  let walls = 0;
  for (let k = 0; k < 16; k += 1) {
    let top = -Infinity;
    for (let far = 0.002; far < 0.16; far *= 1.15) top = Math.max(top, heightAt(w, walk(p, k * 22.5, far)) - h);
    if (top > 0.05) walls += 1;
  }
  return walls;
}
/** Whether a place is what a word says, or null where that is a matter of taste (a rise near a threshold). */
function isTrue(one, p, word) {
  const { w } = one;
  const near = drawnAt(one, p, 2.5);
  const h = heightAt(w, p);
  if (word === 'SEA') return h < 0 && near.share('SEA', 'DEEP', 'SHELF', 'SEA_ICE') > 0.4;
  if (word === 'LAND') return h >= 0;
  if (word === 'ICE') return near.share('ICE', 'SNOW', 'SEA_ICE') > 0.4;
  if (word === 'LAVA') return near.share('LAVA') > 0.3;
  if (word === 'LAKE') return h >= 0 && waterNear(one, p, 0.001, 'LAKE') && near.share('SHELF') > 0.3;
  if (word === 'SHORE') return h >= 0 && waterNear(one, p, 0.0017, 'LAKE');
  if (word === 'RIVER') return h >= 0 && waterNear(one, p, 0.0022, 'RIVER') && drawnAt(one, p, 3).share('SHELF') > 0;
  if (word === 'CRATER') return bowlAt(w, p) >= 11;
  if (near.share('SEA', 'DEEP') > 0.5 || (w.hasSea && h < 0)) return false;
  const rise = riseAt(w, p);
  if (word === 'MOUNTAINS') return rise >= RISE.mountains * 0.85;
  if (word === 'HILLS') return rise >= RISE.hills * 0.85 && rise <= RISE.mountains * 1.6;
  if (rise > RISE.hills * 1.8) return false;
  if (word === 'BEACH') return near.share('SAND') > 0.3 && [...Array(24).keys()].some((k) => heightAt(w, walk(p, k * 15, 0.0031)) < 0);
  // (A valley's banks are drawn green in dry country: `tiles.ts`.)
  if (word === 'DESERT') return near.share('DUNES', 'HOT_DESERT', 'SALT', 'COLD_DESERT', 'GRASS', ...(w.kind === 'eye' ? ['BASALT'] : [])) > 0.5;
  if (word === 'FOREST') return near.share('FOREST', 'BOREAL', 'JUNGLE') > 0.4;
  if (word === 'PLAIN') return near.share('FOREST', 'BOREAL', 'JUNGLE', 'ICE', 'SNOW', 'SEA_ICE', 'DUNES', 'HOT_DESERT', 'SALT', 'LAVA', 'SEA', 'DEEP') < 0.6;
  return false;
}
const metersOf = (said) => (said.thing < 0 ? [['ground', said.word]] : [['ground', said.word], ['ground-to', said.thing], ['ground-km', said.km], ['ground-way', said.way]]).map(([id, value]) => ({ id, value }));
const lineOf = (said) => (said === null ? null : R.whereLine([{ id: 'scale', value: 3 }, { id: 'sun-au', value: 1 }, ...metersOf(said)]));
/** All of it at once, as a picture that stands still has it. */
const atOnce = (one, p) => {
  const g = G.newGroundWords();
  G.groundStep(g, one.w, one.net, p, 0, G.never);
  return g.said;
};
/** What a line says, read back from its words alone. */
const THINGS = { LAND: 'LAND', 'THE SEA': 'SEA', 'A LAKE': 'LAKE', 'A RIVER': 'RIVER', HILLS: 'HILLS', MOUNTAINS: 'MOUNTAINS', ICE: 'ICE', LAVA: 'LAVA', 'A PLAIN': 'PLAIN', 'A CRATER': 'CRATER', 'ITS RIM': 'RIM' };
const readBack = (line) => {
  const m = /^(.+) · (.+) ([\d,]+) KM ([A-Z-]+)$/.exec(line);
  return m === null ? null : { thing: THINGS[m[2]], km: Number(m[3].replace(/,/g, '')), degrees: ['NORTH', 'NORTH-EAST', 'EAST', 'SOUTH-EAST', 'SOUTH', 'SOUTH-WEST', 'WEST', 'NORTH-WEST'].indexOf(m[4]) * 45 };
};
/** The rim: at the end of the way the ground stands well over where you set out, and falls again on both sides of it. */
const rimThere = (w, p, degrees, from, to) => {
  const h = heightAt(w, p);
  for (let far = from; far <= to; far += (to - from) / 24) if (heightAt(w, walk(p, degrees, far)) > h + 0.03) return true;
  return false;
};

/* ---- PLACE, THERE, LAND: 200 places */
const PLACES = 10;
const tally = {};
let seaLines = 0;
let nothing = 0;
let back = 0;
if (doing('PLACE', 'THERE', 'LAND')) {
  const points = T.fibonacci(PLACES * worlds.length * 7);
  let at = 0;
  for (const each of worlds) {
    const one = make(each);
    const kmARadian = each.body.radius * 12.5 * 6371;
    for (let n = 0; n < PLACES; n += 1) {
      // (Every fourth asked to be out of the sea: an ocean world is nearly all one word.)
      let p;
      do {
        p = [points[at * 3], points[at * 3 + 1], points[at * 3 + 2]];
        at = (at + 37) % (points.length / 3);
      } while (one.w.hasSea && n % 4 !== 0 && heightAt(one.w, p) < 0 && Math.abs((at * 7) % 5) > 0);
      const said = atOnce(one, p);
      if (said === null) {
        for (const name of ['PLACE', 'THERE', 'LAND'].filter((each) => doing(each))) claim(name, false, `${each.body.id}: nothing is said at ${p}`);
        continue;
      }
      const word = R.GROUND[said.word];
      const line = lineOf(said);
      const where = `${each.body.id} (${each.kind}) ${p.map((v) => v.toFixed(3)).join(' ')}: ${line}`;
      tally[word] = (tally[word] ?? 0) + 1;
      if (process.argv.includes('--lines')) console.log(where);
      if (doing('PLACE')) claim('PLACE', isTrue(one, p, word), `${where} | drawn ${JSON.stringify(drawnAt(one, p, 2.5).out)}, rise ${riseAt(one.w, p).toFixed(3)}, height ${heightAt(one.w, p).toFixed(3)}${word === 'CRATER' ? `, walls ${bowlAt(one.w, p)} of 16` : ''}`);
      const to = readBack(line);
      // (`walk` goes by the ground's y; north is the pole it turns anticlockwise about, which is the other where the world turns backwards.)
      if (to !== null && each.body.spin < 0) {
        to.degrees += 180;
        back += 1;
      }
      if (to === null) {
        nothing += 1;
        continue;
      }
      const far = to.km / kmARadian;
      if (doing('THERE')) {
        let there = false;
        const drawn = new Set(['ICE', 'LAVA', 'PLAIN', 'LAKE', 'RIVER']).has(to.thing);
        for (const off of [0, 4, -4, 8, -8, 12, -12, 15, -15]) {
          if (to.thing === 'RIM') there ||= rimThere(one.w, p, to.degrees + off, far * 0.8, far * 1.2);
          // (A thing is met at its edge: a pace on, it is all round you.)
          else for (let share = 0.8; share <= 1.2001 && !there; share += drawn ? 0.05 : 0.02) there = to.thing !== 'CRATER' ? isTrue(one, walk(p, to.degrees + off, far * share + (share === 1 ? 0.001 : 0)), to.thing) : ([0.004, 0.008, 0.016, 0.03].some((more) => bowlAt(one.w, walk(p, to.degrees + off, far * share + more)) >= 9));
          if (there) break;
        }
        claim('THERE', there, `${where} | walked ${far.toFixed(4)} radians at ${to.degrees} degrees, and it is not there`);
        // To the KM: how far the words have it before it is rounded is the very length of the way, round the world.
        const found = G.newGroundWords();
        G.groundStep(found, one.w, one.net, p, 0, G.never);
        const end = [found.found.x, found.found.y, found.found.z];
        const arc = 2 * Math.asin(Math.min(1, Math.hypot(...end.map((v, i) => v - p[i])) / 2)) * kmARadian;
        claim('THERE', Math.abs(said.km / arc - 1) < 0.005, `${where} | said ${said.km.toFixed(0)} KM, and it is ${arc.toFixed(0)} round the ground`);
      }
      if (to.thing === 'LAND' && doing('LAND')) {
        seaLines += 1;
        const [x, y, z] = (() => { const g = G.newGroundWords(); G.groundStep(g, one.w, one.net, p, 0, G.never); return [g.found.x, g.found.y, g.found.z]; })();
        claim('LAND', heightAt(one.w, [x, y, z]) >= 0, `${where} | the land named is at height ${heightAt(one.w, [x, y, z]).toFixed(3)}`);
        // Its near edge, not somewhere on it: a twentieth of the way short of it is sea still.
        const line = G.wayFrom(p, [x, y, z]);
        // (But at the least distance there is a word for: that shore is beside you.)
        if (line.far > 0.0018) claim('LAND', heightAt(one.w, G.goFrom(p, line.bearing, line.far * 0.95)) < 0, `${where} | land already ${(line.far * 0.95 * kmARadian).toFixed(0)} KM out that way`);
        // None much nearer, by the eight ways: a strip of it as wide as the words ask (0.002) every ring closer than three quarters of the way.
        let sooner = null;
        for (let way = 0; way < 360 && sooner === null; way += 45) for (const off of [-12, -4, 4, 12]) {
          for (let d = 0.0016; d < far * 0.72 && sooner === null; d *= 1.02) {
            if ([0, 0.0015, 0.003, 0.0045, d * 0.08, d * 0.16].every((more) => heightAt(one.w, walk(p, way + off, d + more)) >= 0)) sooner = `${(d * kmARadian).toFixed(0)} KM at ${way + off}`;
          }
        }
        claim('LAND', sooner === null, `${where} | nearer: ${sooner}`);
      }
    }
  }
  console.log(`   ${PLACES * worlds.length} places on ${worlds.length} worlds: ${Object.entries(tally).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ')}; ${seaLines} over a sea with land named; ${nothing} with nothing to go to`);
  if (doing('PLACE')) {
    // The craters, few and far between: looked for on the three airless worlds, each held to the bowl the heights make.
    let bowls = 0;
    const many = T.fibonacci(420);
    for (const each of worlds.filter((one) => one.kind === 'airless')) for (let n = 0; n < 420; n += 1) {
      const p = [many[n * 3], many[n * 3 + 1], many[n * 3 + 2]];
      if (R.GROUND[G.kindAt(make(each).w, null, p)] !== 'CRATER') continue;
      bowls += 1;
      claim('PLACE', bowlAt(make(each).w, p) >= 11, `${each.body.id} ${p.map((v) => v.toFixed(3)).join(' ')}: A CRATER FLOOR, with walls ${bowlAt(make(each).w, p)} ways of 16`);
    }
    console.log(`   ${bowls} crater floors in 1,260 places on the airless worlds`);
    claim('PLACE', bowls >= 40, `crater floors are found (${bowls})`);
  }
  claim('PLACE', Object.keys(tally).length >= 9 || !doing('PLACE'), `at least nine of the words met (${Object.keys(tally).length})`);
  if (doing('THERE')) {
    // EDIT sets a world that kept one face to its sun turning backwards: the world made again keeps `locked` (`globe.ts` `retuned`), and its north changes ends all the same.
    const one = make(worlds.find((each) => each.kind === 'airless'));
    const p = norm([0.4, 0.3, 0.8]);
    const [on, against] = [0.1, -0.1].map((spin) => atOnce({ ...one, w: { ...one.w, locked: true, spin } }, p));
    claim('THERE', on.thing >= 0 && against.thing === on.thing && against.way === (on.way + 4) % 8, `a locked world set turning backwards: "${lineOf(on)}" becomes "${lineOf(against)}"`);
  }
  claim('THERE', back >= 10, `ways told on worlds that turn backwards (${back})`);
  claim('LAND', seaLines >= 25 || !doing('LAND'), `at least 25 seas with land named (${seaLines})`);
}

/* ---- ...and water drawn plainly nearer than the thing named is not passed over: on five temperate worlds, level land, in the eight ways */
if (doing('THERE')) {
  let asked = 0;
  const passed = [];
  for (const each of worlds.filter((one) => one.kind === 'temperate')) {
    const one = make(each);
    const watery = (q) => /^(SHELF|SEA|DEEP)$/.test((() => { const { tile, u, v } = tileAt(one, q); return NAME[tile.biome[Math.round(v) * T.TILE + Math.round(u)]]; })());
    const many = T.fibonacci(700);
    for (let n = 0, here = 0; n < 700 && here < 24; n += 1) {
      const p = [many[n * 3], many[n * 3 + 1], many[n * 3 + 2]];
      const h = heightAt(one.w, p);
      if (h < 0 || h > 0.08) continue;
      const g = G.newGroundWords();
      G.groundStep(g, one.w, one.net, p, 0, G.never);
      if (!g.found || !['PLAIN', 'FOREST', 'DESERT'].includes(R.GROUND[g.said.word])) continue;
      here += 1;
      asked += 1;
      const { far } = G.wayFrom(p, [g.found.x, g.found.y, g.found.z]);
      let nearer = null;
      for (let d = 0.002; d < Math.min(0.03, far * 0.7) && nearer === null; d *= 1.12) for (let a = 0; a < 48 && nearer === null; a += 1) {
        if (a % 6 > 1 && a % 6 < 5) continue;
        const q = walk(p, a * 7.5, d);
        if (watery(q) && [...Array(8).keys()].filter((k) => watery(walk(q, k * 45, 0.0015))).length >= 7) nearer = `${each.body.id}: ${lineOf(g.said)}, and water at ${(d / far).toFixed(2)} of the way`;
      }
      if (nearer !== null) passed.push(nearer);
    }
  }
  claim('THERE', asked >= 100 && passed.length <= asked * 0.03, `water drawn nearer passed over at ${passed.length} of ${asked} places: ${passed.slice(0, 3).join('; ')}`);
  console.log(`   water drawn nearer than the thing named passed over at ${passed.length} of ${asked} places`);
}

/* ---- READERS: by two roads to one place, a picture at a time */
const spend = (n) => { let left = n; return () => left-- <= 0; };
if (doing('READERS')) {
  let told = 0;
  for (const each of worlds.filter((_, i) => i % 2 === 0)) {
    const one = make(each);
    for (let n = 0; n < 4; n += 1) {
      const end = norm([Math.sin(n * 2.1 + 0.3), Math.cos(n * 1.7) * 0.7, Math.cos(n * 2.1 + 0.3)]);
      const lines = [[70, 0.03, 31], [200, 0.011, 7]].map(([degrees, far, units]) => {
        const g = G.newGroundWords();
        let now = degrees * 1000;
        for (let k = 0; k <= 700; k += 1) {
          G.groundStep(g, one.w, one.net, walk(end, degrees, far * Math.max(0, 1 - k / 400)), now, spend(units));
          now += 1000 / 60;
        }
        for (let k = 0; k < 400; k += 1) G.groundStep(g, one.w, one.net, walk(end, degrees, 0), (now += 20), spend(20));
        return lineOf(g.said);
      });
      told += 1;
      claim('READERS', lines[0] === lines[1] && lines[0] === lineOf(atOnce(one, walk(end, 70, 0))), `${each.body.id} (${each.kind}): "${lines[0]}" and "${lines[1]}"`);
    }
  }
  console.log(`   ${told} places come to by two roads`);
}

/* ---- STEADY: the terrain's own camera left alone, drifting low down */
if (doing('STEADY')) {
  let changes = 0;
  let least = Infinity;
  for (const each of worlds.filter((_, i) => i % 2 === 1).slice(0, 9)) {
    const one = make(each);
    for (const high of [0.004, 0.025]) {
      const c = T.makeCamera(0.4, 0.35, -0.8, 0.2, 0.9, 0.3, 1 + high, 0.003);
      c.idle = 100;
      const g = G.newGroundWords();
      let was = null;
      let since = 0;
      for (let k = 0; k < 60 * 60; k += 1) {
        T.cameraStep(c, 1 / 60, 0.5);
        const now = (k * 1000) / 60;
        // (Three pictures in four: the search is as quick, and the check too.)
        if (k % 4 === 0) G.groundStep(g, one.w, one.net, G.middleOf(one.w, c), now, spend(12));
        // The corner is told twice a second.
        if (k % 30 !== 0) continue;
        const line = lineOf(g.said);
        if (line === was) continue;
        if (was !== null) {
          changes += 1;
          least = Math.min(least, now - since);
          if (now - since < 3000) claim('STEADY', false, `${each.body.id}: "${was}" stood ${((now - since) / 1000).toFixed(1)} s, then "${line}"`);
        }
        if (process.argv.includes('--lines')) console.log(`   ${each.body.id} ${(now / 1000).toFixed(1)}s ${line}`);
        was = line;
        since = now;
      }
      claim('STEADY', was !== null, `${each.body.id} at ${high}: a line stands (${was})`);
    }
  }
  claim('STEADY', changes >= 20, `adrift 18 minutes the lines do change (${changes} times)`);
  console.log(`   adrift 18 minutes over nine worlds: ${changes} changes, the shortest a line stood ${(least / 1000).toFixed(1)} s`);
}

/* ---- WORDS */
if (doing('WORDS')) {
  const here = R.GROUND.filter((name) => !['LAND', 'RIM'].includes(name));
  const nouns = new Set(here.map((name) => R.GROUND_WORDS[name][0].replace(/^(OVER THE|OVER A|OVER|BY A|A) /, '')));
  claim('WORDS', nouns.size <= 12, `a dozen words for a place (${[...nouns].join(', ')})`);
  let worst = 0;
  const steps = new Set();
  for (let km = 10; km < 40000; km *= 1.003) {
    worst = Math.max(worst, Math.abs(R.kmSaid(km) / km - 1));
    steps.add(R.kmSaid(km));
  }
  claim('WORDS', worst < 0.17 && [10, 20, 50, 100, 400, 1000].every((km) => steps.has(km)) && steps.size < 60, `said in steps (${steps.size} of them), ${(worst * 100).toFixed(0)}% off at the most`);
  const say = (word, thing, km, way, f) => R.whereLine([{ id: 'scale', value: 3 }, { id: 'sun-au', value: 0.4 }, { id: 'heart-ly', value: 26000 }, { id: 'kind', value: 1 }, ...metersOf({ word: R.GROUND.indexOf(word), thing: thing === null ? -1 : R.GROUND.indexOf(thing), km, way })], f);
  for (const [got, want] of [
    [say('SEA', 'LAND', 411, 0), 'OVER OPEN SEA · LAND 400 KM NORTH'],
    [say('SEA', 'LAND', 41, 3), 'OVER THE SEA · LAND 40 KM SOUTH-EAST'],
    [say('SEA', null, 0, 0), 'OVER OPEN SEA'],
    [say('PLAIN', 'HILLS', 63, 2), 'A PLAIN · HILLS 60 KM EAST'],
    [say('SHORE', 'SEA', 88, 5), 'BY A LAKE · THE SEA 90 KM SOUTH-WEST'],
    [say('CRATER', 'RIM', 29, 0), 'A CRATER FLOOR · ITS RIM 30 KM NORTH'],
    [say('SEA', 'LAND', 12345, 6, 0.4), 'OVER OPEN SEA · LAND 12,000 KM WEST'],
  ]) claim('WORDS', got === want, `"${got}", not "${want}"`);
  // The hour's end, where the corner gives no size: the way alone.
  const K = mod('cyclical/cosmology');
  let unmeasured = null;
  for (let f = 0; f < 1; f += 0.001) if (!K.measuresAt(f).size) unmeasured = f;
  claim('WORDS', unmeasured !== null && say('SEA', 'LAND', 411, 0, unmeasured) === 'OVER OPEN SEA · LAND TO THE NORTH', `with nothing to measure by: "${unmeasured === null ? 'no such moment' : say('SEA', 'LAND', 411, 0, unmeasured)}"`);
}

/* ---- NONE, MIDDLE, COST: OMEGA's own engine, inside a galaxy, at a rocky world and at a gas giant */
if (doing('NONE', 'MIDDLE', 'COST')) {
  const [D, S, C, K, E, ST] = [mod('cyclical/dive'), mod('cyclical/sim'), mod('cyclical/cycle'), mod('knobs'), mod('engine'), mod('starfieldplus/sim')];
  const { CYCLICAL_DEF } = mod('cyclical/def');
  const PALETTE = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, (n * 151 + 60) % 256)]));
  const [w, h] = [240, 135];
  const env = { w, h, pointer: null, solids: [], random: () => 0.5, ground: 0 };
  const values = K.parseValues(CYCLICAL_DEF, { detail: 'low', twinkle: 0, crowd: 0, cell: 8 });
  let now = C.CYCLE_EPOCH + 424 * 3_600_000 + 25 * 60_000;
  S.CYCLICAL_CLOCK.now = () => now;
  S.AUTO.on = false;
  const engine = D.omegaEngine;
  const state = engine.init(env, values);
  const pixels = new Uint32Array(w * h);
  const picture = () => {
    now += 1000 / 60;
    engine.step(state, values, env);
    engine.render(state, values, pixels, PALETTE, env);
  };
  engine.step(state, values, env);
  // Into a spiral that has lit, as a click goes.
  const { matter } = state.cosmos.cycle;
  const P = mod('cyclical/places');
  const { kind } = P.placesOf(state.cosmos.cycle);
  const dot = Array.from({ length: matter.n }, (_, i) => i).find((i) => state.cosmos.rails.matterIn[i] !== 1 && P.KIND_IDS[kind[P.patchIndexOf(matter.qx[i], matter.qy[i])]] === 'spiral' && state.cosmos.cycle.ignite[i] < 0.38 && mod('cyclical/galaxies').galaxySeed(state.cosmos.u, state.cosmos.n, matter, i) !== mod('cyclical/galaxies').HOME_SEED);
  claim('NONE', dot !== undefined, 'a lit spiral to go into');
  D.dive(state, dot, values, env);
  for (let k = 0; k < 400 && state.rung !== 'galaxy'; k += 1) picture();
  claim('NONE', state.rung === 'galaxy', `in a galaxy (${state.rung})`);
  const { galaxy } = state;
  /** To a planet and down to `high` radii over it, by the sky's own flight and the terrain's own camera. */
  const goDown = (test, high) => {
    for (let k = 0; k < galaxy.systems.length; k += 1) for (let p = 0; p < galaxy.systems[k].planets.length; p += 1) {
      if (!test(bodiesIn(k).find((b) => b.planet === p && b.moon === -1))) continue;
      ST.goTo(galaxy, k, D.galaxyValues(state, values), p);
      for (let n = 0; n < 1500 && (galaxy.visit === null || galaxy.visit.planet !== p || galaxy.visit.arrive < 1); n += 1) picture();
      galaxy.visit.zoom = 0.05;
      for (let n = 0; n < 900 && galaxy.visit.terrain == null; n += 1) picture();
      if (galaxy.visit.terrain) T.cameraClimb(galaxy.visit.terrain.c, 1 + high);
      for (let n = 0; n < 240; n += 1) picture();
      return true;
    }
    return false;
  };
  const LAYERS = mod('starfieldplus/layers');
  const bodiesIn = (k) => LAYERS.bodiesOf(galaxy.systems)[k].bodies;
  const read = () => engine.meters(state, values, env);
  const rocky = (b) => b !== undefined && b.kind === 'rocky' && b.air > 0 && b.radius < 0.3 && b.locked !== true;
  claim('NONE', goDown(rocky, 0.06) && galaxy.visit.terrain != null, 'come to a rocky world, the terrain camera on it');
  claim('NONE', !read().some((m) => m.id === 'ground'), `at 0.06 radii up, no line yet (${R.whereLine(read())})`);
  T.cameraClimb(galaxy.visit.terrain.c, 1.01);
  for (let n = 0; n < 700; n += 1) picture();
  const line = R.whereLine(read());
  claim('NONE', read().some((m) => m.id === 'ground') && !/FROM ITS SUN/.test(line) && / · .* KM /.test(line), `at 0.01 up the line is the ground's: "${line}"`);
  const { c } = galaxy.visit.terrain;
  // MIDDLE: the raycast's own hit in the middle of the frame, over high ground with low ground ahead (it stands up, and the camera rides over it) at three heights: how far ahead of the place under the camera, the
  // same whichever frame it is told in.
  if (doing('MIDDLE')) {
    const world = T.terrainWorld(galaxy.terrain, galaxy.systems, galaxy.visit.system, galaxy.visit.planet);
    const spots = T.fibonacci(6000);
    // (The three where the ground falls away the most in front.)
    const falls = Array.from({ length: 6000 }, (_, n) => [spots[n * 3], spots[n * 3 + 1], spots[n * 3 + 2]])
      .map((p) => ({ p, fall: T.sample(world, ...p, 0.007, false) - Math.max(0, ...[0.008, 0.016, 0.024].map((far) => heightAt(world, walk(p, 0, far)))) }))
      .sort((a, b) => b.fall - a.fall);
    for (const [k, high] of [0.004, 0.007, 0.012].entries()) {
      const { p } = falls[k];
      const there = T.makeCamera(...p, ...walk(p, 0, 0.01).map((v, i) => v - p[i]), 1 + high, 0.003);
      for (const part of ['g', 't', 'gAim', 'tAim']) c[part].set(there[part]);
      c.lh = c.lhAim = there.lh;
      // (Till its tiles are baked.)
      for (let k = 0; k < 160; k += 1) picture();
      const last = T.rayLast();
      if (last === null) {
        claim('MIDDLE', false, `no raycast at ${high}`);
        continue;
      }
      const nearest = (list) => list.reduce((best, v, i) => (Math.abs(v) < Math.abs(list[best]) ? i : best), 0);
      const i = nearest(last.vs) * last.us.length + nearest(last.us);
      const hit = [last.grid.gx[i], last.grid.gy[i], last.grid.gz[i]];
      const under = norm([last.cam[0], last.cam[1], last.cam[2]]);
      const ahead = (a, b) => Math.acos(Math.min(1, a.reduce((sum, v, k) => sum + v * b[k], 0)));
      const [drawn, told] = [ahead(norm(hit), under), ahead(G.middleOf(world, c), [...c.g])];
      claim('MIDDLE', last.grid.hit[i] === 1 && Math.abs(told / drawn - 1) < 0.15, `at ${high} up: the place read lies ${told.toFixed(4)} radians ahead, the one drawn in the middle ${drawn.toFixed(4)}`);
    }
  }
  if (doing('COST')) {
    // What a picture's share takes, over the same way down again: the words' own part, by the sky's own clock.
    const spent = [];
    const { groundStep, viewOf } = G;
    let look = 0;
    G.viewOf = (...a) => { const from = performance.now(); const out = viewOf(...a); look = performance.now() - from; return out; };
    G.groundStep = (...a) => { const from = performance.now(); groundStep(...a); spent.push(look + performance.now() - from); };
    T.cameraClimb(c, 1.05);
    for (let n = 0; n < 200; n += 1) picture();
    spent.length = 0;
    T.cameraClimb(c, 1.006);
    for (let n = 0; n < 600; n += 1) picture();
    Object.assign(G, { groundStep, viewOf });
    spent.sort((a, b) => a - b);
    const at = (q) => spent[Math.min(spent.length - 1, Math.floor(q * spent.length))];
    claim('COST', spent.length > 100 && at(0.5) < 0.35 && at(0.95) < 1 && at(0.99) < 3, `coming down: ${spent.length} pictures, half take under ${at(0.5)?.toFixed(2)} ms, 95 in 100 under ${at(0.95)?.toFixed(2)}, 99 under ${at(0.99)?.toFixed(2)}, the longest ${at(1)?.toFixed(2)}`);
    console.log(`   the words' part of a picture, coming down: half under ${at(0.5).toFixed(2)} ms, 95 in 100 under ${at(0.95).toFixed(2)}, the longest ${at(1).toFixed(2)}`);
  }
  T.cameraClimb(c, 1.5);
  for (let n = 0; n < 200; n += 1) picture();
  claim('NONE', !read().some((m) => m.id === 'ground'), `back up, none (${R.whereLine(read())})`);
  T.cameraClimb(c, 1.01);
  for (let n = 0; n < 400; n += 1) picture();
  claim('NONE', goDown((b) => b !== undefined && b.kind === 'gas', 0.01) && !read().some((m) => m.id === 'ground'), `at a gas giant, none (${R.whereLine(read())})`);
}
console.log(red === 0 ? `ok: ${green} claims` : `${red} RED of ${red + green}`);
process.exit(red === 0 ? 0 : 1);
