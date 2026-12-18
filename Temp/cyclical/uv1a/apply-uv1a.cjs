// UV1a GALAXIES IN THEIR OWN GRAINS, the hook (GALAXY-LIFE 15.2, 16.5; card UV1a): cyclical/sim.ts's crowd draws a shaped galaxy
// through its stamp (cyclical/stamps.ts, GRAND ARMS-2's pure file) inside the same oval, through the live ink, under SMUDGE.cells.
// Plain ovals stay where `stampable` says no (edge-on, too small, the view panning fast, past the frame's budget). STAMPS.on false
// draws the old oval cell for cell. stamps.ts gains one optional argument, `part`, so a galaxy coming near turns into its stamp
// grain by grain as it turned into its oval (no pop at SMUDGE.shapeFrom).
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..', '..');
const edit = (file, pairs) => {
  const f = path.join(ROOT, file);
  const raw = fs.readFileSync(f, 'utf8');
  const crlf = raw.includes('\r\n');
  let s = raw.replace(/\r\n/g, '\n');
  for (const [a, b] of pairs) {
    if (s.split(a).length !== 2) throw new Error(`${file}: not once: ${a.slice(0, 90)}`);
    s = s.replace(a, () => b);
  }
  fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
};

edit('app/lib/backdrops/cyclical/stamps.ts', [
  [" * galaxy's own chance of one is under `young` (0 to 1), else the cell is read at shift 0. Returns the cells it lit.\n */\nexport function stampAt(pixels: Uint32Array, w: number, h: number, cx: number, cy: number, stamp: Stamp, cells: number, ink: (tone: number, shift: number) => number, young: number): number {",
    " * galaxy's own chance of one is under `young` (0 to 1), else the cell is read at shift 0. `part` (0 to 1, CYCLICAL's hook): only that\n * share of its cells, by a grain's luck that stays put, so a galaxy coming near turns into its stamp grain by grain. Returns the cells it lit.\n */\nexport function stampAt(pixels: Uint32Array, w: number, h: number, cx: number, cy: number, stamp: Stamp, cells: number, ink: (tone: number, shift: number) => number, young: number, part = 1): number {"],
  ["      if (d === 0 || d / 255 <= BAYER[row + (x & 3)]) continue;\n",
    "      if (d === 0 || d / 255 <= BAYER[row + (x & 3)]) continue;\n      if (part < 1 && grainOf(i, j, seed + 3) >= part) continue;\n"],
]);

const SIM = 'app/lib/backdrops/cyclical/sim.ts';
const simPath = path.join(ROOT, SIM);
const simNow = fs.readFileSync(simPath, 'utf8').replace(/\r\n/g, '\n');
// The core and heart at the end of shapeAt, moved whole into coreAt (so a stamp can be put down between the halo and the core).
const coreFrom = simNow.indexOf('  if (kind === 0 || a < 2 || part < 0.5) return;\n  // The core: two or three cells across');
const coreTo = simNow.indexOf('pixels[hy * w + hx] = HOLE;\n}\n', coreFrom);
if (coreFrom < 0 || coreTo < 0) throw new Error('core block');
const coreOld = simNow.slice(coreFrom, coreTo + 'pixels[hy * w + hx] = HOLE;\n}\n'.length);
const coreBody = coreOld.slice(0, -2); // without the closing brace of shapeAt

edit(SIM, [
  ["import { CALM, gliding, readSandboxAction, simNow, speedNow, type Sandbox } from './sandbox';\n",
    "import { CALM, gliding, readSandboxAction, simNow, speedNow, type Sandbox } from './sandbox';\nimport { lookOf, makeCache, stampable, stampAt, type Stamp } from './stamps';\n"],
  // The crowd carries each galaxy's dot and its light, so the stamp can read the galaxy's own ink at other ages.
  ["export type Crowd = { n: number; shaped: number; stood?: number; left?: number; x: Float32Array; y: Float32Array; r: Float32Array; colour: Uint32Array; trait: Uint16Array; away: Float32Array; zoom: Float32Array };\nexport function newCrowd(): Crowd {\n  return { n: 0, shaped: 0, x: new Float32Array(0), y: new Float32Array(0), r: new Float32Array(0), colour: new Uint32Array(0), trait: new Uint16Array(0), away: new Float32Array(0), zoom: new Float32Array(0) };\n}\nfunction crowdAdd(c: Crowd, x: number, y: number, r: number, colour: number, trait: number, away: number, zoom: number): void {\n  if (c.n === c.x.length) {\n    const size = Math.max(1024, c.n * 2);\n    const grow = <T extends Float32Array | Uint32Array | Uint16Array>(a: T): T => {",
    "export type Crowd = {\n  n: number;\n  shaped: number;\n  stood?: number;\n  left?: number;\n  /** UV1a: the view is panning fast this frame (plain ovals, no stamps). */\n  moving?: boolean;\n  /** UV1a: how many galaxies were stamped this frame. */\n  stamped?: number;\n  x: Float32Array;\n  y: Float32Array;\n  r: Float32Array;\n  colour: Uint32Array;\n  trait: Uint16Array;\n  away: Float32Array;\n  zoom: Float32Array;\n  /** UV1a: the matter dot (-1: none), and its light as `drawDeep` gave it (-1: its ink as it is). */\n  dot: Int32Array;\n  light: Float32Array;\n};\nexport function newCrowd(): Crowd {\n  return { n: 0, shaped: 0, x: new Float32Array(0), y: new Float32Array(0), r: new Float32Array(0), colour: new Uint32Array(0), trait: new Uint16Array(0), away: new Float32Array(0), zoom: new Float32Array(0), dot: new Int32Array(0), light: new Float32Array(0) };\n}\nfunction crowdAdd(c: Crowd, x: number, y: number, r: number, colour: number, trait: number, away: number, zoom: number, dot = -1, light = -1): void {\n  if (c.n === c.x.length) {\n    const size = Math.max(1024, c.n * 2);\n    const grow = <T extends Float32Array | Uint32Array | Uint16Array | Int32Array>(a: T): T => {"],
  ["    c.away = grow(c.away);\n    c.zoom = grow(c.zoom);\n  }\n",
    "    c.away = grow(c.away);\n    c.zoom = grow(c.zoom);\n    c.dot = grow(c.dot);\n    c.light = grow(c.light);\n  }\n"],
  ["  c.zoom[n] = zoom;\n  c.n = n + 1;\n}\n",
    "  c.zoom[n] = zoom;\n  c.dot[n] = dot;\n  c.light[n] = light;\n  c.n = n + 1;\n}\n"],
  // crowdDraw: the stamp where it may be.
  [" * screen are shaped and the rest drawn plain, at the size a smudge always had (`plain`). `crowd.shaped` is the cells shaped.\n */\nfunction crowdDraw(c: Crowd, pixels: Uint32Array, w: number, h: number): void {",
    " * screen are shaped and the rest drawn plain, at the size a smudge always had (`plain`). `crowd.shaped` is the cells shaped.\n * UV1a: with `ink` (the sky's own, `inkSource`) a shaped galaxy is its stamp inside the same oval where `stampable` says so.\n */\nfunction crowdDraw(c: Crowd, pixels: Uint32Array, w: number, h: number, ink: InkSource | null = null): void {"],
  ["  let drawn = 0;\n  let flat = true;\n  for (let j = 1; flat && j < c.n; j += 1) flat = c.zoom[j] === c.zoom[0];",
    "  let drawn = 0;\n  c.stamped = 0;\n  let flat = true;\n  for (let j = 1; flat && j < c.n; j += 1) flat = c.zoom[j] === c.zoom[0];"],
  ["      if (part < 1) smudgeAt(pixels, w, h, c.x[j], c.y[j], c.r[j], c.colour[j], part, c.trait[j]);\n      shapeAt(pixels, w, h, c.x[j], c.y[j], c.r[j], c.colour[j], c.trait[j], zoom, longOf(zoom), Math.min(part, left));\n      drawn += cellsOf(j);",
    "      if (part < 1) smudgeAt(pixels, w, h, c.x[j], c.y[j], c.r[j], c.colour[j], part, c.trait[j]);\n      const stamp = ink === null ? null : stampFor(c, j, ink, SMUDGE.cells - drawn);\n      if (stamp === null) shapeAt(pixels, w, h, c.x[j], c.y[j], c.r[j], c.colour[j], c.trait[j], zoom, longOf(zoom), Math.min(part, left));\n      else {\n        // UV1a: the halo round it as the oval's, then its own grains in the oval, then the core and heart on top.\n        const shown = Math.min(part, left);\n        shapeAt(pixels, w, h, c.x[j], c.y[j], c.r[j], c.colour[j], c.trait[j], zoom, longOf(zoom), shown, false);\n        stampAt(pixels, w, h, c.x[j], c.y[j], stamp, STAMP_NOW.cells, STAMP_NOW.ink, STAMP_NOW.young, shown);\n        coreAt(pixels, w, h, c.x[j], c.y[j], c.colour[j], c.trait[j], zoom, STAMP_NOW.cells, shown);\n        c.stamped += 1;\n      }\n      drawn += cellsOf(j);"],
  // shapeAt: a halo-only mode, and its core moved into coreAt.
  [" * SMUDGE.heartFrom one dark cell in the core of one with a heart.\n */\nexport function shapeAt(pixels: Uint32Array, w: number, h: number, cx: number, cy: number, r: number, colour: number, trait: number, zoom: number, long = 1, part = 1): void {",
    " * SMUDGE.heartFrom one dark cell in the core of one with a heart. `body` false (UV1a): the halo only, no oval and no core (a stamp\n * is put down inside it, then `coreAt`).\n */\nexport function shapeAt(pixels: Uint32Array, w: number, h: number, cx: number, cy: number, r: number, colour: number, trait: number, zoom: number, long = 1, part = 1, body = true): void {"],
  ["        continue;\n      }\n      const fade = 1 - q;\n      if (kind === 2) {",
    "        continue;\n      }\n      if (!body) continue;\n      const fade = 1 - q;\n      if (kind === 2) {"],
  [coreOld,
    "  if (body) coreAt(pixels, w, h, cx, cy, colour, trait, zoom, a, part);\n}\n\n/** A shaped galaxy's bright core (two or three cells, two tones above what is behind it) and its heart: the last of `shapeAt`, and drawn over a stamp. */\nfunction coreAt(pixels: Uint32Array, w: number, h: number, cx: number, cy: number, colour: number, trait: number, zoom: number, a: number, part: number): void {\n  const kind = trait & 3;\n" + coreBody + "}\n"],
  // inkOf: at an age.
  ["/** A galaxy's ink: its colour by what it has left, its light by how hard it burns now (and how hard you stirred it). */\nfunction inkOf(state: CyclicalState, i: number, heat: Float32Array | null): number {\n  const { rails } = state;\n  let burn = rails.friction[i];\n  if (heat !== null) burn += heatAt(heat, rails.matterX[i], rails.matterY[i]) * POKE.burn;\n  const k = Math.round(rails.potential[i] * (POTENTIAL_STEPS - 1));\n  const m = Math.round(Math.min(1, Math.sqrt(burn * BURN_FULL)) * (BRIGHT_STEPS - 1));\n  return state.matterLut[k * BRIGHT_STEPS + m];\n}\n",
    "/** A galaxy's ink: its colour by what it has left, its light by how hard it burns now (and how hard you stirred it). `older`\n * (UV1a): that many age steps on (`STAMP_LOOK.age` of the colour's steps each), as a stamp's core and swell are read. */\nfunction inkOf(state: CyclicalState, i: number, heat: Float32Array | null, older = 0): number {\n  const { rails } = state;\n  let burn = rails.friction[i];\n  if (heat !== null) burn += heatAt(heat, rails.matterX[i], rails.matterY[i]) * POKE.burn;\n  const k = Math.round(rails.potential[i] * (POTENTIAL_STEPS - 1));\n  const m = Math.round(Math.min(1, Math.sqrt(burn * BURN_FULL)) * (BRIGHT_STEPS - 1));\n  const aged = older === 0 ? k : Math.min(POTENTIAL_STEPS - 1, Math.max(0, k - older * STAMP_LOOK.age));\n  return state.matterLut[aged * BRIGHT_STEPS + m];\n}\n\n/**\n * UV1a: what a stamp reads its colours from. `light`/`floor` are `drawDeep`'s (a galaxy's light against the floor), `heat` the stirring.\n */\ntype InkSource = { state: CyclicalState; heat: Float32Array | null; floor: number };\n/** UV1a's look: a step of age (of POTENTIAL_STEPS' 32), how far a bright cell goes to white, and the pan (cells a frame) that is gliding fast. */\nexport const STAMP_LOOK = { age: 4, bright: 0.55, pan: 3 };\nconst STAMPS_KEPT = makeCache();\n/** The stamp drawn now: its long half in cells, the galaxy's twelve colours (four ages by three tones), its young share. */\nconst STAMP_NOW = { cells: 0, young: 0, tones: new Uint32Array(12), ink: (tone: number, shift: number): number => STAMP_NOW.tones[(shift + 1) * 3 + tone - 1] };\n/** A galaxy's light as `drawDeep` puts it on the floor (-1: its ink as it is). */\nfunction litOf(ink: number, light: number, floor: number): number {\n  if (light < 0) return ink;\n  return light < 1 ? mix(floor, ink, light) : shade(ink, Math.min(light, 255 / Math.max(1, ink & 255, (ink >>> 8) & 255, (ink >>> 16) & 255)));\n}\n/**\n * Crowd member `j`'s stamp if it is stamped (GALAXY-LIFE 15.2: its own dealt arms, from the seed the dive enters), or null for the\n * plain oval. Sets STAMP_NOW to what `stampAt` reads. `left`: the frame's shaped cells still to spend.\n */\nfunction stampFor(c: Crowd, j: number, source: InkSource, left: number): Stamp | null {\n  const i = c.dot[j];\n  if (i < 0) return null;\n  const trait = c.trait[j];\n  const kindIx = trait & 3;\n  const kind = KIND_IDS[kindIx];\n  const look = lookOf(kind);\n  const long = longOf(c.zoom[j]);\n  const r = c.r[j];\n  // The oval as `shapeAt` draws it: a spiral long and flat, turned by its trait; a giant and a dwarf round.\n  const a = kindIx === 1 ? r * long : r;\n  const flat = kindIx === 1 ? SMUDGE.flat / long : 1;\n  if (!stampable(look, a, flat, { gliding: c.moving === true, left })) return null;\n  const tilt = kindIx === 1 ? (((trait >> 3) & 31) * Math.PI) / 32 : 0;\n  const { state, heat, floor } = source;\n  const stamp = STAMPS_KEPT.get(look, kind, galaxySeed(state.u, state.n, state.cycle.matter, i), a, flat, tilt);\n  const light = c.light[j];\n  for (let s = -1; s <= 2; s += 1) {\n    const base = litOf(inkOf(state, i, heat, s), light, floor);\n    STAMP_NOW.tones[(s + 1) * 3] = base;\n    STAMP_NOW.tones[(s + 1) * 3 + 1] = mix(base, CORE, SMUDGE.middle);\n    STAMP_NOW.tones[(s + 1) * 3 + 2] = mix(base, CORE, STAMP_LOOK.bright);\n  }\n  // Young grains on its arms while it has fuel and burns.\n  const m = Math.min(1, Math.sqrt(state.rails.friction[i] * BURN_FULL));\n  STAMP_NOW.young = state.rails.potential[i] * m;\n  STAMP_NOW.cells = a;\n  return stamp;\n}\n/** Where the web stood last frame (UV1a: a fast pan draws plain ovals). */\nconst LAST_PAN = { s: NaN, ox: 0, oy: 0 };\n"],
  // drawMatter: the dot and the pan.
  ["  const crowd = state.crowd;\n  crowd.n = 0;\n  const edge = free ? 0 : -1;\n",
    "  const crowd = state.crowd;\n  crowd.n = 0;\n  crowd.moving = s === LAST_PAN.s && Math.max(Math.abs(ox - LAST_PAN.ox), Math.abs(oy - LAST_PAN.oy)) >= STAMP_LOOK.pan;\n  LAST_PAN.s = s;\n  LAST_PAN.ox = ox;\n  LAST_PAN.oy = oy;\n  const edge = free ? 0 : -1;\n"],
  ["          if (shaped) crowdAdd(crowd, sx, sy, r, colour, trait, (sx - w / 2) * (sx - w / 2) + (sy - h / 2) * (sy - h / 2), view.z);",
    "          if (shaped) crowdAdd(crowd, sx, sy, r, colour, trait, (sx - w / 2) * (sx - w / 2) + (sy - h / 2) * (sy - h / 2), view.z, i);"],
  ["  if (shaped) crowdDraw(crowd, pixels, w, h);\n}",
    "  if (shaped) crowdDraw(crowd, pixels, w, h, { state, heat, floor: 0 });\n}"],
  // drawDeep: the dot and its light.
  ["  crowd.n = 0;\n  crowd.stood = -1;\n",
    "  crowd.n = 0;\n  crowd.moving = false;\n  crowd.stood = -1;\n"],
  ["    if (zoom >= SMUDGE.blend) crowdAdd(crowd, x, y, r, colour, traits[i], (x - w / 2) * (x - w / 2) + (y - h / 2) * (y - h / 2), zoom);",
    "    if (zoom >= SMUDGE.blend) crowdAdd(crowd, x, y, r, colour, traits[i], (x - w / 2) * (x - w / 2) + (y - h / 2) * (y - h / 2), zoom, i, light);"],
  ["  crowdDraw(crowd, pixels, w, h);\n}\n/** How far past the screen's edges",
    "  crowdDraw(crowd, pixels, w, h, { state, heat, floor });\n}\n/** How far past the screen's edges"],
]);
console.log('ok');
