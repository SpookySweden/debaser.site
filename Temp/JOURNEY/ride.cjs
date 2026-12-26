// THE JOURNEY's ride: from the whole web of galaxies down to a bank and out again, on the built page with the one key, by the wheel alone, a still for every roll at rest.
//   node Temp/JOURNEY/ride.cjs --build                                   the tree one stands in, copied beside it with probes in it, and built (kept: a second ride of the same tree needs none)
//   node Temp/JOURNEY/ride.cjs --part in|out|under --to <folder> [--minutes 16] [--most 999] [--choose]      one part; parts may run side by side
// HOW TWO RIDES ARE MADE COMPARABLE (FEEDBACK.md, 15:03Z): 1. the sky's clock stands still but for `step` seconds of the hour at each roll, so how long a machine takes changes nothing of the hour; 2. each still waits till the page has nothing left to make for
// that place (`makes` below asks each stretch; the threads that help are listened to), 60 s at the most, and then says LATE and what was still missing; 3. in the web in depth the pointer is on one fixed place at every roll (`way.json`, `web.aim`; `--choose-web` once).
//   --part all: since the web is one cloth the whole way is one part and one wheel: from the whole in the dark to the bank and out to the whole again.
//   --part stretch --way Temp/JOURNEY/way-young.json: from a galaxy whole to its sun alone, in another galaxy than the one way's (ride 5: a young and an old one).
//   --tree <folder>: another tree than this one, built beside itself (ride 3b: `--part top`, the one cloth from the shape in the dark to one galaxy whole and back, by one wheel).
// Which universe, hour, galaxy, sun and world: `way.json`, never here. `--choose` (once) finds them and writes them there.
const { spawn, spawnSync, execFileSync } = require('node:child_process');
const fs = require('node:fs'), path = require('node:path');
const arg = (name, or) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : or);
const ROOT = path.resolve(arg('--tree', path.join(__dirname, '..', '..'))), COPY = path.join(ROOT, '..', 'journey-built'), LIB = 'app/lib/backdrops/', WAY = path.resolve(arg('--way', path.join(__dirname, 'way.json')));
const [CELL, W, H] = [4, 600, 323];

/* ---- The copy: hard links, and the files with probes written anew (so the tree itself is never touched). */
const PROBES = [
  // The clock of the sky's thread: told by the page before its first message.
  ['backdrop.worker.ts', '  const message = event.data;\n', `  const message = event.data;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const its = message as any;
  if (its.type === '__clock') {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const G = globalThis as any;
    G.__at = its.at;
    Date.now = () => G.__at;
    G.__helpers = [];
    const Real = G.Worker;
    G.Worker = class extends Real {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      constructor(...a: any[]) { super(...a); const me = { sent: 0, got: 0, owed: 0, kind: '', ended: false, last: performance.now() }; this.__me = me; G.__helpers.push(me); this.addEventListener('message', () => { me.got += 1; me.owed = 0; me.last = performance.now(); }); }
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      postMessage(m: any, ...rest: any[]) { const me = this.__me; me.sent += 1; me.owed += 1; me.kind = String(m?.type ?? m?.do ?? Object.keys(m ?? {}).filter((k) => k !== 'id').join()).slice(0, 60); me.last = performance.now(); super.postMessage(m, ...rest); }
      terminate() { this.__me.ended = true; super.terminate(); }
    };
    return;
  }
  if (its.type === 'step') { const G = globalThis as { __ticks?: number }; G.__ticks = (G.__ticks ?? 0) + 1; }
  // THE FILM (film.cjs) tells each picture its own moment; the ride never does.
  if (its.film !== undefined) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const G = globalThis as any;
    G.__at = its.film.at;
    G.__filmDt = its.film.dt;
    G.__grab = () => { const d = (context as OffscreenCanvasRenderingContext2D).getImageData(0, 0, (canvas as OffscreenCanvas).width, (canvas as OffscreenCanvas).height).data; let t = ''; for (let i = 0; i < d.length; i += 8192) t += String.fromCharCode(...d.subarray(i, i + 8192)); return btoa(t); };
  }
  if (its.type === 'init' && its.engine === 'cyclical') (globalThis as { __isSky?: boolean }).__isSky = true;
`],
  ['backdrop.worker.ts', "    if (done === 'shown') return;\n", "    if (done === 'shown') { const G = globalThis as { __shown?: number }; G.__shown = (G.__shown ?? 0) + 1; return; }\n"],
  ['fly-the-land-on.ts', '    visit.arrive = 1;\n', '    visit.arrive = 1;\n    (globalThis as { __opened?: boolean }).__opened = true;\n'],
  ['fly-the-land-send.ts', '  coming = true;\n', '  coming = true;\n  (globalThis as { __landSent?: boolean }).__landSent = true;\n'],
  ['cyclical/web-journey.ts', "import { DEPTHS, type Patch } from './web-hairs';\n", "import { DEPTHS, type Patch } from './web-hairs';\nimport { holds as probeHolds } from './web-near';\n"],
  // (The wheel goes to the nearest thread under the pointer, and that lies before the fixed place: it slid out of the picture, and the way ended at 75 million light-years. So while the pointer is on it, it is what the wheel goes to.)
  ['cyclical/web-journey.ts', 'w: number, h: number): V3 => pointedNear(', 'w: number, h: number): V3 => probeAimed(stand, x, y, w, h) ?? pointedNear('],
  ['cyclical/web-journey.ts', 'function render(state: OmegaState, values: Values, pixels: Uint32Array, palette: Palette, env: EngineEnv): void {\n  const web = WEBS.get(state);\n', `/** Where the fixed place is in the picture. */
function probeAim(stand: Stand | null, env: EngineEnv): object | null {
  const aim = (globalThis as { __aim?: number[] }).__aim;
  if (aim === undefined || stand === null) return null;
  const e = eyeOf(stand, env.w, env.h), d = aim.map((v, c) => nearest(v - stand.at[c])), on = (v: readonly number[]) => d[0] * v[0] + d[1] * v[1] + d[2] * v[2], f = env.w / 2 / e.lens, ahead = on(e.ahead);
  return { x: env.w / 2 + (on(e.right) / ahead) * f, y: env.h / 2 + (on(e.down) / ahead) * f, ahead, steered: stand.at.map((v, c) => v + e.ahead[c] * stand.size) };
}
function probeAimed(stand: Stand, x: number, y: number, w: number, h: number): V3 | null {
  const aim = (globalThis as { __aim?: number[] }).__aim, its = probeAim(stand, { w, h } as EngineEnv) as { x: number; y: number; ahead: number } | null;
  // (On this side of the box, for the box goes on beyond its faces.)
  return aim === undefined || its === null || its.ahead <= 0 || Math.hypot(its.x - x, its.y - y) > 3 ? null : (stand.at.map((v, c) => v + nearest(aim[c] - v)) as unknown as V3);
}
function render(state: OmegaState, values: Values, pixels: Uint32Array, palette: Palette, env: EngineEnv): void {
  const web = WEBS.get(state);
  if (web !== undefined) (globalThis as { __web?: object }).__web = { ...saysOf(state, web), size: web.stand?.size, going: web.going, least: web.stand === null ? 0 : leastOf(web.hairs.near, web.stand), rising: web.hairs.near.rising, none: web.hairs.none, stand: web.stand, strands: web.hairs.helper?.busy() === true && !web.hairs.follows, moment: web.after === null && web.helper?.busy() === true, comes: web.hairs.near.patches.some((it) => !it.goes && (it.age < 1 || it.shine < 1)),
    // (Whether a picture of the cloth is wanted here at all, and the fine one of this very place is there.)
    cloth: web.stand !== null && web.hairs.near.patches.some(({ patch, goes }) => !goes && depthOf((web.stand as Stand).size) > patch.depth - (patch.depth === DEPTHS.first ? 0.25 : 0.5) && probeHolds(patch, web.stand as Stand) >= 0.6) && !web.hairs.near.rest.made.some((it) => it.much >= 1 && (it.woven || it.fine === 1) && Math.abs(Math.log(it.stand.size / (web.stand?.size ?? 1))) < 0.02),
    aim: probeAim(web.stand, env), depths: web.hairs.near.patches.map(({ patch }) => patch.depth) };
`],
  ['cyclical/out-journey.ts', '  if (out === undefined || out.pose.k <= 0) return omegaDoor.render(', '  if (out !== undefined) (globalThis as { __out?: object }).__out = { k: out.pose.k, to: out.to, goes: out.goes, waits: out.waits, far: farOf(out.chart.per, env.w, env.h), view: saysOf(state, out, env)?.view };\n  if (out === undefined || out.pose.k <= 0) return omegaDoor.render('],
  // What the web under the map and the way to one galaxy still have to make. (The latter counts by the clock on the wall, which stands here: it gets a real one.)
  ['cyclical/under-pane.ts', "export const underWaits = ", "const probeLacks = (): boolean => false;\n(globalThis as { __underSays?: () => object | null }).__underSays = () => (pane === null ? null : { failed: pane.failed, first: pane.near.patches.length === 0, asked: pane.asking !== null && !pane.asking.next, lacks: probeLacks(), came: pane.came.length, comes: pane.near.patches.some((it) => !it.goes && (it.age < 1 || it.shine < 1)), cloth: pane.near.rest.made.length === 0 ? pane.near.rest.waits : !pane.near.rest.made.some((it) => it.much >= 1), depths: pane.near.patches.map(({ patch }) => patch.depth), next: pane.near.next.map((it) => it.depth) });\nexport const underWaits = "],
  ['cyclical/toward-pane.ts', "export const towardMakes = ", "const probed = { tick: -1, at: 0 };\n(globalThis as { __towardSays?: () => object | null }).__towardSays = () => (pane !== null && pane.tick !== probed.tick && Object.assign(probed, { tick: pane.tick, at: performance.now() }), pane === null ? null : { done: pane.done, fresh: performance.now() - probed.at < 700, failed: pane.failed, comes: pane.there.some((it) => it.age < 1), says: `row ${(pane as { phase?: number }).phase ?? 2}: ${pane.there.map(({ station }) => (station.wide / 1e6).toFixed(2)).join(' ')}` });\nexport const towardMakes = "],
  ['cyclical/toward-pane.ts', '  const now = CYCLICAL_CLOCK.now();\n', '  const now = (globalThis as { __filmDt?: number }).__filmDt === undefined ? CYCLICAL_CLOCK.perf() : CYCLICAL_CLOCK.now();\n'],
  // (Since round 11 a pane nobody was on for a while is let go, and that asks the clock as well: by the page's, which stands, it was thrown away at every step, and no picture of the way to the galaxy was ever ready.)
  ['cyclical/toward-pane.ts', '  if (pane !== null && CYCLICAL_CLOCK.now() - pane.tick >', '  if (pane !== null && ((globalThis as { __filmDt?: number }).__filmDt === undefined ? CYCLICAL_CLOCK.perf() : CYCLICAL_CLOCK.now()) - pane.tick >'],
  ['fly-the-land-on.ts', 'dt = SEEN.dt ?? Math.min(', 'dt = (globalThis as { __filmDt?: number }).__filmDt ?? SEEN.dt ?? Math.min('],
  ['fly-the-land-on.ts', '      if (CARE.lost()) { give(\'THE GRAPHICS CARD WAS LOST\'); return \'again\'; }\n', '      if (CARE.lost()) { give(\'THE GRAPHICS CARD WAS LOST\'); return \'again\'; }\n      (globalThis as { __land?: object }).__land = { waiting: drawer.told.waiting, corners: drawer.told.corners, finest: drawer.told.finest, at: performance.now() };\n'],
  ['cyclical/dive.ts', 'function renderWeb(state: OmegaState, values: Values, pixels: Uint32Array, palette: Palette, env: EngineEnv): void {\n', `function renderWeb(state: OmegaState, values: Values, pixels: Uint32Array, palette: Palette, env: EngineEnv): void {
  {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const G = globalThis as any;
    const cos = state.cosmos;
    const { matter } = cos.cycle;
    if (G.__askDots === true) {
      G.__askDots = false;
      const dots: object[] = [];
      for (let i = 0; i < matter.n; i += 1) {
        if (cos.rails.matterIn[i] === 1) continue;
        const spec = specOfDot(cos.cycle, matter, i, galaxySeed(cos.u, cos.n, matter, i));
        const fate = fateAt(cos.cycle, i, newFate());
        const place = stageIntoBuf(newPlace(), fate, cos.rails.f);
        const at = dotAt(cos, i, env);
        dots.push({ i, seed: galaxySeed(cos.u, cos.n, matter, i), kind: spec.kind, stage: place.stage, swallow: fate[SWALLOW_AT], f: cos.rails.f, x: at.x, y: at.y });
      }
      G.__dots = dots;
    }
    const at = G.__want === undefined ? null : dotAt(cos, G.__want, env);
    G.__map = { u: cos.u, n: cos.n, minute: cos.rails.f * 60, z: cos.root.cam.z, to: cos.root.camTo.z, x: at?.x, y: at?.y, waits: probeWaits(), tick: (G.__map?.tick ?? 0) + 1 };
  }
`],
  ['cyclical/dive.ts', "import { SEEING, seeThrough } from '../seeing/looking';\n", "import { SEEING, seeThrough } from '../seeing/looking';\nimport { underWaits as probeWaits } from './under-door';\n"],
  ['starfieldplus/draw-behind.ts', "import { amongShare, drawAmong, hearthNow } from './hearth-live';\n", "import { amongShare, drawAmong, hearthNow } from './hearth-live';\nimport { bodiesOf as probeBodies } from './layers';\nimport { worldBasics as probeBasics } from './terrain/planet';\nimport { terrainAway as probeAway } from './step-ground';\n"],
  ['starfieldplus/draw-behind.ts', "  // GRAND (`./grand.ts`): OMEGA's giant hole bends the whole sky", `  {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const G = globalThis as any;
    const seen = (x: number, y: number, z: number) => {
      const [dx, dy, dz] = [x - gcam.x, y - gcam.y, z - gcam.z];
      const ahead = dx * gcam.fx + dy * gcam.fy + dz * gcam.fz;
      return { x: w / 2 + ((dx * gcam.rx + dy * gcam.ry + dz * gcam.rz) / ahead) * gcam.focal, y: h / 2 - ((dx * gcam.ux + dy * gcam.uy + dz * gcam.uz) / ahead) * gcam.focal, ahead, off: Math.hypot(dx, dy, dz) };
    };
    const { off } = state.sb;
    const sunAt = (k: number) => seen(state.systems[k].x + off[k * 3], state.systems[k].y + off[k * 3 + 1], state.systems[k].z + off[k * 3 + 2]);
    if (G.__askSuns === true) {
      G.__askSuns = false;
      const all = probeBodies(state.systems);
      const count = Math.min(state.systems.length, Math.round(num(values, 'systems')));
      G.__suns = state.systems.slice(0, count).map((s, k) => {
        const sun = sunHere(state, k);
        const worlds = (all[k]?.bodies ?? []).filter((b) => b.moon === -1 && b.planet >= 0).sort((a, b) => a.planet - b.planet).map((b) => (b.kind === 'gas' || b.kind === 'anomaly' ? b.kind : probeBasics(b, all[k].suns[0]).kind));
        return { k, name: s.name, ...sunAt(k), gone: gone(state.sb, k), alone: all[k]?.suns.length === 1, state: sun?.state ?? null, worlds };
      });
    }
    const v = state.visit, t = v?.terrain;
    G.__sky = {
      tick: (G.__sky?.tick ?? 0) + 1,
      visit: v === null ? null : { system: v.system, planet: v.planet, arrive: v.arrive, zoom: v.zoom, shown: v.shown, heart: v.heart !== undefined, off: v.system >= 0 ? sunAt(v.system).off : undefined },
      sun: G.__wantSun === undefined || state.systems[G.__wantSun] === undefined ? null : sunAt(G.__wantSun),
      world: G.__wantWorld === undefined ? null : { x: state.pickX[G.__wantWorld], y: state.pickY[G.__wantWorld], r: state.pickR[G.__wantWorld] },
      xs: Array.from(state.pickX), ys: Array.from(state.pickY),
      size: v === null || v.planet < 0 ? undefined : state.pickR[v.planet], focal: gcam.focal,
      away: probeAway(state), ground: t === undefined || t === null ? null : { lh: t.c.lh, aim: t.c.lhAim },
    };
  }
  // GRAND (\`./grand.ts\`): OMEGA's giant hole bends the whole sky`],
];
// RIDE 6 (`--hours <folder>`: what Temp/land-for-all/hour.cjs made, `out/hours`): THE WORLD OF THE HOUR, in the copy alone, never in the tree. Its one switch on, its files at /land-hours; a card the processor imitates counts, and however slow this
// machine is the land isn't given up for it. And the web's limit in memory lifted (FEEDBACK.md, 26 December, 00:15Z), until its cure is in the tree (`--lift 0`: as it is).
const HOURS = arg('--hours', null), LIFT = Number(arg('--lift', 1600));
if (HOURS !== null) PROBES.push(
  ['land-for-all.ts', "= { on: false, at: '/land-hours' }", "= { on: true, at: '/land-hours' }"],
  ['land-for-all.ts', '  slow: 25,\n', '  slow: Infinity,\n'],
  ['last-hand.ts', '  soft: false,\n', '  soft: true,\n'],
  ['land-for-all-on.ts', 'dt = SEEN.dt ?? Math.min(', 'dt = (globalThis as { __filmDt?: number }).__filmDt ?? SEEN.dt ?? Math.min('],
  ['land-for-all-on.ts', '      drawn = false; SEEN.come = share;', '      (globalThis as { __hour?: object }).__hour = { followed, share, ready, dead, high, why: SEEN.failed, sun: SEEN.look?.sun ?? null, at: performance.now() };\n      if (round !== null) (globalThis as { __land?: object }).__land = { waiting: round.told.waiting, at: performance.now() };\n      drawn = false; SEEN.come = share;'],
);
if (LIFT > 0) PROBES.push(['cyclical/web-hold.ts', 'most: 600,', `most: ${LIFT},`]);
const env = { ...process.env, NEXT_PUBLIC_SUPABASE_URL: '', NEXT_PUBLIC_SUPABASE_ANON_KEY: '', NEXT_PUBLIC_AUTH_BACKEND: 'mock', NEXT_TELEMETRY_DISABLED: '1' };
for (const one of 'AQUARIUM BEATBOX BOOKS COMIC COMMS DOCS FORUM GAMES HISTORY LEAGUEBOT LETTERS LORE MEDIA MUSIC NOTIFICATIONS PROFILE_CHARACTER PROFILE RECOMMENDATIONS SEEING WATCH WEB WINDOWS'.split(' ')) env[`NEXT_PUBLIC_${one}_DATA_SOURCE`] = 'mock';
const NEXT = path.join('node_modules', 'next', 'dist', 'bin', 'next'), sleep = (ms) => new Promise((go) => setTimeout(go, ms));
const LOOSE = process.argv.includes('--loose'); // (another state of some lane's files in the tree: a probe that has no place there is named and left out)
const TOP = process.argv.includes('--top'); // (ride 3b's tree: the one cloth's switch opens the way to one galaxy as well, for the lane says that it goes on from it)
// (With the one cloth in it `out-journey.ts` draws the whole map too, and is asked at another line.)
const CLOTH = !fs.readFileSync(path.join(ROOT, LIB, 'cyclical/out-journey.ts'), 'utf8').includes('  if (out === undefined || out.pose.k <= 0) return omegaDoor.render(');
if (CLOTH) PROBES.splice(PROBES.findIndex(([file]) => file === 'cyclical/out-journey.ts'), 1, ['cyclical/out-journey.ts', '  const env = out === undefined ? page : fitted(out, page);\n  const { w, h } = env;\n', '  const env = out === undefined ? page : fitted(out, page);\n  const { w, h } = env;\n  if (out !== undefined) (globalThis as { __out?: object }).__out = { k: out.pose.k, to: out.to, goes: out.goes, waits: out.waits, far: farOf(out.chart.per, env.w, env.h), view: saysOf(state, out, env)?.view };\n']);
if (TOP) PROBES.push(['cyclical/toward-words.ts', "new URLSearchParams(search).get('journey') === 'toward'", "['toward', 'cloth'].includes(new URLSearchParams(search).get('journey') ?? '')"]);
// (THE WEB GOES ON, `claude/the-seam` 562adbe49, words that question another way.)
if (fs.readFileSync(path.join(ROOT, LIB, 'cyclical/toward-pane.ts'), 'utf8').includes('  const gone = CYCLICAL_CLOCK.now() - pane.tick;')) PROBES.splice(PROBES.findIndex(([, from]) => from.startsWith('  if (pane !== null && CYCLICAL_CLOCK.now() - pane.tick >')), 1, ['cyclical/toward-pane.ts', '  const gone = CYCLICAL_CLOCK.now() - pane.tick;', '  const gone = ((globalThis as { __filmDt?: number }).__filmDt === undefined ? CYCLICAL_CLOCK.perf() : CYCLICAL_CLOCK.now()) - pane.tick;']);
// (And the page says itself now that threads are lacking where one is.)
if (fs.readFileSync(path.join(ROOT, LIB, 'cyclical/under-pane.ts'), 'utf8').includes('const LACKS = {')) { const its = PROBES.find(([f, from]) => f === 'cyclical/under-pane.ts' && from === 'export const underWaits = '); its[2] = its[2].replace('const probeLacks = (): boolean => false;', 'const probeLacks = (): boolean => LACKS.now || LACKS.bare || LACKS.leaves;'); }
// WHY NO LEAF (`--why`, FEEDBACK.md, 26 December, 02:26Z): what the page's side of the helpers knows, each time it asks for a leaf.
const WHY = process.argv.includes('--why');
// (`--hear`: a try in the copy alone, to see whether hearing an error on a leaf lets the web go on; the cure itself is the seam's.)
if (process.argv.includes('--hear')) PROBES.push(['cyclical/web-thread.ts', "    if (data.type === 'leaf') return woven(data.told);\n", "    if (data.type === 'leaf') return woven(data.told);\n    if (data.type === 'failed' && data.id === 0 && weaves !== null) {\n      weaves = null;\n      return weave();\n    }\n"]);
if (WHY) PROBES.push(
  ['cyclical/web-hold.ts', 'export function shared(', 'export const whyRank = rankOf;\nexport const whyMost = (): number => leavesMost() / MB;\nexport function shared('],
  ['cyclical/web-thread.ts', "import { holding, shared, type Holding } from './web-hold';", "import { holding, HOLDS as whyHolds, PAGE as whyPage, shared, whyMost, whyRank, type Holding } from './web-hold';"],
  ['cyclical/web-thread.ts', '      if (goes.length > 0 && !failed) {\n', `      {
        const looks = { sees: seenAt(depth), depth, ahead, names: asks }, mb = (v: number): number => Math.round(v / 104857.6) / 10;
        (globalThis as { __whyLive?: object }).__whyLive = { depth, sees: looks.sees, ahead: ahead.map((v) => Math.round(v * 100) / 100), asks: [...asks], most: Math.round(whyMost()), limit: whyHolds.most, page: { mb: mb(whyPage.bytes), makes: whyPage.makes }, goes: goes.map((g) => [g.name, g.way]), live: live.map(({ holds, stage, there }) => ({ name: holds.name, depth: holds.depth, mb: holds.bytes.map(mb), full: holds.full.map(mb), rank: [0, 1, 2].map((way) => Math.round(whyRank(holds, way, looks) * 10) / 10), may: [0, 1, 2].map((way) => may(holds.name, way)), stage: [...stage], there: [...there] })) };
      }
      if (goes.length > 0 && !failed) {
`],
  ['cyclical/web-thread.ts', '    const leaf = list.next(looked, may(looked));\n', `    const leaf = list.next(looked, may(looked));
    { const G = globalThis as { __whyNext?: object; __whyAsked?: number }; G.__whyAsked = (G.__whyAsked ?? 0) + 1; G.__whyNext = { asked: G.__whyAsked, square: looked.square, leaf, list: list.why() }; }
`],
  ['cyclical/web-thread.ts', '    if (looked === null || weaves !== null || out) return;\n', `    (globalThis as { __whyHand?: object }).__whyHand = { looked: looked === null ? null : { depth: looked.depth, square: looked.square }, weaves: weaves === null ? null : { ...weaves }, out };
    if (looked === null || weaves !== null || out) return;
`],
  ['cyclical/web-loom.ts', "    patch: (name, depth) => void there.set(depth, { name, ways:", "    why: () => [...there].map(([depth, { name, ways }]) => ({ depth, name, ways: ways.map(({ given, got, many }) => [given, got.size, many]) })),\n    patch: (name, depth) => void there.set(depth, { name, ways:"],
  // (What the weaver raises on a leaf is answered as something that is no leaf: it is told here, out of its own thread.)
  ['cyclical/web-thread.ts', '        const told = loom?.next(leaf) ?? {', `        let whyTold: ReturnType<NonNullable<typeof loom>['next']> | undefined;
        try { whyTold = loom?.next(leaf); } catch (e) { console.log('WHY: the weaver on', JSON.stringify(leaf), String((e as Error).stack).slice(0, 700)); throw e; }
        const told = whyTold ?? {`],
  ['cyclical/web-loom.ts', 'export function makeList(): { ', 'export function makeList(): { why: () => object; '],
);
// (`--bare`, for the film: nothing that belongs to the pointer: no bracket about the galaxy under it.)
if (process.argv.includes('--bare')) PROBES.push(['cyclical/dive.ts', "    if (state.rung === 'cosmos') drawGoBracket(state.cosmos, pixels, palette, env);\n", "    if ((globalThis as { __bracket?: boolean }).__bracket === true) drawGoBracket(state.cosmos, pixels, palette, env);\n"]);
const treeOf = () => execFileSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim() + '\n' + require('node:crypto').createHash('sha1').update(execFileSync('git', ['diff', 'HEAD', '--', 'app', 'public', 'package.json'], { cwd: ROOT, maxBuffer: 1e9 }) + JSON.stringify(PROBES)).digest('hex');
function build() {
  const mark = path.join(COPY, '.journey'), tree = treeOf();
  if (fs.existsSync(mark) && fs.readFileSync(mark, 'utf8') === tree) return console.log('this tree is built already');
  // (What the builder kept from the last time stays: the next build is a short one.)
  fs.mkdirSync(COPY, { recursive: true });
  for (const one of fs.readdirSync(COPY)) if (one !== '.next') fs.rmSync(path.join(COPY, one), { recursive: true, force: true });
  for (const one of fs.readdirSync(ROOT)) if (!['.git', '.next', 'docs', 'Temp', '.claude'].includes(one)) execFileSync('cp', ['-al', path.join(ROOT, one), COPY]);
  for (const [file, from, to] of PROBES) {
    const f = path.join(COPY, LIB, file), text = fs.existsSync(f) ? fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n') : '';
    // (The one cloth's tree has no land and words a few places its own way: those it hasn't got are named here, and what they would tell is missing from its stills.)
    if ((TOP || LOOSE) && !text.includes(from)) { console.log(`  not in this tree: ${file}: ${from.trim().slice(0, 70)}`); continue; }
    if (text.split(from).length !== 2) throw new Error(`${file} has moved: ${from.slice(0, 90)}`);
    fs.unlinkSync(f); // (its link only: the tree keeps its own)
    fs.writeFileSync(f, text.replace(from, () => to));
  }
  if (HOURS !== null) { fs.rmSync(path.join(COPY, 'public/land-hours'), { recursive: true, force: true }); fs.cpSync(path.resolve(HOURS), path.join(COPY, 'public/land-hours'), { recursive: true }); }
  // (The tree's own types are checked by the tree: the copy's probes aren't.)
  const config = path.join(COPY, 'next.config.ts'), said = fs.readFileSync(config, 'utf8'), head = /const nextConfig: NextConfig = \{\n/;
  if (!head.test(said)) throw new Error('next.config.ts has moved');
  fs.unlinkSync(config);
  fs.writeFileSync(config, said.replace(head, (m) => `${m}  typescript: { ignoreBuildErrors: true },\n`));
  console.log('copied, building');
  const r = spawnSync(process.execPath, [NEXT, 'build'], { cwd: COPY, env, encoding: 'utf8', maxBuffer: 1e9 });
  if (r.status !== 0) { console.log((r.stdout + r.stderr).slice(-5000)); throw new Error('it does not build'); }
  fs.writeFileSync(mark, tree);
  console.log('built');
}

/* ---- One part. */
const PARTS = { in: ['?journey=1&land=soft', 4591], out: ['?journey=1&land=soft&web=out', 4592], under: ['?journey=1&land=soft&web=under', 4593], top: ['?journey=cloth', 4594], all: ['?journey=1&land=soft', 4595], stretch: ['?journey=1&land=soft', 4596] };
/** (`way.land` 'hour': the galaxy's own world is the one of the hour, and no prepared one is asked for.) */
const SEARCH = (way, search) => (way.land === 'hour' ? search.replace('&land=soft', '') : search);
async function ride(part) {
  const [asked, P0] = PARTS[part], PORT = P0 + Number(arg('--port', 0)), way = JSON.parse(fs.readFileSync(WAY, 'utf8')), search = SEARCH(way, asked), choose = process.argv.includes('--choose'), most = Number(arg('--most', 999)), LIMIT = Number(arg('--minutes', 170)) * 60_000;
  const out = path.join(path.resolve(arg('--to', path.join(ROOT, 'Temp/shots/journey'))), part), started = Date.now();
  if (way.went === null && part === 'under' && !choose) throw new Error('way.json has nowhere to go yet: --choose');
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });
  const site = spawn(process.execPath, [NEXT, 'start', '-p', String(PORT)], { cwd: COPY, env, stdio: 'ignore' }), stills = [], errors = [];
  let browser = null, why = '', closing = false, over = () => {};
  const log = (...words) => console.log(`${part} ${((Date.now() - started) / 1000).toFixed(0)}s`, ...words);
  const save = () => fs.writeFileSync(path.join(out, 'part.json'), JSON.stringify({ part, search, why, errors, stills }, null, 1));
  class Over extends Error {}
  try {
    for (let n = 0; n < 60 && !(await fetch(`http://localhost:${PORT}/forum`).then((r) => r.ok, () => false)); n += 1) await sleep(500);
    const { chromium } = require('playwright-core'), sharp = require('sharp');
    browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars', '--mute-audio'] });
    const context = await browser.newContext({ viewport: { width: W * CELL, height: H * CELL } });
    await context.addInitScript(({ at, minutes }) => {
      window.__at = at;
      Date.now = () => window.__at;
      localStorage.setItem('debaser.site.theme.v3', 'signal');
      localStorage.setItem('debaser.site.backdrop.v3', 'cyclical');
      localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ _d: 4, minutes, detail: 'high', cell: 4, colours: 'true' }));
      const Real = window.Worker;
      window.Worker = class extends Real {
        constructor(...args) { super(...args); this.addEventListener('message', (e) => { if (e.data?.type === 'failed') window.__failed = String(e.data.message); }); }
        postMessage(message, ...rest) { if (message?.type === 'init' && message.engine === 'cyclical') super.postMessage({ type: '__clock', at: Date.now() }); super.postMessage(message, ...rest); }
      };
    }, { at: Date.UTC(2026, 11, 5) + (way.cycle * way.minutes + (way.minute * way.minutes) / 60) * 60_000, minutes: way.minutes });
    await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
    const page = await context.newPage();
    let thread = null;
    over = () => { closing = true; };
    page.on('pageerror', (e) => errors.push(String(e).slice(0, 400)));
    page.on('crash', () => errors.push('THE PAGE CRASHED'));
    page.on('worker', (w) => w.on('close', () => { if (w === thread && !closing) errors.push("the sky's thread was ended"); }));
    browser.on('disconnected', () => log('the browser is gone'));
    page.on('console', (m) => { if (m.text().startsWith('WHY:')) log(m.text()); if (m.type() === 'error' && !/ERR_FAILED|Failed to load resource/.test(m.text())) errors.push(`console: ${m.text().slice(0, 300)}`); });
    await page.goto(`http://localhost:${PORT}/forum${search}`, { waitUntil: 'load', timeout: 120_000 });
    await page.waitForSelector('.backdrop-canvas', { timeout: 40_000 });
    await page.addStyleTag({ content: '.bars-foot, .dock { visibility: hidden !important }' });
    for (let n = 0; n < 120 && thread === null; n += 1) { for (const w of page.workers()) if (await w.evaluate(() => self.__isSky === true && (self.__map !== undefined || self.__web !== undefined)).catch(() => false)) thread = w; if (thread === null) await sleep(300); }
    if (thread === null) throw new Error("the sky's thread was not found");
    const hide = () => page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on'));
    await hide();
    const inside = (fn, given) => thread.evaluate(fn, given);
    const look = () => inside(() => ({ map: self.__map ?? null, sky: self.__sky ?? null, web: self.__web ?? null, out: self.__out ?? null, sent: self.__landSent === true, opened: self.__opened === true, shown: self.__shown ?? 0, ticks: self.__ticks ?? 0, under: self.__underSays?.() ?? null, toward: self.__towardSays?.() ?? null, hour: self.__hour ?? null, land: self.__land === undefined ? null : { ...self.__land, at: undefined, old: performance.now() - self.__land.at }, helpers: (self.__helpers ?? []).filter((it) => !it.ended).map(({ last, ...it }) => ({ ...it, quiet: Math.round(performance.now() - last) })) }));
    const inGalaxy = () => page.evaluate(() => document.querySelector('[data-cyclical-galaxy]') !== null);
    const grab = async () => Buffer.from(await page.evaluate(([w, h]) => { const c = document.createElement('canvas'); [c.width, c.height] = [w, h]; const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingEnabled = false; g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.drawImage(document.querySelector('.backdrop-canvas'), 0, 0); const d = g.getImageData(0, 0, w, h).data; let s = ''; for (let i = 0; i < d.length; i += 8192) s += String.fromCharCode(...d.subarray(i, i + 8192)); return btoa(s); }, [W, H]), 'base64');
    let roll = 0, cut = '';
    const LY = (n) => (n >= 1e9 ? `${Number((n / 1e9).toPrecision(2))} billion ly` : n >= 1e6 ? `${Number((n / 1e6).toPrecision(2))} million ly` : `${Math.round(n)} ly`);
    /** Which stretch one is in, and how far off (or how wide the picture is). */
    const where = async (now) => {
      const { map, sky, web, out: o } = now;
      if (part === 'in') return [web?.view === 'shape' ? 'the whole web' : web?.view === 'web' ? 'web behind web' : web?.view === 'room' ? 'in the web' : `web: ${web?.view}`, web?.across > 0 ? `${LY(web.across)} wide` : `${(web?.size ?? 0).toFixed(2)} of the box`];
      if (part !== 'under' && o !== null && o.k > 0) return [o.view === 'shape' ? 'the whole web' : 'past the map', `${Math.exp(o.k).toFixed(2)} maps wide`];
      if (!(await inGalaxy())) return [map.z < 1.5 ? 'the map' : map.z < 16 ? 'into a rope' : 'to a galaxy', map.z < 1 ? 'the whole map' : `${LY(2e9 / map.z)} wide`];
      const v = sky?.visit;
      if (v === null || v === undefined) return ['in a galaxy', ''];
      if (sky.away !== null) { const up = (sky.away - 1) * 6371; return [up > 400 ? 'the ball' : up > 12 ? 'the clouds' : up > 0.1 ? 'the country' : 'the bank', up > 10 ? `${Math.round(up)} km up` : up > 0.1 ? `${up.toFixed(1)} km up` : `${(up * 1000).toFixed(1)} m up`]; }
      if (v.planet >= 0 && sky.size > 0.5) return [sky.size > 20 ? 'the ball' : 'its worlds', `${(sky.focal / sky.size).toFixed(1)} radii off`];
      if (v.planet >= 0) return ['its worlds', 'its world not yet a cell'];
      return [v.shown > 40 ? 'among the arms' : v.shown > 4 ? 'its suns' : v.shown > 1.05 ? 'one sun' : 'its worlds', `${v.shown.toFixed(2)} x the system off`];
    };
    /** WHAT THE PAGE STILL HAS TO MAKE for where one is, in its own words; '' when nothing. (Of the helpers: one that has a question to answer; which of them never answer is told by `MUTE`.) */
    const MUTE = 20_000;
    const makes = async (now) => {
      const { map, sky, web, out: o, under, toward, land, hour, helpers } = now, left = [];
      const owes = helpers.filter((it) => it.kind !== 'hush' && (it.got > 0 && it.owed > 0 && it.quiet < MUTE || it.quiet < 700)); // (`hush`: an order, never answered)
      if (part === 'in') {
        if (web === null || web.view === 'wait') return 'the web';
        if (web.going !== 0) left.push('the camera');
        if (web.strands) left.push('strands');
        if (web.moment) left.push('the moment');
        if (web.comes || web.rising) left.push('strands coming in');
        // (Where a patch would end in the picture none is made of it: the points are the finished picture. Then its helper has nothing to do either.)
        if (web.cloth && helpers.some((it) => /still|leaf|sent/.test(it.kind) && (it.owed > 0 || it.quiet < 1500))) left.push('the cloth');
        // (Its leaves are woven one after another, and each makes the cloth a little finer: till the last.)
        if (owes.some((it) => /leaf/.test(it.kind))) left.push('leaves');
        return left.join(', ');
      }
      if (!(await settled(now))) left.push('the camera');
      if (part !== 'under' && o !== null && (o.waits || (o.k > 0 && owes.length > 0))) left.push('the web outside');
      if (await inGalaxy()) {
        if (owes.length > 0) left.push(`helpers: ${owes.map((it) => it.kind).join(' + ')}`);
        if (land !== null && land.old < 3000 && land.waiting > 0) left.push('squares of land');
        // (The world of the hour: its land comes over today's from high up, and only once the card has drawn all of the ball.)
        if (hour !== null && hour.followed && !hour.dead && hour.high && sky?.size > 40 && hour.share < 1) left.push('the land of the hour');
      } else if (!(o !== null && o.k > 0)) {
        if (under !== null && !under.failed && (under.first || under.asked || under.came > 0)) left.push('the web under the map');
        if (under !== null && under.comes) left.push('its strands coming in');
        if (under !== null && under.cloth) left.push('its cloth');
        if (under !== null && under.lacks) left.push('threads the page says are lacking');
        // (The way to one galaxy makes a whole row of pictures ahead, from 16 million light-years down, some minutes long here. For this place: the two about where one is, of the better row; the rest is for elsewhere.)
        if (toward !== null && toward.fresh && 2e9 / map.z < 2e7) {
          const wide = 2000 / map.z, [, row, list] = /row (\d): ([\d. ]*)/.exec(toward.says) ?? [, '2', ''], there = list.trim().split(' ').filter(Boolean).map(Number);
          const has = (from, to) => there.some((v) => v >= from && v <= to);
          const enough = row === '2' && (wide >= 16 ? has(15, 17) : has(wide * 0.98, wide * 1.45) && (wide < 0.15 || has(wide / 1.45, wide * 1.02)));
          if (toward.comes || (!toward.done && !enough)) left.push('the way to one galaxy');
        }
      }
      return left.join(', ');
    };
    /** How much of the picture changes in half a second (cells of a hundred), and the first of the two. */
    const twice = async () => {
      const px = await grab();
      await sleep(500);
      const later = await grab();
      let n = 0;
      for (let i = 0; i < px.length; i += 4) if (Math.abs(px[i] - later[i]) > 8 || Math.abs(px[i + 1] - later[i + 1]) > 8 || Math.abs(px[i + 2] - later[i + 2]) > 8) n += 1;
      return { px, moves: Number(((100 * n) / (W * H)).toFixed(1)) };
    };
    /** Till nothing is left to make through a dozen of its steps on end; 60 s at the most. What was still missing: LATE. */
    const made = async (most = 60_000) => {
      const from = Date.now();
      let since = null, left = '';
      while (Date.now() - from < most) {
        const now = await look();
        left = await makes(now);
        if (left !== '') since = null; else since ??= now.ticks;
        if (since !== null && now.ticks - since >= 12) {
          // (Outside a galaxy nothing moves by itself while the clock stands: a picture that still changes isn't finished, whatever is said. In a galaxy worlds and suns go their way.)
          const seen = await twice();
          if ((await inGalaxy()) || seen.moves <= 0.5) return { waited: Date.now() - from, late: '', seen }; // (and that very picture is the still)
          left = 'the picture still changes';
          since = null;
        }
        await sleep(200);
      }
      return { waited: Date.now() - from, late: left || 'steps' };
    };
    const still = async (leg) => {
      if ((await page.evaluate(() => document.documentElement.getAttribute('data-site-hidden'))) !== 'on') { await hide(); await sleep(300); }
      const { waited, late, seen } = await made(stills.length === 0 ? 240_000 : 60_000); // (the first one: the page is still starting)
      const now = await look(), [stretch, far] = await where(now), { px, moves } = seen ?? (await twice()), file = `${part}-${String(stills.length).padStart(3, '0')}.webp`;
      await sharp(px, { raw: { width: W, height: H, channels: 4 } }).webp({ lossless: true }).toFile(path.join(out, file));
      // (The page's memory, the largest tab on this machine, at every still since ride 4: one ride at a time, or it is another's.)
      const mb = Math.max(0, ...execFileSync('ps', ['-eo', 'rss,args'], { encoding: 'utf8', maxBuffer: 1e8 }).split('\n').filter((l) => l.includes('--type=renderer')).map((l) => Math.round(parseInt(l, 10) / 1000)));
      stills.push({ file, part, mb, minute: Number((await minuteNow()).toFixed(4)), leg, roll, stretch, far, cut, late, waited, moves, now: { ...now, sky: now.sky && { ...now.sky, tick: undefined, xs: undefined, ys: undefined } } });
      cut = '';
      log(`${file} roll ${roll} ${stretch} | ${far} | ${(waited / 1000).toFixed(1)} s${late ? ` LATE: ${late}` : ''} | moves ${stills.at(-1).moves}`);
      save();
      if (Date.now() - started > LIMIT) throw new Over(`stopped at its time, ${LIMIT / 60000} minutes, at "${stretch}", ${far}`);
    };
    /** At rest: what the sky's own camera says of itself, `most` ms at the longest; then two pictures more. */
    const until = async (rests, most) => { const from = Date.now(); while (Date.now() - from < most) { if (await rests(await look())) return true; await sleep(120); } log('  (still moving after', most, 'ms)'); return false; };
    const settled = async ({ map, sky, web, out: o }) => {
      if (part === 'in') return web !== null && web.view !== 'wait' && web.going === 0;
      if (part !== 'under' && o !== null && (o.k > 0 || o.to > 0)) return !o.waits && Math.abs(o.to - o.k) < 0.003 || (o.k >= o.far * 0.999);
      if (!(await inGalaxy())) return Math.abs(Math.log(map.z / map.to)) < 0.01;
      const v = sky?.visit;
      if (v === null || v === undefined) return true;
      if (sky.ground !== null) return Math.abs(sky.ground.lh - sky.ground.aim) < 0.02;
      return Math.abs(Math.log(v.shown / v.zoom)) < 0.02 && v.arrive >= 1;
    };
    // (The second of the hour passes at its true pace after a roll, and then the clock stands. Given in one jump the page took it for a hurrying hour, began the next moment's web too early, and while that waited for its minute nothing finer was made.)
    // (`way.near`, ride 6: a day of the world of the hour is 18 seconds long. From where one follows it on a roll takes `near.step` of a second, or it would be noon at one still and night at the next; and at the first such roll the clock goes on, at its true pace, till the next of `near.mornings`.)
    const passes = async (ms) => { for (const one of [page, thread]) await one.evaluate((ms) => { const from = self.__at, since = performance.now(); Object.defineProperty(self, '__at', { configurable: true, get: () => from + Math.min(ms, performance.now() - since) }); }, ms); };
    const minuteNow = async () => ((await page.evaluate(() => self.__at)) - Date.UTC(2026, 11, 5)) / 60_000 - way.cycle * way.minutes;
    let followed = false;
    const morning = async () => { const now = await minuteNow(), next = way.near.mornings.find((m) => m > now); if (next === undefined) { log('no morning left', now); return; } log(`followed at minute ${now.toFixed(3)}; its landing has the morning at ${next}`); await passes((next - now) * 60_000); await sleep((next - now) * 60_000 + 500); };
    const wheel = async (sense, longest = 6000) => { const v = way.near === undefined ? null : (await look()).sky?.visit, near = v != null && v.system === way.went.sun && v.planet === way.went.world; if (near && !followed) { followed = true; await morning(); } await page.mouse.wheel(0, sense === 'in' ? -100 : 100); roll += 1; await passes((near ? way.near.step : way.step) * 1000); await sleep(250); await until(settled, longest); await sleep(200); };
    const point = async (at) => { if (at && Number.isFinite(at.x) && Number.isFinite(at.y) && (at.ahead === undefined || at.ahead > 0) && at.x > 3 && at.x < W - 3 && at.y > 3 && at.y < H - 3) { await page.mouse.move(at.x * CELL + 2, at.y * CELL + 2); return true; } return false; };
    await page.mouse.move((W / 2) * CELL, (H / 2) * CELL);
    const outside = ({ out: o }) => o !== null && (o.k > 0 || o.to > 0), whole = ({ out: o }) => o !== null && o.k >= o.far * 0.995;
    const toTheWhole = async () => {
      const { waited, late } = await made(180_000);
      log(`ready after ${(waited / 1000).toFixed(0)} s ${late}`);
      for (let n = 0; n < 40 && !whole(await look()); n += 1) { await wheel('out', 20_000); await made(outside(await look()) ? 60_000 : 20_000); }
      if (!whole(await look())) throw new Error('never came to the whole in the dark');
    };

    if (part === 'in') {
      if (!(await until(({ web }) => web !== null && web.view !== 'wait' && web.view !== 'rest', 180_000))) throw new Error(`the web never came: ${JSON.stringify((await look()).web)}`);
      const choose = process.argv.includes('--choose-web');
      if (way.web !== undefined) await inside((aim) => { self.__aim = aim; }, way.web.aim);
      else if (!choose) throw new Error('way.json has no place in the web yet: --choose-web');
      await still('in');
      // (At every roll the pointer is on the one fixed place, wherever that is in the picture now.)
      for (let n = 0, same = 0; n < most && same < 3; n += 1) { const { web: was } = await look(); await point(was.aim); await wheel('in', 20_000); await still('in'); same = (await look()).web.size > was.size * 0.97 ? same + 1 : 0; }
      if (choose) {
        await inside(() => { self.__aim ??= [0, 0, 0]; });
        await sleep(1500);
        way.web = { aim: (await look()).web.aim.steered.map((v) => Number(v.toFixed(7))) };
        fs.writeFileSync(WAY, JSON.stringify(way, null, 2) + '\n');
        log('the place in the web:', JSON.stringify(way.web));
      }
      why = 'as deep as the web goes';
    } else if (part === 'top') {
      await until(({ map }) => map !== null && map.tick > 90, 60_000);
      const { map } = await look();
      if (map.u !== way.went.u || map.n !== way.went.n) throw new Error(`another universe: ${map.u} ${map.n}`);
      await inside((i) => { self.__want = i; }, way.went.galaxy);
      await toTheWhole();
      roll = 0;
      await still('down');
      // (Outside the pointer is in the middle; on the map it is on the one galaxy, by its place there.)
      let inIt = 0;
      for (let n = 0; n < Math.min(most, 140) && inIt < 3; n += 1) { const now = await look(); if (!outside(now) && !(await inGalaxy())) await point(now.map); else await page.mouse.move((W / 2) * CELL, (H / 2) * CELL); await wheel('in', 15_000); await still('down'); if (await inGalaxy()) inIt += 1; }
      if (inIt === 0) throw new Error('the wheel never came to the galaxy');
      log('at the end of the way down');
      for (let n = 0; n < 160; n += 1) { await wheel('out', 15_000); await still('out'); if (whole(await look())) break; }
      why = 'out at the whole in the dark again';
    } else if (part === 'out') {
      await until(({ map }) => map !== null && map.tick > 90, 60_000);
      for (let n = 0; n < 6 && !((await look()).out?.to > 0); n += 1) { await wheel('out', 20_000); await sleep(2500); }
      if (!((await look()).out?.to > 0)) throw new Error('never went past the map');
      await until(({ out: o }) => !o.waits, 120_000);
      for (let n = 0; n < 30; n += 1) { const { out: o } = await look(); if (o.k >= o.far * 0.995) break; await wheel('out', 9000); }
      roll = 0;
      await still('in');
      for (let n = 0; n < Math.min(most, 40); n += 1) { await wheel('in', 9000); await still('in'); if ((await look()).out.k <= 0 && (await look()).out.to <= 0) break; }
      why = 'back at the map';
    } else {
      await until(({ map }) => map !== null && map.tick > 60, 40_000);
      if (way.went === null) {
        await inside(() => { self.__askDots = true; });
        await until(() => inside(() => self.__dots !== undefined), 20_000);
        const { wants } = way, dots = await inside(() => self.__dots), f = way.minute / 60;
        const could = wants.seed !== undefined ? dots.filter((d) => d.seed === wants.seed) : dots.filter((d) => d.kind === wants.kind && wants.stage.includes(d.stage) && d.swallow > f + 0.12 && d.x > 60 && d.x < W - 60 && d.y > 40 && d.y < H - 40).sort((a, b) => Math.hypot(a.x - W / 2, a.y - H / 2) - Math.hypot(b.x - W / 2, b.y - H / 2));
        log(`galaxies: ${dots.length}, ${could.length} would do`, JSON.stringify(could[0]));
        if (could.length === 0) throw new Error('no such galaxy');
        way.went = { u: (await look()).map.u, n: (await look()).map.n, galaxy: could[Number(arg('--galaxy', 0))].i, ...wants.its };
        if (wants.its !== undefined) fs.writeFileSync(WAY, JSON.stringify(way, null, 2) + '\n');
      } else { const { map } = await look(); if (map.u !== way.went.u || map.n !== way.went.n) throw new Error(`another universe: ${map.u} ${map.n}`); }
      await inside((i) => { self.__want = i; }, way.went.galaxy);
      await sleep(400);
      if (part === 'all' && !process.argv.includes('--from-map')) { await toTheWhole(); roll = 0; }
      if (part !== 'stretch') await still('down');
      let rolled = 0;
      for (; rolled < Math.min(most, 140) && !(await inGalaxy()); rolled += 1) { const now = await look(); if (outside(now)) await page.mouse.move((W / 2) * CELL, (H / 2) * CELL); else await point(now.map); await wheel('in', 15_000); if (part !== 'stretch') await still('down'); else await made(6000); }
      // (`--most 21 --stand 120`: one stands there so many seconds, the hour running at its true pace, and every ten what the web says of itself is written down: stand.json. FEEDBACK.md, 26 December, 00:25Z.)
      const stand = Number(arg('--stand', 0));
      if (stand > 0 && !(await inGalaxy())) {
        const told = [];
        await passes(stand * 1000);
        for (let t = 0; t <= stand; t += 10) { const { map, under, toward, helpers } = await look(), why = !WHY ? undefined : await inside(() => ({ next: self.__whyNext, hand: self.__whyHand, live: self.__whyLive })); if (WHY) log(`why ${t} s`, JSON.stringify(why)); told.push({ t, why, minute: await minuteNow(), wide: 2000 / map.z, under, toward, helpers }); fs.writeFileSync(path.join(out, 'stand.json'), JSON.stringify(told, null, 1)); log(`stands ${t} s`, JSON.stringify({ under, toward: toward?.says, helpers: helpers.map(({ kind, sent, got, owed, quiet }) => [kind.split(',').at(-1), sent, got, owed, quiet].join(' ')) })); if (t % 60 === 0) await still('down'); await sleep(10_000); }
      }
      if (!(await inGalaxy())) throw new Error(rolled >= most ? 'as many rolls as asked' : 'the wheel never went in');
      await sleep(1500);
      await still('down');
      if (way.went.sun === undefined) {
        await inside(() => { self.__askSuns = true; });
        await until(() => inside(() => self.__suns !== undefined), 20_000);
        const suns = await inside(() => self.__suns), { wants } = way;
        const list = suns.filter((s) => !s.gone && s.alone && s.state === 'shining' && s.ahead > 0 && s.x > 30 && s.x < W - 30 && s.y > 15 && s.y < H - 15 && s.worlds.some((w) => wants.worlds.includes(w))).sort((a, b) => Math.hypot(a.x - W / 2, a.y - H / 2) - Math.hypot(b.x - W / 2, b.y - H / 2));
        log(`suns ${suns.length}, shining ${suns.filter((s) => s.state === 'shining').length}, would do ${list.length}`, JSON.stringify(list[0]));
        if (list.length === 0) throw new Error('no such sun: another --galaxy');
        const s = list[0];
        Object.assign(way.went, { sun: s.k, sunName: s.name, world: s.worlds.findIndex((w) => wants.worlds.includes(w)), landing: "the land's own prepared one (public/land/)" });
        fs.writeFileSync(WAY, JSON.stringify(way, null, 2) + '\n');
      }
      const { sun, world } = way.went;
      await inside(([k, p]) => { self.__wantSun = k; self.__wantWorld = p; }, [sun, world]);
      await sleep(300);
      let same = 0, was = null, opened = false;
      for (let n = 0; n < most && same < 4; n += 1) {
        const { sky } = await look(), v = sky?.visit;
        // Where the pointer is: on the sun till one is in its system, then on its world; followed, it is let be.
        if (!opened) { if (v === null || v === undefined || v.system !== sun || v.shown > 3) await point(sky?.sun); else if (v.planet !== world) await point(sky?.world); else await page.mouse.move((W / 2) * CELL, (H / 2) * CELL); }
        await wheel('in', opened ? 15_000 : 7000);
        let now = await look();
        if (now.sent && !opened) {
          if (!now.opened) await still('down'); // (this ground, before the land's own is there; sometimes it is there already)
          const ok = await until((l) => l.opened, 90_000);
          opened = true;
          cut = 'CUT';
          if (!ok) log('the land never opened');
          log('the land:', await page.evaluate(() => [...document.querySelectorAll('p')].map((p) => p.textContent).find((t) => /GROUND/.test(t)) ?? 'no word'));
        }
        await still('down');
        now = await look();
        const a = now.sky?.away ?? now.sky?.visit?.shown;
        same = was !== null && a > was * 0.9999999 ? same + 1 : 0;
        was = a;
        if (part === 'stretch' && now.sky?.visit?.system === sun && now.sky.visit.shown < 3) break;
      }
      log('at the end of the way down');
      let shownWas = true;
      if (part === 'stretch') why = 'at its sun';
      for (let n = 1; n < 260 && part !== 'stretch'; n += 1) {
        await wheel('out', 7000);
        const now = await look(), galaxy = await inGalaxy();
        const land = now.sky?.away !== null && galaxy;
        if (shownWas && !land && opened) cut = 'CUT';
        if (n % 3 === 0 || cut !== '') await still('out');
        shownWas = land;
        if (part === 'all' ? whole(now) : !galaxy && now.map.to < 1.01) break;
      }
      if (part !== 'stretch') await still('out');
      if (part !== 'stretch') why = part === 'all' ? 'out at the whole in the dark again' : 'out at the whole map again';
    }
  } catch (e) { why = e.message.split('\n')[0]; if (!(e instanceof Over)) errors.push(`the ride: ${e.stack.slice(0, 500)}`); }
  const failed = await Promise.race([browser?.contexts()[0]?.pages()[0]?.evaluate(() => window.__failed ?? null).catch(() => null), sleep(4000)]);
  if (failed) errors.push(`the sky's thread failed: ${failed}`);
  over();
  await Promise.race([browser?.close(), sleep(5000)]);
  site.kill();
  save();
  log(`${stills.length} stills; ${why}; ${errors.length} errors`);
  for (const e of [...new Set(errors)].slice(0, 6)) log('  ', e.slice(0, 300));
  process.exit(0);
}
module.exports = { COPY, NEXT, env, WAY, SEARCH };
if (require.main === module) { if (process.argv.includes('--build')) build(); else ride(arg('--part', 'in')); }
