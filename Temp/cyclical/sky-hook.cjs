// DIVE part 4's hook: the web's galaxies are the sky inside the galaxy entered (websky.ts), made at the hand-over.
const fs = require('fs');
const edit = (f, pairs) => {
  let s = fs.readFileSync(f, 'utf8');
  const crlf = s.includes('\r\n');
  s = s.replace(/\r\n/g, '\n');
  for (const [a, b] of pairs) {
    if (s.split(a).length !== 2) throw new Error(`${f}: not once: ${a.slice(0, 80)}`);
    s = s.replace(a, () => b);
  }
  fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
};

edit('app/lib/backdrops/cyclical/sim.ts', [
  ['/** How long dot `i`\'s oval is drawn at `zoom`, against the web\'s deepest. */', `/** Dot \`i\`'s ink on the web now (DIVE part 4: its colour in the sky inside a galaxy). */
export const webInkOf = (state: CyclicalState, i: number): number => inkOf(state, i, null);

/** How many cells from its middle the web draws dot \`i\`'s oval at \`zoom\` (its long half). */
export const webHalfOf = (state: CyclicalState, i: number, zoom: number): number => {
  const z = Math.min(zoom, ZOOM.most);
  return smudgeRadius(z, traitsOf(state.cycle)[i]) * longOf(z) * (zoom > ZOOM.most ? zoom / ZOOM.most : 1);
};

/** How long dot \`i\`'s oval is drawn at \`zoom\`, against the web's deepest. */`],
]);

edit('app/lib/backdrops/cyclical/dive.ts', [
  ["import { bandStars } from '../starfieldplus/galaxy';", "import { bandStars, farSky } from '../starfieldplus/galaxy';"],
  ["import { refocus } from './lift';", "import { heightOf, liftsOf, refocus } from './lift';"],
  ["seenZoom, sizeAt, ZOOM, zoomPast, type CyclicalState } from './sim';", "seenZoom, sizeAt, webHalfOf, webInkOf, ZOOM, zoomPast, type CyclicalState } from './sim';\nimport { skyOf, WEBSKY, type SkyGalaxy } from './websky';"],
  ['  stand?: Stand | null;', `  stand?: Stand | null;
  /** DIVE part 4: the web's galaxies round the one entered, as its sky (made at the hand-over; none: STARFIELDPLUS's painted nine). */
  sky?: SkyGalaxy[] | null;`],
  // The hand-over: the web as it stands and the galaxy's camera at its far end, one frame.
  [`    if (state.fade > DIVE.unseen && (stand === null || stand.ready >= STAND.ease || state.cosmos.root.cam.z > ZOOM.most * 1.5)) {
      state.rung = 'galaxy';`, `    if (state.fade > DIVE.unseen && (stand === null || stand.ready >= STAND.ease || state.cosmos.root.cam.z > ZOOM.most * 1.5)) {
      state.sky = skyNow(state, env);
      state.rung = 'galaxy';`],
  // Drawn only in this galaxy's own picture.
  ['  starfieldplusEngine.render(galaxy, gv, pixels, palette, env);\n  drawAround(state, values, pixels, palette, env);', `  farSky.list = state.sky ?? null;
  try {
    starfieldplusEngine.render(galaxy, gv, pixels, palette, env);
  } finally {
    farSky.list = null;
  }
  drawAround(state, values, pixels, palette, env);`],
  // Gone with the galaxy.
  ['function leave(state: OmegaState): void {\n  state.rung = \'cosmos\';', `function leave(state: OmegaState): void {
  state.rung = 'cosmos';
  state.sky = null;`],
  ['/** Dot `dot`\'s galaxy made, to be drawn on the web from its own sky:', `/**
 * DIVE part 4: the sky of the galaxy being entered, from the web as it is now and the galaxy's camera as it is now (the far end's,
 * at the hand-over). Null when there is no galaxy or dot (put back from a save: STARFIELDPLUS's own nine are drawn).
 */
function skyNow(state: OmegaState, env: EngineEnv): SkyGalaxy[] | null {
  const { cosmos, galaxy, dot } = state;
  if (galaxy === null || dot < 0) return null;
  const cam = cosmos.root.cam;
  const web = { w: env.w, h: env.h, x: cam.x, y: cam.y, height: heightOf(cam.z, cam.lift ?? liftsOf(cosmos.cycle).lift[dot] ?? 0) };
  const sky = skyOf(cosmos.cycle, cosmos.rails, dot, web, galaxy.camera, (i) => webInkOf(cosmos, i), (i, zoom) => webHalfOf(cosmos, i, zoom));
  return sky.length === 0 ? null : sky;
}

/** Dot \`dot\`'s galaxy made, to be drawn on the web from its own sky:`],
]);
console.log('ok', WEBSKY_NOTE());
function WEBSKY_NOTE() { return 'sky hook in'; }
