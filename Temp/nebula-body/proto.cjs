/* NEBULA BODY, the prototype: this tree's app/lib copied to the machine's own temporary folder and the edits made THERE (`tree=proto` in body.cjs and film.cjs). `parts`: place, deep, out (all). */
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
module.exports = (parts = ['place', 'deep', 'out', 'ready', 'in', 'one', 'calm', 'nowisps', 'spare', 'near']) => {
const root = path.join(os.tmpdir(), `nebula-body-${process.pid}`), dir = path.join(root, 'app/lib/backdrops/starfieldplus');
fs.cpSync(path.join(__dirname, '..', '..', 'app', 'lib'), path.join(root, 'app', 'lib'), { recursive: true });
process.on('exit', () => fs.rmSync(root, { recursive: true, force: true }));
const edit = (name, pairs) => { const f = path.join(dir, name); let s = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n'); for (const [a, b] of pairs) { if (a instanceof RegExp) { const all = [...s.matchAll(new RegExp(a.source, 'g'))]; if (all.length !== 1) throw new Error(`${name}: ${all.length} times: ${a.source.slice(0, 70)}`); s = s.replace(a, b); continue; } if (s.split(a).length !== 2) throw new Error(`${name}: ${s.split(a).length - 1} times: ${a.slice(0, 70)}`); s = s.replace(a, () => b); } fs.writeFileSync(f, s); };

if (parts.includes('deep')) {
edit('nebula/march.ts', [
  ['export type Told = { n: number; slab: Stuff[] };', 'export type Told = { n: number; slab: Stuff[]; /** How far off the middle of each is, along the line (the block\'s own measure). */ at: Float64Array };'],
  ['({ n: 0, slab: Array.from({ length: SLABS }, nothing) })', '({ n: 0, slab: Array.from({ length: SLABS }, nothing), at: new Float64Array(SLABS) })'],
  ['  let [sDust, sGlow, sHard, sLit, sBy, sHot] = [0, 0, 0, 0, 0, 0];\n  const close', '  let [sDust, sGlow, sHard, sLit, sBy, sHot] = [0, 0, 0, 0, 0, 0];\n  let [sAt, sMuch, now] = [0, 0, 0];\n  const close'],
  ['    s.hot = sHot;\n', '    s.hot = sHot;\n    out.at[out.n - 1] = sMuch > 0 ? sAt / sMuch : now;\n    sAt = sMuch = 0;\n'],
  ['    sGlow += much * counts;\n', '    sGlow += much * counts;\n    sAt += much * counts * now;\n    sMuch += much * counts;\n'],
  ['    const x = ox + dx * s;\n    const y = oy + dy * s;\n    const z = oz + dz * s;\n    const cx', '    now = s;\n    const x = ox + dx * s;\n    const y = oy + dy * s;\n    const z = oz + dz * s;\n    const cx'],
  ['      sDust += stops;\n', '      sDust += stops;\n      sAt += stops * s;\n      sMuch += stops;\n'],
]);

edit('nebula/kept.ts', [
  ['  readonly under: Int32Array;\n  readonly over: Int32Array;\n};', `  readonly under: Int32Array;
  readonly over: Int32Array;
  /** One over how far off (along the way the tile faces) the light at each of its KNOTS is: one every \`KNOT\` dots, smooth from one to the next. */
  readonly near: Float32Array;
  readonly kw: number;
  readonly kh: number;
  /** (Only till the tiles round you are joined: how much was seen at each knot.) */
  readonly much?: Float32Array;
};
/** Knots along the side of a tile round you. */
const ROUND_KNOTS = 13;\n/** ...and across a picture from outside, however fine: how far off things are goes smoothly from place to place, or a line of sight beside the cloud meets it here and misses it there, in streaks. */\nconst MOST_KNOTS = 24;
/** Dots from one knot to the next. */
export const KNOT = 4;`],
  ['export type Sight = { r: number; g: number; b: number; most: number; hides: number };', 'export type Sight = { r: number; g: number; b: number; most: number; hides: number; /** One over how far off what is seen is, on the whole; and how much is seen. */ near: number; seen: number };'],
  ['({ r: 0, g: 0, b: 0, most: 0, hides: 0 })', '({ r: 0, g: 0, b: 0, most: 0, hides: 0, near: 0, seen: 0 })'],
  [/  let \[red, green, blue, pass, light, held[^\n]*\n/, (m) => `${m}  let [nears, much_] = [0, 0];\n`],
  [/export const hidesAt = [^\n]*\n/, (m) => (fs.readFileSync(path.join(dir, 'nebula/kept.ts'), 'utf8').includes('export const shownAt') ? m : `${m}export const shownAt = lightAt;\n`)],
  ['      pr *= seen.passR;', '      const there = Math.max(seen.r, seen.g, seen.b) + 0.15 * (1 - seen.passG);\n      nears = nears * seen.passG + there / Math.max(0.02, told.at[q] * (c.size ?? 1));\n      much_ = much_ * seen.passG + there;\n      pr *= seen.passR;'],
  ['  out.hides = 1 - pass;\n  return out;', '  out.hides = 1 - pass;\n  out.near = much_ > 0 ? nears / much_ : 0;\n  out.seen = much_;\n  return out;'],
  ['readonly x: number; readonly y: number; readonly z: number };\n/** How unlike', 'readonly x: number; readonly y: number; readonly z: number; /** Half its block, in the measure `near` is told in (1: its own). */ readonly size?: number };\n/** How unlike'],
  ['  const dots = new Float32Array(w * h * 4);\n', '  const dots = new Float32Array(w * h * 4);\n  const flat = f.plane === 0;\n  const [kw, kh] = flat ? [ROUND_KNOTS, ROUND_KNOTS] : [Math.min(MOST_KNOTS, Math.ceil(w / KNOT) + 1), Math.min(MOST_KNOTS, Math.ceil(h / KNOT) + 1)];\n  const [sums, weighs] = [new Float32Array(kw * kh), new Float32Array(kw * kh)];\n'],
  ['aside, inks, long, sighted);\n    const by = most', `aside, inks, long, sighted);
    if (sighted.seen > 0.01) {
      const k = Math.round(((j + 0.5) / h) * (kh - 1)) * kw + Math.round(((i + 0.5) / w) * (kw - 1)), weigh = Math.min(1, sighted.seen);
      sums[k] += flat ? weigh * sighted.near : (weigh * sighted.near) / unit;
      weighs[k] += weigh;
    }
    const by = most`],
  ['  return { ...f, under, over };\n}', '  return { ...f, under, over, near: flat ? sums : knotted(sums, weighs, kw, kh, f.plane), much: flat ? weighs : undefined, kw, kh };\n}\n' + `/** The knots made smooth, and those with nothing at them given what their neighbours have (none has any: the cloud's middle). */
function knotted(sums: Float32Array, weighs: Float32Array, kw: number, kh: number, plane: number): Float32Array {
  let [all, much] = [0, 0];
  for (let n = 0; n < sums.length; n += 1) { all += sums[n]; much += weighs[n]; }
  const middling = much > 0 ? all / much : plane > 0 ? 1 / plane : 0;
  let [s, m] = [Float32Array.from(sums, (v) => v + middling * 1e-3), Float32Array.from(weighs, (v) => v + 1e-3)];
  for (let turn = 0; turn < 3; turn += 1) for (const step of [1, kw]) {
    const [s2, m2] = [new Float32Array(s.length), new Float32Array(s.length)];
    for (let y = 0; y < kh; y += 1) for (let x = 0; x < kw; x += 1) {
      const n = y * kw + x, [p, q] = step === 1 ? [x > 0 ? n - 1 : n, x < kw - 1 ? n + 1 : n] : [y > 0 ? n - kw : n, y < kh - 1 ? n + kw : n];
      s2[n] = s[p] + 2 * s[n] + s[q];
      m2[n] = m[p] + 2 * m[n] + m[q];
    }
    [s, m] = [s2, m2];
  }
  return s.map((v, n) => v / m[n]);
}
/**
 * The 54 tiles round you share one map of how far off things are: each knot is made smooth with those next to it in the SKY, whichever tile they are in. Were each tile's
 * its own, two that meet would not agree where the gas on their edge is, and the picture would come apart along straight lines as you move.
 */
export function joined(tiles: Tile[]): Tile[] {
  if (tiles.length < 54 || tiles[0].plane !== 0 || tiles[0].much === undefined) return tiles;
  const n = ROUND_KNOTS;
  let [all, weight] = [0, 0];
  for (const t of tiles) for (let k = 0; k < n * n; k += 1) { all += t.near[k]; weight += (t.much as Float32Array)[k]; }
  const middling = weight > 0 ? all / weight : 0;
  let s = tiles.map((t) => Float32Array.from(t.near, (v) => v + middling * 1e-3));
  let m = tiles.map((t) => Float32Array.from(t.much as Float32Array, (v) => v + 1e-3));
  const step = 2 / 3 / (n - 1);
  for (let turn = 0; turn < 3; turn += 1) {
    const s2 = s.map(() => new Float32Array(n * n));
    const m2 = s.map(() => new Float32Array(n * n));
    tiles.forEach((t, at) => {
      for (let j = 0; j < n; j += 1) for (let i = 0; i < n; i += 1) {
        for (let y = -1; y <= 1; y += 1) for (let x = -1; x <= 1; x += 1) {
          const [a, b] = [t.left + (i + x) * step, t.low + (j + y) * step];
          const [dx, dy, dz] = [t.nx + t.rx * a + t.ux * b, t.ny + t.ry * a + t.uy * b, t.nz + t.rz * a + t.uz * b];
          const to = tileAt(tiles, dx, dy, dz);
          const o = tiles[to];
          const ahead = dx * o.nx + dy * o.ny + dz * o.nz;
          const p = Math.max(0, Math.min(n - 1, Math.round(((dx * o.rx + dy * o.ry + dz * o.rz) / ahead - o.left) / step)));
          const q = Math.max(0, Math.min(n - 1, Math.round(((dx * o.ux + dy * o.uy + dz * o.uz) / ahead - o.low) / step)));
          const by = (x === 0 ? 2 : 1) * (y === 0 ? 2 : 1);
          s2[at][j * n + i] += by * s[to][q * n + p];
          m2[at][j * n + i] += by * m[to][q * n + p];
        }
      }
    });
    [s, m] = [s2, m2];
  }
  // (Kept as the others are: one over how far off ALONG THE WAY THE TILE FACES.)
  return tiles.map(({ much: _, ...t }, at) => ({ ...t, near: Float32Array.from({ length: n * n }, (_v, k) => { const [a, b] = [t.left + (k % n) * step, t.low + Math.floor(k / n) * step]; return (s[at][k] / m[at][k]) * Math.sqrt(1 + a * a + b * b); }) }));
}`],
  ['readonly ground: number; readonly big: 0 | 1 };', 'readonly ground: number; readonly big: 0 | 1; /** The sky round you, and you are in it (`layDeep`). */ readonly within?: boolean };'],
  ['/** The sheet over the picture: dust', fs.readFileSync(path.join(__dirname, 'laydeep.ts.txt'), 'utf8') + '\n/** The sheet over the picture: dust'],
]);

edit('nebula/helper.ts', [
  ['const parts = msg.parts.map(({ block, age, on, x, y, z }) => {', 'const parts = msg.parts.map(({ block, age, on, x, y, z, size }) => {'],
  ['const tiles = msg.frames.map((f) => finish(paint(parts, f, msg.inks, msg.long)));', 'const tiles = joined(msg.frames.map((f) => finish(paint(parts, f, msg.inks, msg.long))));'],
  ["import { paint, type Frame", "import { joined, paint, type Frame"],
  ['return { v: mine.block, on, x, y, z };', 'return { v: mine.block, on, x, y, z, size };'],
  ['tiles.flatMap((t) => [t.under.buffer as ArrayBuffer, t.over.buffer as ArrayBuffer])', 'tiles.flatMap((t) => [t.under.buffer as ArrayBuffer, t.over.buffer as ArrayBuffer, t.near.buffer as ArrayBuffer])'],
]);
edit('nebula/helper.ts', [['x: number; y: number; z: number };\n/** A galaxy as', 'x: number; y: number; z: number; size?: number };\n/** A galaxy as']]);
edit('nebula/live.ts', [
  ['import { BALL, hiddenAt, hidesAt, lay, outside,', 'import { BALL, hiddenAt, hidesAt, lay as layFlat, layDeep, outside,'],
  // (Where nothing of a picture is a cell out of its place, the cheap way lays the very same: every far cloud, and all of it while you stand still.)
  ['function layPair(sheet: Int32Array,', '/** The most a picture may be out (cells) and still be laid the cheap way, all of it as if in one plane. */\nconst PLAIN = 0.8;\n/** ...and one seen from outside only from so far off (its own sizes): nearer, its near side is much nearer than its middle. */\nconst WELL_AWAY = 3;\nfunction layPair(lay: typeof layDeep, sheet: Int32Array,'],
  ['cells += layPair(sheet, w, h, from, v.shown,', 'cells += layPair(plain(v.shown.a, v) ? layFlat : layDeep, sheet, w, h, from, v.shown,'],
  ['cells += layPair(sheet, w, h, from, v.old,', 'cells += layPair(plain(v.old.a, v) ? layFlat : layDeep, sheet, w, h, from, v.old,'],
  ['    const how = (p: Pair): Laid =>', '    const plain = (shot: Shot, of: View): boolean => (of === round ? of.members.length > 0 && outOf(shot, of, camera) / 0.35 < PLAIN * 0.4 : of.members[0].off > WELL_AWAY && Math.hypot(shot.x, shot.y, shot.z) > WELL_AWAY && outOf(shot, of, camera) / 0.35 < PLAIN);\n    const how = (p: Pair): Laid =>'],
  // (The sky round you is told in the galaxy's measure, from where the camera was in the galaxy; a cloud's own picture, from without or within, in the cloud's.)
  ["y: m.e.y + dy, z: m.e.z + dz };", "y: m.e.y + dy, z: m.e.z + dz, size: all ? m.stood.size : 1 };"],
  ['const { x, y, z } = like ?? (round ? camera : c.e);', 'const { x, y, z } = like ?? (all ? camera : c.e);'],
  ['const [dx, dy, dz] = round ? [(x - camera.x)', 'const [dx, dy, dz] = all ? [(x - camera.x)'],
  ['    const from = v === round ? { ...camera, x: 0, y: 0, z: 0 } : v.members[0].e;', '    const from = v === round ? camera : v.members[0].e;'],
  ['  if (shot.round) {\n', '  if (shot.round && c.view === v) return (Math.hypot(c.e.x - shot.x, c.e.y - shot.y, c.e.z - shot.z) / 0.35) * focal * 0.35;\n  if (shot.round) {\n'],
  // (With every fold in its own place, what is out is only what one fold now hides of another.)
  ['  return (0.6 * turned + (0.35 * Math.abs(Math.log(off / was))) / off) * c.cells;', '  return 0.35 * (0.6 * turned + (0.35 * Math.abs(Math.log(off / was))) / off) * c.cells;'],
  ['(0.35 * least)) * focal;', '(0.35 * least)) * focal * 0.35;'],
]);
}
if (parts.includes('place')) edit('nebula/live.ts', [
  ['    const by = how.away === undefined ? 1 : how.away(off) ** Math.max(0, Math.min(1, (off / stood.size - 1) / 1.2));', '    const by = 1;'],
  ['const how = (p: Pair): Laid => ({ light: thinned(p.a, clouds),', 'const how = (p: Pair): Laid => ({ light: thinned(p.a, clouds) * (v === round ? 1 : nightAt(v.members[0].off)),'],
  ['/** The clouds a sun may be behind, listed once a picture. */', `/** Night never moves a cloud or makes it small: at a star (not passing one) those you are not in are dimmed where they stand, evenly, to this share. */
const NIGHT = 0.35;
function nightAt(off: number): number {
  const by = (v: number): number => { const t = Math.max(0, Math.min(1, v)); return t * t * (3 - 2 * t); };
  return 1 - (1 - NIGHT) * by((farNow.along - 0.5) * 2) * by((off - 1) / 0.3);
}

/** The clouds a sun may be behind, listed once a picture. */`],
  ["import type { Making } from './makers';", "import type { Making } from './makers';\nimport { farNow } from '../faraway';"],
]);
if (parts.includes('out')) edit('nebula/live.ts', [
  // The way out: a cloud's own picture from outside is asked for while you are still in it and going out (looked at from `LEAD` of its size on your way), before all else;
  // it stands ready behind the sky round you, and the one goes over into the other in a moment, every fold in its place.
  ['c.off < ROUND && holds(round, name))', 'c.off < LEAVE && holds(round, name))'],
  ['const LET_GO = 1.42;', 'const LET_GO = 1.42;\nconst LEAVE = 0.72;\nconst LEAD = 1.1;\nconst OUTER = 0.98;\nconst BACK_IN = 0.08;\nconst WAS = new Map<string, number>();\nconst LEFT = new Map<string, number>();\n/** How fast the camera goes (units a second), evened out. */\nconst SPEED = { x: 0, y: 0, z: 0 };'],
  ['    goOn(v, now, dt, mine);', '    goOn(v, now, dt, mine, round.members.includes(c) ? 30 : 1);'],
  ['  while (thread.looks() < ASKED) {', '  const left = clouds.find((c) => c.view.here && c.off >= LEAVE && c.off > (WAS.get(c.stood.name) ?? c.off) + 1e-6 && c.view.shown === null && !c.view.asked && round.members.includes(c) && c.view.waits === null);\n  for (const c of clouds) WAS.set(c.stood.name, c.off);\n  if (left !== undefined && thread.looks() < ASKED) lookAt(left.view, false, thread, now, 0);\n  while (thread.looks() < ASKED) {'],
  ['if (!holds(round, c.stood.name) || c.off >= ROUND) weigh', 'if (c.off >= LEAVE && (!holds(round, c.stood.name) || c.off >= ROUND)) weigh'],
  ['const round = like?.round ?? (all || c.off < 1.06);', 'const round = like?.round ?? all;\n  const lead = c.off < LEAD ? { x: (c.e.x * LEAD) / c.off, y: (c.e.y * LEAD) / c.off, z: (c.e.z * LEAD) / c.off } : c.e;'],
  ['(all ? camera : c.e);', '(all ? soon : lead);'],
  ['off: like?.off ?? nearest.off };', 'off: like?.off ?? (all ? nearest.off : Math.max(LEAD, nearest.off)) };'],
  ['  if (round || c.off < 1.06) return', '  if (round) return'],
  ['/ Math.sqrt(c.off * c.off - BALL * BALL);\n  return Math.max(6', '/ Math.sqrt(Math.max(1.1, c.off) ** 2 - BALL * BALL);\n  return Math.max(6'],
  // The way in: the first sky round you never waits in line, in flight or not, nor does one far out of place; and it is looked at from where you will be when it comes.
  ['[ahead ? (now.flies ? 39 : round ? 300 : 1e5)', '[ahead ? (round ? 300 : now.flies ? 39 : 1e5)'],
  ['return [v.drift > OUT.rough || now.flies ? 35 : 60, 0];', 'return [(v.drift > OUT.rough || now.flies) && !(round && v.out > OUT.rough * 3) ? 35 : 60, 0];'],
  ['  const { was } = held;\n', '  const { was } = held;\n  if (dt > 0) for (const k of [\'x\', \'y\', \'z\'] as const) SPEED[k] += (Math.max(-1e5, Math.min(1e5, (camera[k] - was[k]) / dt)) - SPEED[k]) * Math.min(1, dt * 8);\n'],
  ['  const lead = c.off < LEAD', '  const least = v.members.reduce((m, q) => Math.min(m, q.stood.size), Infinity);\n  const go = Math.min(v.took, (0.5 * least) / Math.max(1e-6, Math.hypot(SPEED.x, SPEED.y, SPEED.z)));\n  const soon = { x: camera.x + SPEED.x * go, y: camera.y + SPEED.y * go, z: camera.z + SPEED.z * go };\n  const lead = c.off < LEAD'],
  ['  const inIt = (c: Cloud): boolean => c.view.here && (', `  // (Going out, a cloud is let go of by the sky round you as soon as its own picture stands ready, from \`OUTER\` of its size: what was behind you comes before you there, and only that one has it. Turned back by \`BACK_IN\`, it is taken in again.)
  for (const [name, c] of clouds) {
    const most = LEFT.get(name);
    if (most !== undefined) {
      if (c.off < most - BACK_IN || c.view.shown === null) LEFT.delete(name);
      else LEFT.set(name, Math.max(most, c.off));
    } else if (c.off >= OUTER && c.off > (WAS.get(name) ?? c.off) + 1e-6 && c.view.shown !== null && c.view.risen >= 1 && round.members.includes(c)) LEFT.set(name, c.off);
  }
  const inIt = (c: Cloud): boolean => c.view.here && !LEFT.has(c.stood.name) && (`],
  ['into === undefined || into.view.shown === null', 'into === undefined ? 12 : into.view.shown === null'],
  ['((up ? quick : -1) * dt) / RISE', '((up ? quick : -quick) * dt) / RISE'],
]);
// THE WAY OUT STANDS READY: the picture you came in by is kept while you are in the cloud, and at rest one is made from where rolling out will bring you, if you have turned since.
if (parts.includes('ready')) edit('nebula/live.ts', [
  ['|| !mine) && v.risen <= 0) forget(v);', '|| (!mine && !round.members.includes(c))) && v.risen <= 0) forget(v);'],
  ['const LEFT = new Map<string, number>();', `const LEFT = new Map<string, number>();
/** Where rolling out will bring you: straight back from where you look, at \`LEAD\` of its size (the cloud's own places). */
function wayOut({ off, e }: Cloud): { x: number; y: number; z: number } {
  const back = -(e.x * e.fx + e.y * e.fy + e.z * e.fz);
  const t = Math.max(0, -back + Math.sqrt(Math.max(0, back * back - off * off + LEAD * LEAD)));
  return { x: e.x - e.fx * t, y: e.y - e.fy * t, z: e.z - e.fz * t };
}
/** Whether a cloud's own picture is one seen from about there (within some 35 degrees). */
function standsReady(c: Cloud): boolean {
  const shot = c.view.shown?.a;
  if (shot === undefined || shot.round) return false;
  const to = wayOut(c);
  return (shot.x * to.x + shot.y * to.y + shot.z * to.z) / (Math.hypot(shot.x, shot.y, shot.z) * Math.hypot(to.x, to.y, to.z)) > 0.82;
}`],
  [/const lead = c\.off < LEAD \? \{[^\n]*\} : c\.e;/, () => 'const lead = c.off < LEAD ? wayOut(c) : c.e;'],
  ['c.view.shown === null && !c.view.asked && round.members.includes(c)', '!standsReady(c) && !c.view.asked && round.members.includes(c)'],
  ['  while (thread.looks() < ASKED) {', `  const inIt = round.members[round.members.length - 1];
  if (inIt !== undefined && inIt.off < LEAVE && !now.flies && !now.turning && round.shown !== null && round.risen >= 1 && round.drift < 2 && !inIt.view.asked && inIt.view.waits === null && thread.looks() === 0 && now.now >= restTill && !standsReady(inIt)) lookAt(inIt.view, false, thread, now, 0);
  while (thread.looks() < ASKED) {`],
  ['const rough = v.shown === null ?', 'const rough = !all && c.off < LEAVE ? false : v.shown === null ?'],
]);
// THE WAY IN STANDS READY: the sky round you is looked at from a place just inside, on your way, while you are still coming; it is shown once you are in, and not before.
if (parts.includes('in')) edit('nebula/live.ts', [
  ['const LEFT = new Map<string, number>();', `const LEFT = new Map<string, number>();
/** In a cloud from here (its own sizes); the place just inside that the first sky round you is looked at from; and how fast each cloud's middle comes nearer or goes off (its sizes a second). */
const IN = 1;
/** How big each was on the screen in the last picture (cells), and by how much it has grown or shrunk since: a cloud you go straight toward is never out of place, and yet every row of it moves. */
const SIZES = new Map<string, number>();
const grown = (c: Cloud): number => (c.ahead && c.off > IN ? Math.abs(c.cells - (SIZES.get(c.stood.name) ?? c.cells)) : 0);
const WAY_IN = 0.82;
const RATE = new Map<string, number>();
/** Whether you will be in it by the time a look could come. */
const coming = (c: Cloud, took: number): boolean => c.off < 2.6 && (RATE.get(c.stood.name) ?? 0) < -0.05 && c.off + (RATE.get(c.stood.name) as number) * Math.max(0.7, took * 2.5) < IN;
/** Whether a cloud's own picture is from much farther off than you are now, and you still coming: stretched so far its near side comes apart. */
const fromAfar = (c: Cloud, shot: Shot): boolean => c.off > IN && (RATE.get(c.stood.name) ?? 0) < -0.05 && Math.max(0.15, c.off - 0.9) < 0.6 * (Math.hypot(shot.x, shot.y, shot.z) - 0.9);
/** Where you will be when a look at a cloud you are coming to is there: on your way, but no nearer than \`LEAD\` (the cloud's own places). */
function soonAt({ e, off, stood }: Cloud, took: number): { x: number; y: number; z: number } {
  if ((RATE.get(stood.name) ?? 0) >= -0.05) return e;
  const speed = Math.hypot(SPEED.x, SPEED.y, SPEED.z) / stood.size;
  if (speed < 1e-6 || off <= LEAD) return e;
  // (To the near side and never beyond it: in a quick flight you may be through the cloud by then, and a picture from its far side is no use here.)
  const b = (e.x * SPEED.x + e.y * SPEED.y + e.z * SPEED.z) / (speed * stood.size);
  const under = b * b - off * off + LEAD * LEAD;
  const go = Math.max(0, Math.min(Math.min(0.6, took) * speed, under > 0 ? -b - Math.sqrt(under) : -b)) / (speed * stood.size);
  return { x: e.x + SPEED.x * go, y: e.y + SPEED.y * go, z: e.z + SPEED.z * go };
}
/** Whether you will be out of it again before a look could come. */
const passing = (c: Cloud): boolean => (RATE.get(c.stood.name) ?? 0) > 0.05 && c.off + (RATE.get(c.stood.name) as number) * 0.6 > IN;
/** How far on, the way you go, you are \`WAY_IN\` of its size from its middle, or as near as you will come (the galaxy's units). */
function toWayIn({ e, off, stood }: Cloud): number {
  const speed = Math.hypot(SPEED.x, SPEED.y, SPEED.z);
  if (speed < 1e-6 || off <= WAY_IN) return 0;
  const b = (e.x * SPEED.x + e.y * SPEED.y + e.z * SPEED.z) / speed;
  const left = b * b - off * off + WAY_IN * WAY_IN;
  return Math.max(0, left > 0 ? -b - Math.sqrt(left) : -b) * stood.size;
}
/** ...and whether the picture kept for the way out is as fine as one made now would be. */
const fineReady = (c: Cloud, now: Now): boolean => standsReady(c) && (c.view.shown as Pair).a.dots >= dotsFor(c.view, false, now, false) * 0.8 && (c.view.shown as Pair).a.fine >= fineOf(c.view);`],
  ['  const inIt = (c: Cloud): boolean => c.view.here && !LEFT.has(c.stood.name) && (c.off < ROUND ||', `  if (dt > 0) for (const [name, c] of clouds) {
    const was = RATE.get(name) ?? 0;
    RATE.set(name, was + ((c.off - (WAS.get(name) ?? c.off)) / dt - was) * Math.min(1, dt * 10));
  }
  const inIt = (c: Cloud): boolean => c.view.here && !LEFT.has(c.stood.name) && ((c.off < IN && !(passing(c) && !round.members.includes(c))) || coming(c, round.took) ||`],
  ['  goOn(round, now, dt, round.here, into === undefined ? 12 : into.view.shown', '  const shows = round.here && (round.members.some((c) => c.off < IN) || (round.risen > 0 && into !== undefined && !coming(into, round.took)));\n  goOn(round, now, dt, shows, into === undefined ? 12 : round.risen < 1 && into.off < IN ? 8 : into.view.shown'],
  ['v.shown === null ? 0 : v.moved), 0);', 'v.shown === null ? 0 : Math.max(v.moved / 0.35, v === round ? 0 : grown(v.members[0]))), 0);\n  for (const [name, c] of clouds) SIZES.set(name, c.cells);'],
  ['    weigh(round, now.camera.focal * 1.2);', '    // (Made ready and not yet shown: it waits for you, and is no further out of place for that.)\n    if (!(round.risen <= 0 && round.shown !== null && round.shown.a.word === wordOf(round, now))) weigh(round, now.camera.focal * 1.2);'],
  ['  const soon = { x: camera.x + SPEED.x * go, y: camera.y + SPEED.y * go, z: camera.z + SPEED.z * go };', `  const close = v.members[v.members.length - 1];
  const speed = Math.max(1e-6, Math.hypot(SPEED.x, SPEED.y, SPEED.z));
  const far = all ? Math.max(go, (RATE.get(close.stood.name) ?? 0) < -0.05 ? toWayIn(close) / speed : 0) : 0;
  const soon = { x: camera.x + SPEED.x * far, y: camera.y + SPEED.y * far, z: camera.z + SPEED.z * far };
  const enters = Math.hypot(close.e.x + (soon.x - camera.x) / close.stood.size, close.e.y + (soon.y - camera.y) / close.stood.size, close.e.z + (soon.z - camera.z) / close.stood.size);`],
  ['off: like?.off ?? (all ? nearest.off :', 'off: like?.off ?? (all ? enters :'],
  ['thread.looks() === 0 && now.now >= restTill && !standsReady(inIt)) lookAt', 'thread.looks() === 0 && now.now >= restTill && !fineReady(inIt, now)) lookAt'],
  ['const lead = c.off < LEAD ? wayOut(c) : c.e;', 'const lead = c.off < LEAD ? wayOut(c) : soonAt(c, v.took);'],
  // (A fine picture of a cloud is not given up for a rough one as you fly from it: it is moved.)
  // (...nor for one as rough as a flight's: only when it has become too coarse for its size now.)
  ['Math.round(rough ? Math.min(90, all * 0.5)', 'Math.round(rough ? Math.min(180, all * 0.6)'],
  ['* (rough ? 0.4 : 1));', '* (rough ? 0.6 : 1));'],
  ['const how = (p: Pair): Laid => ({', 'const how = (p: Pair): Laid => ({ within: v === round && (into === undefined || into.off < IN + 0.1),'],
  ['  if (v.out > OUT.rough) return', '  if (!round && now.flies && standsReady(v.members[0]) && !fromAfar(v.members[0], a) && a.dots >= dotsFor(v, false, now, false) * 0.5) return [0, 0];\n  // (A great one grown too coarse for its size, as the one you are flying into does, waits for no rest: some five looks on the whole way in.)\n  if (!round && v.members[0].cells > 36 && (fromAfar(v.members[0], a) || a.dots < dotsFor(v, false, now, false) * 0.4)) return [45, 0];\n  if (v.out > OUT.rough) return'],
]);
// ONE OUTLINE: a coarse block of a cloud has another outline than its finest. The one you head for has its finest made while you are still far off, in flight too, and no cloud goes back to a coarser one.
if (parts.includes('one')) edit('nebula/live.ts', [
  ['const sideNow = (c: Cloud): number =>', '/** Whether you will be at it within some seconds, the way you go. */\nconst heading = (c: Cloud): boolean => (RATE.get(c.stood.name) ?? 0) < -0.05 && c.off + (RATE.get(c.stood.name) as number) * 4 < 1.2;\nconst wantsSide = (c: Cloud): number => (heading(c) ? 96 : sideFor(c.cells));\nlet hushed = false;\nconst sideNow = (c: Cloud): number => c.side > sideFor(c.cells) ? c.side :'],
  ['  if (thread.makes() === 0 && !now.flies) {', '  const quiet = now.flies && !clouds.some((c) => c.view.here && heading(c) && c.side < 96);\n  if (quiet !== hushed) thread.hush((hushed = quiet));\n  if (thread.makes() === 0 && !quiet) {'],
  ['c.side < sideFor(c.cells) && (best === null || c.cells > best.cells)) best = c;', 'c.side < wantsSide(c) && (!now.flies || heading(c)) && (best === null || c.cells > best.cells)) best = c;'],
  ['      const side = sideFor(c.cells);\n      const { made }', '      const side = wantsSide(c);\n      const { made }'],
  ['    thread.hush(held.flies);\n', ''],
]);
// A SPARING HELPER (part `spare`): with a second thread busy the laptop does everything else slower (a picture 16 ms against 10; not memory: a thread that only sums does the same). So in a roll it does only
// what you would see missing: the sky round you when other clouds are in it than were, and a great cloud grown too coarse, one at a time with a rest twice as long as the work between. What a roll will want is made while
// you stand: the finest block of the few largest clouds before you. (Wholly silent was tried: coarse clouds on the way in, and slabs of an old sky on the way out.)
if (parts.includes('spare')) edit('nebula/live.ts', [
  ['const wantsSide = (c: Cloud): number => (heading(c) ? 96 :', `/** How long after you stop it is all asked for again (seconds); till when that is; and when the next look in a roll may be asked for. */
const AFTER = 0.35;
let rollsTill = 0;
let nextLook = 0;
const rolling = (now: Now): boolean => now.now < rollsTill && rollsTill - now.now <= AFTER;
const FEW = 4;
let few: readonly Cloud[] = [];
/** The star you are at or on your way to (the galaxy's own places): the wheel takes you to it and back from it, along the way you look. */
let goal: { x: number; y: number; z: number } | null = null;
/** Where that is in a cloud's own places. */
const goalIn = ({ stood }: Cloud): { x: number; y: number; z: number } | null => goal && { x: (goal.x - stood.x) / stood.size, y: (goal.y - stood.y) / stood.size, z: (goal.z - stood.z) / stood.size };
/** Whether it is in the cloud: that one counts for some times its size. */
const liesOn = (c: Cloud): boolean => { const g = goalIn(c); return g !== null && Math.hypot(g.x, g.y, g.z) < 1; };
const weightOf = (c: Cloud): number => c.cells * (liesOn(c) ? 4 : 1);
/** The clouds you head for: every one your star is in (two may lie through each other: one of them late, and it comes up before your eyes as you enter), or else the one most likely. Their blocks and their pictures for the way in go before all else, and are finished in a roll too. */
let firsts: readonly Cloud[] = [];
const unmade = (): boolean => firsts.some((c) => c.view.here && c.off > 1.6 && c.side < 96);
const wantsSide = (c: Cloud): number => (few.includes(c) ? 96 :`],
  ['  const quiet = now.flies && !clouds.some((c) => c.view.here && heading(c) && c.side < 96);\n', '  if (now.flies) rollsTill = now.now + AFTER;\n  const quiet = rolling(now);\n  if (!quiet) few = clouds.filter((c) => c.view.here && c.ahead && c.cells > 2.5).sort((p, q) => weightOf(q) - weightOf(p)).slice(0, FEW);\n  if (!quiet) firsts = few.some(liesOn) ? few.filter(liesOn) : few.slice(0, 1);\n  const wakes = quiet && !unmade();\n'],
  ['  if (quiet !== hushed) thread.hush((hushed = quiet));\n  if (thread.makes() === 0 && !quiet) {', '  if (wakes !== hushed) thread.hush((hushed = wakes));\n  if (thread.makes() === 0 && !wakes) {'],
  ['c.side < wantsSide(c) && (!now.flies || heading(c)) && (best === null || c.cells > best.cells)) best = c;', 'c.side < wantsSide(c) && (!quiet || firsts.includes(c)) && (best === null || (firsts.includes(c) === firsts.includes(best) ? c.cells > best.cells : firsts.includes(c)))) best = c;'],
  ['    if (need < AT_ONCE && (thread.looks() > 0 || now.now < restTill)) return;', '    if (quiet ? need < 300 && (thread.looks() > 0 || now.now < nextLook) : need < AT_ONCE && (thread.looks() > 0 || now.now < restTill)) return;'],
  ['  if (!ahead) return [0, 0];\n  const { a } = p;\n', `  if (!ahead) return [0, 0];
  const { a } = p;
  if (rolling(now)) {
    if (round) return [v.members.some((c) => c.off < 0.8 && !a.names.includes(c.stood.name)) ? 60 : 0, 0];
    return [v.members[0].cells > 36 && v.swapped >= 1 && (fromAfar(v.members[0], a) || a.dots < dotsFor(v, false, now, false) * 0.5) ? 45 : 0, 0];
  }
`],
  // (A cloud you only shoot through needs no sky of its own: it would be behind you before that came. Its own picture parts before you.)
  ['  const inIt = (c: Cloud): boolean => c.view.here && !LEFT.has(c.stood.name) && ((c.off < IN &&', '  const inIt = (c: Cloud): boolean => c.view.here && !LEFT.has(c.stood.name) && (round.members.includes(c) || stays(c)) && ((c.off < IN &&'],
  ['/** Whether you will be out of it again before a look could come. */', `/** Whether you will be in it for so long (seconds), the way you go now. */
const STAYS = 0.5;
function stays({ e, off, stood }: Cloud): boolean {
  const speed = Math.hypot(SPEED.x, SPEED.y, SPEED.z) / stood.size;
  if (speed < 1e-3) return true;
  const b = (e.x * SPEED.x + e.y * SPEED.y + e.z * SPEED.z) / (speed * stood.size);
  const left = b * b - off * off + 1;
  return left > 0 && (Math.sqrt(left) - b - Math.max(0, -b - Math.sqrt(left))) / speed > STAYS;
}
/** Whether you will be out of it again before a look could come. */`],
  // (A cloud you come to is looked at as fine as it will soon be wanted, so one look lasts; the one for the way out is soon small, and needs no more dots than this.)
  ['Math.round(rough ? Math.min(180, all * 0.6)', 'Math.round(rough ? Math.min(240, all)'],
  ['Math.min(MOST.outside, all)));', 'Math.min(c.off < LEAD ? 320 : MOST.outside, all)));'],
  ['goOn(round, now, dt, shows, into === undefined ? 12 :', 'goOn(round, now, dt, shows, !shows || into === undefined ? 12 :'],
  // (An old sky round you with none of the clouds you are now coming to in it is no sky of this place: it goes, or it would come up as slabs.)
  ['  const shows = round.here &&', '  const { shown: old } = round;\n  if (old !== null && round.risen <= 0 && round.here && !round.members.some((c) => old.a.names.includes(c.stood.name))) forget(round);\n  const shows = round.here &&'],
  ['      restTill = held.at + long *', '      nextLook = held.at + long * 2;\n      restTill = held.at + long *'],
]);
// THE WAY IN HAS ITS PICTURE BEFORE YOU SET OFF (part `near`), as the way out has: of each of the few largest clouds a fine one, seen from `FROM` of its size on the way to you, is made while you stand, and taken as
// soon as its small one grows too coarse. So a cloud you come to is one picture from far off till you are in it, and no look is needed on the way.
if (parts.includes('near')) edit('nebula/live.ts', [
  ['  still: boolean;\n', '  still: boolean;\n  /** The star you are at or on your way to. */\n  to?: { x: number; y: number; z: number };\n'],
  ['function ask(clouds: readonly Cloud[], round: View, thread: Helper, now: Now): void {\n', 'function ask(clouds: readonly Cloud[], round: View, thread: Helper, now: Now): void {\n  goal = now.to ?? null;\n'],
  ['  waits: Shot | null;\n', '  waits: Shot | null;\n  /** The fine one made from close to, for the way in. */\n  ready: Shot | null;\n'],
  ['old: null, waits: null, swapped: 1, risen: 0, asked: false,', 'old: null, waits: null, ready: null, swapped: 1, risen: 0, asked: false,'],
  ['{ shown: null, old: null, waits: null, swapped: 1, risen: 0 });', '{ shown: null, old: null, waits: null, ready: null, swapped: 1, risen: 0 });'],
  ['const FEW = 4;\n', `const FEW = 4;
/** The picture for the way in: from how far off it is seen (the cloud's sizes), its dots across, how many ticks old it may grow, and how far you may have gone round the cloud since (the cosine). */
const READY = 2;
const FROM = 1.6;
const READY_DOTS = 240;
const READY_OLD = 4;
const READY_TURN = 0.93;
/** ...one your star is in, whose line is known: from so near, twenty degrees round it is another face. */
const READY_LINE = 0.99;
/** Where the wheel will have you when you are that near it: straight back from your star, against the way you look (the way out is on the same line, so both show the same face of it). Reckoned from the star and not from you: from forty of its sizes off, a hair's turn of the head is half a cloud. One your star is only beside is seen from there; any other, straight from it to you. */
function nearAt(c: Cloud, from = FROM): { x: number; y: number; z: number } {
  const { e, off } = c;
  const g = goalIn(c);
  const far = g === null ? Infinity : Math.hypot(g.x, g.y, g.z);
  if (g === null || far > 3) return { x: (e.x * from) / off, y: (e.y * from) / off, z: (e.z * from) / off };
  if (far >= from) return g;
  const b = g.x * e.fx + g.y * e.fy + g.z * e.fz;
  const t = b + Math.sqrt(b * b - far * far + from * from);
  return { x: g.x - e.fx * t, y: g.y - e.fy * t, z: g.z - e.fz * t };
}
/** Whether a picture shows the face of a cloud you see, or will when you are as near as it was made from. */
function faces(c: Cloud, shot: Shot): boolean {
  const far = Math.hypot(shot.x, shot.y, shot.z);
  const at = c.off > far ? nearAt(c, far) : c.e;
  return (shot.x * at.x + shot.y * at.y + shot.z * at.z) / Math.max(1e-6, far * Math.hypot(at.x, at.y, at.z)) > (liesOn(c) ? READY_LINE : READY_TURN);
}
function goodNear(c: Cloud, now: Now): boolean {
  const { ready } = c.view;
  if (ready === null || ready.word !== wordOf(c.view, now) || ready.fine < fineOf(c.view)) return false;
  return faces(c, ready);
}
`],
  ['  while (thread.looks() < ASKED) {', `  for (const c of clouds) {
    const v = c.view;
    if (v.ready === null || v.shown === null || v.shown.a === v.ready || v.swapped < 1 || c.off <= IN || round.members.includes(c)) continue;
    // (...or as soon as the one shown is of another face, however fine: made before you turned, or for another star.)
    const coarse = quiet && (RATE.get(c.stood.name) ?? 0) < -0.05 && v.shown.a.dots < v.ready.dots && v.shown.a.dots < dotsFor(v, false, now, false) * 0.7;
    if ((coarse || (v.shown.a.dots >= v.ready.dots * 0.5 && !v.shown.a.round && !faces(c, v.shown.a))) && goodNear(c, now)) newer(v, v.ready);
  }
  const lacks = (c: Cloud): boolean => c.side >= 96 && c.off > FROM && !c.view.asked && !round.members.includes(c) && !(goodNear(c, now) && (quiet || Math.abs((c.view.ready as Shot).tick - now.tick) <= READY_OLD));
  for (const c of firsts) if (!now.turning && c.view.here && thread.looks() < ASKED && c.view.shown !== null && lacks(c)) lookAt(c.view, false, thread, now, READY);
  if (!quiet && !now.turning && thread.looks() === 0 && now.now >= restTill && few.every((c) => c.view.shown !== null || round.members.includes(c))) {
    const next = few.find(lacks);
    if (next !== undefined) lookAt(next.view, false, thread, now, READY);
  }
  while (thread.looks() < ASKED) {`],
  ['  const lead = c.off < LEAD ? wayOut(c)', '  const lead = why === READY ? nearAt(c) : c.off < LEAD ? wayOut(c)'],
  // (It lasts till you are in: no other is looked at on the way.)
  ['v.swapped >= 1 && (fromAfar(', 'v.swapped >= 1 && a !== v.ready && (fromAfar('],
  // (It takes the small one's place unhurried: it is there in good time.)
  ['(dt / SWAP) * (1 + Math.min(4, v.drift / OUT.rough))', '(dt / SWAP) * (v.shown.a === v.ready ? 0.6 : 1 + Math.min(4, v.drift / OUT.rough))'],
  ['  const rough = !all && c.off < LEAVE ? false', '  const rough = why === READY || (!all && c.off < LEAVE) ? false'],
  ['  const dots = like?.dots ?? dotsFor(v, all, now, rough);', '  const dots = why === READY ? READY_DOTS : like?.dots ?? dotsFor(v, all, now, rough);'],
  ['Math.max(LEAD, nearest.off)) };', 'why === READY ? FROM : Math.max(LEAD, nearest.off)) };'],
  ['    shot.tiles = tiles;\n', '    shot.tiles = tiles;\n    if (why === READY) return void (v.ready = shot);\n'],
]);
if (parts.includes('near')) edit('draw-gas.ts', [['drawNebulae(state, pixels, w, h, camera, {', 'drawNebulae(state, pixels, w, h, camera, { to: state.systems[visiting],']]);
// (To name a cause only: the dead suns' shells left out. They were wrongly blamed for the grey blobs, which are the wisps, and they stay: the coordinator, 2026-12-23.)
if (parts.includes('noshells')) edit('draw-gas.ts', [['const gassed = state.features.omega === true && !starless ?', 'const gassed = state.features.omega === true && !starless && !made ?']]);
// A CALM HELPER: every look at a whole tick of the age, so all looks within one share one lighting of the block (it was lit afresh for each, a hair older: the helper's largest job).
if (parts.includes('calm')) edit('nebula/live.ts', [['  let { tick } = now;', '  let tick = Math.round(now.tick);']]);
// `nowisps`: the near wisps are left out while the new clouds are on (the coordinator, 2026-12-23): seen from outside they are grey discs. (To name a cause: `tally`, every look asked for written down; `noold`, the old gas pass left out.)
if (parts.includes('tally')) edit('nebula/live.ts', [
  ['  v.asked = true;\n', '  v.asked = true;\n  const told = { need: needOf(v, all, now)[0], all, rough, dots: like?.dots ?? dots, cells: Math.round(c.cells), off: Math.round(c.off * 100) / 100, side: sideNow(c), why, t: now.now, on: c.stood.on.map(Number).join(""), age: parts[0].age, from: all ? null : [x, y, z], eye: [c.e.x, c.e.y, c.e.z], looks: [c.e.fx, c.e.fy, c.e.fz], flies: now.flies, at: performance.now(), name: c.stood.name, out: Math.round(v.out * 10) / 10 };\n  ((globalThis as Record<string, unknown>).__looks ??= [] as unknown[] as never);\n  ((globalThis as Record<string, unknown>).__looks as unknown[]).push(told);\n'],
]);
if (parts.includes('nowisps')) edit('draw-gas.ts', [['    if (portrait.field !== undefined) {\n      const field = portrait.field;\n      const gasNow', '    if (portrait.field !== undefined && !made) {\n      const field = portrait.field;\n      const gasNow']]);
if (parts.includes('noold')) edit('draw-gas.ts', [['    drawClouds(pixels, w, h, camera, gassed,', '    if (!made) drawClouds(pixels, w, h, camera, gassed,']]);
// (One of the parts taken out again.)
if (parts.includes('nosoon')) edit('nebula/live.ts', [['(all ? soon : lead);', '(all ? camera : lead);']]);
if (parts.includes('noleft')) edit('nebula/live.ts', [['const OUTER = 0.98;', 'const OUTER = Infinity;']]);
if (parts.includes('nojoin')) edit('nebula/kept.ts', [['  if (tiles.length < 54 ||', '  if (tiles.length < 54) return tiles;\n  if (tiles[0].plane === 0) return tiles.map((t) => ({ ...t, near: knotted(t.near, t.much as Float32Array, t.kw, t.kh, 0) }));\n  if (tiles.length < 54 ||']]);
if (parts.includes('nofar')) edit('nebula/live.ts', [['!(round && v.out > OUT.rough * 3) ? 35 : 60', 'true ? 35 : 60']]);
if (parts.includes('norush')) edit('nebula/live.ts', [['[ahead ? (round ? 300 : now.flies ? 39 : 1e5)', '[ahead ? (now.flies ? 39 : round ? 300 : 1e5)'], ['!(round && v.out > OUT.rough * 3) ? 35 : 60', 'true ? 35 : 60']]);
return root;
};
