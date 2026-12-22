/**
 * THE HOOK-UP OF SUNS LIVE AND DIE, AS THE FILM TRIES IT: exactly the lines that change, laid over a COPY of the site's files (the site itself is not touched). When Luke
 * has said yes these are the edits to make by hand; each fails loudly if its line is no longer there. [file, from, to, from, to...]; `*` before a `from`: every place.
 */
const HOOK = [
  // 1. The switch, and the galaxy given its book, once a step.
  ['starfieldplus/sun-now.ts', 'SUNS_LIVE = { on: false as boolean }', 'SUNS_LIVE = { on: true as boolean }'],
  ['cyclical/dive.ts',
    "import { joinSparkle } from './sparkle-hookup';", "import { joinSparkle } from './sparkle-hookup';\nimport { joinSuns } from './suns-hookup';",
    "    if (state.rung === 'galaxy') sparkleNow(state, galaxy, values, false);", "    if (state.rung === 'galaxy') joinSuns(galaxy, state.seed, state.phase?.life ? fateOf(state.phase.life.fate) : null, shareNow(state.cosmos, values));\n    if (state.rung === 'galaxy') sparkleNow(state, galaxy, values, false);",
    '  if (env.still === true) sparkleNow(state, galaxy, values, true);', '  if (env.still === true) joinSuns(galaxy, state.seed, state.phase?.life ? fateOf(state.phase.life.fate) : null, shareNow(state.cosmos, values), true);\n  if (env.still === true) sparkleNow(state, galaxy, values, true);'],
  // 2. No sun is put out by the old draw any more.
  ['starfieldplus/new-stars.ts',
    "import { DWARF, WHOLE, newSandbox } from './powers';", "import { DWARF, WHOLE, newSandbox } from './powers';\nimport { SUNS_LIVE } from './sun-now';",
    'const count = Math.min(state.systems.length, MOST_SYSTEMS);\n  for (let k = 0; k < count; k += 1) {\n    const dwarf', 'const count = SUNS_LIVE.on && state.features.omega === true ? 0 : Math.min(state.systems.length, MOST_SYSTEMS);\n  for (let k = 0; k < count; k += 1) {\n    const dwarf'],
  // 3. How many suns there are is the book's: the phase layer leaves SYSTEMS alone.
  ['cyclical/phase-layer.ts', '    values[key] = laid(key, o + (up - o) * lift + (ash - o) * fall);', '    values[key] = key === KEY_SYSTEMS ? o : laid(key, o + (up - o) * lift + (ash - o) * fall);'],
  // 4. The suns themselves: a dark clump till they are born; their heat and size as they are now; an ember that keeps its worlds; none where one blew up.
  ['starfieldplus/draw-systems.ts',
    "import { overPage } from './on-page';", "import { overPage } from './on-page';\nimport { heatNow as heatOf, sunHere } from './sun-now';\nimport { AGE_COOL } from './new-stars';",
    '    const how = sb.how[k];\n    if (how === GONE) {', "    const sun = sunHere(state, k);\n    const how = sb.how[k];\n    // (Its own years redden it, in place of its galaxy's: `cool`, which `sunColour` still takes off, is put back.)\n    const heatNow = sun === null ? system.heat : heatOf(sun, system.heat, AGE_COOL) / cool;\n    const shineNow = sun === null ? 1 : sun.light;\n    const wideNow = sun === null || sun.state === 'ember' ? 1 : Math.min(5, sun.size);\n    const radiusNow = sun === null ? sunRadiusOf(sb, system, k) : (sun.state === 'ember' ? system.radius : sunRadiusOf(sb, system, k)) * sun.size;\n    const bareNow = sun === null ? 1 : 1 - sun.red;\n    if (sun !== null && sun.flash > 0) flashes(f, k, sun.flash);\n    if (how === GONE) {",
    'far, staged, wave, reach, least, gas, farSys, still, farGround, starless, clumpInk,', 'far, staged, wave, reach, least, gas, farSys, still, farGround, starless, clumpInk, cool,',
    '    if (starless && how === WHOLE && !sb.moving.includes(k)) {', "    if ((starless || sun?.state === 'unborn') && how === WHOLE && !sb.moving.includes(k)) {",
    'cx + CLUMP_X[c], cy + CLUMP_Y[c], clumpInk)', 'cx + CLUMP_X[c], cy + CLUMP_Y[c], starless ? clumpInk : clumpOf(farGround))',
    "  BLOOM_DOTS, CLUMP_X, CLUMP_Y,", "  BLOOM_DOTS, CLUMP_X, CLUMP_Y, clumpOf,",
    'if (how !== DWARF) sunArcs(pixels, w, h, gcam, gbx, gby, gbz, bent.x, bent.y, bent.spread, sunColour(system.heat, (system.heat * 7.3) % 1, k)', 'if (how !== DWARF) sunArcs(pixels, w, h, gcam, gbx, gby, gbz, bent.x, bent.y, bent.spread, sunColour(heatNow, (system.heat * 7.3) % 1, k)',
    'system.radius * glowBy * discBy, how === DWARF ? white : bloomInk(palette, sunColour(system.heat, (system.heat * 7.3) % 1, k)), veil * Math.min(1, glow * 1.8)', 'system.radius * wideNow * glowBy * discBy, how === DWARF ? white : bloomInk(palette, sunColour(heatNow, (system.heat * 7.3) % 1, k)), shineNow * (how === DWARF ? 0.35 : 1) * veil * Math.min(1, glow * 1.8)',
    'const sunCol = how === DWARF ? white : sunColour(system.heat, (system.heat * 7.3) % 1, k);\n    // Far off', 'const sunCol = how === DWARF ? (sun === null ? white : mix(sunColour(heatNow, 0, k), white, bareNow)) : sunColour(heatNow, (system.heat * 7.3) % 1, k);\n    // Far off',
    'const lit = veil * (gas', 'const lit = shineNow * veil * (gas',
    'const pair = state.features.omega && how !== DWARF ? companionsOf(system) : null;', 'const pair = state.features.omega && (how !== DWARF || sun !== null) ? companionsOf(system) : null;',
    'glareFor(stageR, k, gearG, state.rushing ? system.radius : system.radius / state.span, kelvinOf(system.heat), GLARE_CELLS)', 'glareFor(stageR, k, gearG, (state.rushing ? system.radius : system.radius / state.span) * wideNow, kelvinOf(sun === null ? system.heat : heatNow * cool), GLARE_CELLS)',
    'const disc = (sunRadiusOf(state.sb, system, k) * size * focal) / depth;', 'const disc = (radiusNow * size * focal) / depth;',
    'ownCrossFor(state.rushing ? system.radius : system.radius / state.span, kelvinOf(system.heat), disc', 'ownCrossFor((state.rushing ? system.radius : system.radius / state.span) * wideNow, kelvinOf(sun === null ? system.heat : heatNow * cool), disc',
    's.rad[drawn] = (sunRadiusOf(sb, system, k) * size * focal) / depth;', 's.rad[drawn] = (radiusNow * size * focal) / depth;',
    'if (stageR < WHOLE_FROM || how === DWARF || loud <= 0) continue;', 'if (stageR < WHOLE_FROM || (how === DWARF && sun === null) || loud <= 0) continue;',
    '/** NIGHT SKY: how wide the glow of the sun you are at is', "/** A great sun's flash (the hook-up's card, K4, draws it better): a white cross and a glow, gone in a moment. */\nfunction flashes(f: DrawGas, k: number, much: number): void {\n  const { state, pixels, w, h, gcam, white, farGround, realCamera, gearG } = f;\n  const s = state.systems[k];\n  const rulerSun = state.ruler.of;\n  const r = gearG === 1 ? null : rulerSun >= 0 ? rulerAt(state, rulerSun) : gcam;\n  const at3 = r === null || k === rulerSun ? s : { x: r.x + (s.x - r.x) * gearG, y: r.y + (s.y - r.y) * gearG, z: r.z + (s.z - r.z) * gearG };\n  project(realCamera, at3.x, at3.y, at3.z, w, h, where);\n  if (where.depth < NEAR_PLANE) return;\n  const [cx, cy] = [Math.round(where.sx - 0.5), Math.round(where.sy - 0.5)];\n  const reach = 3 + Math.round(26 * much);\n  for (let y = -reach; y <= reach; y += 1) for (let x = -reach; x <= reach; x += 1) {\n    const d = Math.sqrt(x * x + y * y);\n    const l = much * Math.max(1 / (1 + (d / 3) ** 2), Math.max(0, 1 - d / reach) * (x === 0 || y === 0 ? 0.9 : 0));\n    if (l > 0.03) farCell(farCells, pixels, w, h, cx + x, cy + y, mix(farGround, white, l));\n  }\n}\n\n/** NIGHT SKY: how wide the glow of the sun you are at is"],
  // 5. What stood inside the swollen sun is swallowed (K3a says what becomes of the rest).
  ['starfieldplus/draw-worlds.ts',
    "moonsOut, projectNear, stretched } from './whereabouts';", "moonsOut, projectNear, stretched, sunIn } from './whereabouts';\nimport { sunHere } from './sun-now';",
    '    if (planet.gone === true) continue;', '    if (planet.gone === true) continue;\n    const itsSun = sunHere(state, k);\n    if (itsSun !== null && itsSun.reached > 1 && planet.a * sunIn(state) < system.radius * itsSun.reached) continue;'],
  // 6. The burning disc close up.
  ['starfieldplus/draw-bodies.ts',
    "import { DWARF } from './powers';", "import { DWARF } from './powers';\nimport { heatNow, sunHere } from './sun-now';\nimport { AGE_COOL } from './new-stars';",
    'const drawSun = (close: boolean) => {', "const drawSun = (close: boolean) => {\n        const lived = s.which[n] >= 0 ? sunHere(state, s.which[n]) : null;",
    'burning.heat * cool, burning.radius, s.which[n] >= 0 && sb.how[s.which[n]] === DWARF', "(lived === null ? burning.heat * cool : heatNow(lived, burning.heat, AGE_COOL)), burning.radius, (lived !== null && lived.state === 'ember' && lived.red < 0.2) || (s.which[n] >= 0 && sb.how[s.which[n]] === DWARF)"],
  // 7. The faint suns round one take its colour only while it shines; the gas is lit by those that shine.
  ['starfieldplus/draw-behind.ts',
    "import { DWARF, GONE } from './powers';", "import { DWARF, GONE } from './powers';\nimport { sunHere } from './sun-now';",
    'bodySuns[k] = gasBody ||', "bodySuns[k] = gasBody || !(sunHere(state, k)?.light !== 0) || sunHere(state, k)?.state === 'ember' ||"],
  ['starfieldplus/draw-gas.ts',
    "import { type StarState, sunOn } from './state';", "import { type StarState, sunOn } from './state';\nimport { livedBy, sunHere } from './sun-now';\nimport { remnantsOf } from '../cyclical/remnants';\nimport { STEPS } from '../cyclical/book';",
    'const colourOfSun = (k: number) => (k < 0 ||', "const colourOfSun = (k: number) => (k < 0 || sunHere(state, k)?.light === 0 || sunHere(state, k)?.state === 'ember' ||",
    // 8. The shells stand round the suns the book says have died (till NEBULAE's own: K4).
    'const gassed = state.features.omega === true && !starless ?', "const lived = livedBy(state);\n    const gassed = lived !== null ? shellsByBook(state, lived, shown, portrait.radius, portrait.field?.seed ?? 0) : state.features.omega === true && !starless ?",
    "/** The galaxy's gas, over its grains and under its systems. */", "const BY_BOOK = new WeakMap<object, { galaxy: Parameters<typeof remnantsOf>[0]; from: unknown; shells: unknown; out: readonly import('./nebulae').Cloud[] }>();\nfunction shellsByBook(state: StarState, { book, f }: NonNullable<ReturnType<typeof livedBy>>, clouds: readonly import('./nebulae').Cloud[], radius: number, seed: number): readonly import('./nebulae').Cloud[] {\n  let mine = BY_BOOK.get(book);\n  if (mine === undefined) {\n    const suns = state.systems.map((s, k) => ({ x: s.x, y: s.y, z: s.z, mass: book.mass[k] / 1000, fate: { ignite: 0, tau: book.mass[k] >= 500 && book.born[k] >= 0 ? book.dies[k] / STEPS : 9, swallow: Infinity } }));\n    mine = { galaxy: { kind: 'giant', seed, radius, suns }, from: null, shells: null, out: [] };\n    BY_BOOK.set(book, mine);\n  }\n  const shells = remnantsOf(mine.galaxy, f);\n  if (mine.from !== clouds || mine.shells !== shells) Object.assign(mine, { from: clouds, shells, out: [...clouds, ...shells.map((c) => ({ ...c, extra: true, unbent: true }))] });\n  return mine.out;\n}\n/** The galaxy's gas, over its grains and under its systems. */"],
  // (The shells as `nebula-deal.ts` STANDS has them: three minutes, 20 to 40 units: today's drawing of one, not NEBULAE's.)
  // (Film only too. Today's gas has so many samples a picture, and past them a shell goes without, whole and at a stroke, before the smallest cloud does: here by size alone. NEBULAE's replaces it.)
  ['starfieldplus/nebulae.ts', 'placed.sort((a, b) => Number(a.cloud.extra === true) - Number(b.cloud.extra === true) || size_(b) - size_(a));', 'placed.sort((a, b) => size_(b) - size_(a));'],
  ['cyclical/remnants.ts', 'shell: { startShare: 0.004, endShare: 0.06 }', 'shell: { startShare: 0.003, endShare: 0.02 }', 'growYears: 3e9,', 'growYears: 1.6e9,', 'fadeYears: 6e9,', 'fadeYears: 1.7e9,'],
];
module.exports = { HOOK };
