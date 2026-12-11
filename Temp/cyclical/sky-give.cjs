// DIVE part 4: the sky gives way to the web's own picture round the galaxy (drawAround): the same galaxies, never twice.
const fs = require('fs');
const f = 'app/lib/backdrops/cyclical/dive.ts';
let s = fs.readFileSync(f, 'utf8');
const crlf = s.includes('\r\n');
s = s.replace(/\r\n/g, '\n');
const go = (a, b) => { if (s.split(a).length !== 2) throw new Error('not once: ' + a.slice(0, 70)); s = s.replace(a, () => b); };
go('  farSky.list = state.sky ?? null;\n', '  farSky.list = skyShown(state);\n');
go(`function drawAround(state: OmegaState, values: Values, pixels: Uint32Array, palette: Palette, env: EngineEnv): void {
  const { galaxy, cosmos } = state;
  if (galaxy === null || galaxy.visit === null || galaxy.portrait === null || galaxy.outer.p <= AROUND.from || !dotHeld(state)) return;
  const u = Math.min(1, (galaxy.outer.p - AROUND.from) / (AROUND.full - AROUND.from));
  const light = u * u * (3 - 2 * u);
  const at = middleCell(galaxy);`, `/** How much of the web's own picture is drawn round the galaxy (0: none, 1: all of it). */
function aroundLight(state: OmegaState): number {
  const { galaxy } = state;
  if (galaxy === null || galaxy.visit === null || galaxy.portrait === null || galaxy.outer.p <= AROUND.from || !dotHeld(state)) return 0;
  const u = Math.min(1, (galaxy.outer.p - AROUND.from) / (AROUND.full - AROUND.from));
  return u * u * (3 - 2 * u);
}

/** The sky as drawn now: it gives way to the web's own picture round the galaxy (the same galaxies: never both at once). */
let skyFaded: { from: SkyGalaxy[] | null; step: number; list: SkyGalaxy[] } = { from: null, step: -1, list: [] };
function skyShown(state: OmegaState): SkyGalaxy[] | null {
  const sky = state.sky ?? null;
  if (sky === null) return null;
  const light = aroundLight(state);
  if (light <= 0) return sky;
  if (light >= 1) return [];
  const step = Math.round((1 - light) * 16);
  if (skyFaded.from !== sky || skyFaded.step !== step) {
    const black = pixel(0, 0, 0);
    skyFaded = { from: sky, step, list: sky.map((g) => ({ ...g, ink: mix(black, g.ink, step / 16) })) };
  }
  return skyFaded.list;
}

function drawAround(state: OmegaState, values: Values, pixels: Uint32Array, palette: Palette, env: EngineEnv): void {
  const { galaxy, cosmos } = state;
  const light = aroundLight(state);
  if (galaxy === null || light <= 0) return;
  const at = middleCell(galaxy);`);
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log('ok');
