// Push 2b: galaxies.ts sun pick + parens; omega-atlas keyed; dive.ts per-dot seeds.
const fs = require('node:fs');
const p = (f) => 'app/lib/backdrops/cyclical/' + f;
const swap = (file, from, to) => {
  let s = fs.readFileSync(p(file), 'utf8').replace(/\r\n/g, '\n');
  if (!s.includes(from)) throw new Error(file + ': not found: ' + from.slice(0, 60));
  s = s.replace(from, to);
  fs.writeFileSync(p(file), s);
};
swap('galaxies.ts', `  const c = Math.floor((((qx / W) % 1) + 1) % 1 * cols);
  const r = Math.floor((((qy / H) % 1) + 1) % 1 * rows);`, `  const c = Math.floor(((((qx / W) % 1) + 1) % 1) * cols);
  const r = Math.floor(((((qy / H) % 1) + 1) % 1) * rows);`);
swap('galaxies.ts', `export type Galaxy =`, `/**
 * Which of the galaxy's \`shown\` suns dot \`i\` lands at: by where in its patch the dot started (an 8 x 8 grid inside the
 * patch), so this too is the same on every machine, and dots of one patch land round different suns.
 */
export function sunOf(matter: Species, i: number, seed: number, shown: number): number {
  const [cols, rows] = PATCHES;
  const fx = Math.min(7, Math.floor(((((((matter.qx[i] / W) % 1) + 1) % 1) * cols) % 1) * 8));
  const fy = Math.min(7, Math.floor(((((((matter.qy[i] / H) % 1) + 1) % 1) * rows) % 1) * 8));
  return hash(seed, 13, fx, fy) % Math.max(1, shown);
}

export type Galaxy =`);
swap('omega-atlas.ts', ` * is made (STARFIELD's R1: \`newStars(w, h, { atlas })\`), so its own code keeps its finds here. Push 2a has the home galaxy only (key \`home\`); 2b keys each galaxy by its
 * seed. With no IndexedDB (Node) nothing is kept; the checks swap in their own.`, ` * is made (STARFIELD's R1: \`newStars(w, h, { atlas })\`), so its own code keeps its finds here. Each galaxy has its own key:
 * \`home\` for the HOME galaxy (push 2a's), \`g<seed>\` for the rest (push 2b). With no IndexedDB (Node) nothing is kept; the
 * checks swap in their own.`);
swap('omega-atlas.ts', `/** The atlas the dive hands its galaxy: the home galaxy's in this browser, none in Node. Swappable for the checks. */
export const OMEGA_ATLAS: { current: AtlasStore | null } = { current: typeof indexedDB === 'undefined' ? null : omegaStore('home') };`, `/** The atlas the dive hands the galaxy kept under \`key\`: in this browser's OMEGA database, none in Node. Swappable for the checks. */
export const OMEGA_ATLAS: { of: (key: string) => AtlasStore | null } = {
  of: (key) => (typeof indexedDB === 'undefined' ? null : omegaStore(key)),
};`);
// dive.ts
swap('dive.ts', `import { OMEGA_ATLAS } from './omega-atlas';`, `import { enterGalaxy, galaxySeed, HOME_SEED, leaveGalaxy, sunOf } from './galaxies';
import { OMEGA_ATLAS } from './omega-atlas';`);
swap('dive.ts', ` * - Push 2a: every dot dives into the HOME galaxy (THE universe, seed 1998), each dot to one of its suns. Push 2b gives each
 *   dot its own galaxy through STARFIELD's R1 (\`newStars(w, h, { systems })\`).
 * - The atlas: STARFIELDPLUS's own store is never written. The galaxy is made with OMEGA's own store (STARFIELD's R1,
 *   \`newStars(w, h, { atlas })\`: THE universe's systems and holes, its finds kept in \`debaser-cyclical\`).`, ` * - Push 2b: each dot holds a galaxy of its own (\`galaxies.ts\`: its seed from the universe, the cycle and where the dot
 *   started, the same on every machine), made through STARFIELD's R1 (\`newStars(w, h, { systems, holes })\`) and kept loaded,
 *   so diving back is instant. The dot the universe's middle starts in holds the HOME galaxy (THE universe, seed 1998:
 *   STARFIELDPLUS's own, its pictures dot for dot).
 * - The atlas: STARFIELDPLUS's own store is never written. Each galaxy is made with OMEGA's own store under its own key
 *   (STARFIELD's R1, \`newStars(w, h, { atlas })\`: its finds kept in \`debaser-cyclical\`).`);
swap('dive.ts', `  /** The dot dived into (a matter index of the cosmos), -1 before the first dive. */
  dot: number;`, `  /** The dot dived into (a matter index of the cosmos), -1 before the first dive. */
  dot: number;
  /** The galaxy's seed (\`galaxies.ts\`; HOME_SEED for the home galaxy), -1 before the first dive. */
  seed: number;`);
swap('dive.ts', `/** Into the galaxy under \`dot\`: the HOME galaxy, at the far end of the PULL-BACK round the dot's sun. */
export function dive(state: OmegaState, dot: number, values: Values, env: EngineEnv): void {
  const galaxy = newStars(env.w, env.h, { atlas: OMEGA_ATLAS.current });
  // The suns SYSTEMS shows (STARFIELDPLUS draws the first that many).
  const asked = typeof values.systems === 'number' ? values.systems : galaxy.systems.length;
  const shown = Math.max(1, Math.min(galaxy.systems.length, Math.round(asked)));
  goTo(galaxy, dot % shown, values);`, `/** The sky of galaxy \`seed\`: the HOME galaxy as STARFIELDPLUS makes its own, any other from the keep (or made now). */
export function galaxyOf(seed: number, env: EngineEnv): StarState {
  if (seed === HOME_SEED) return newStars(env.w, env.h, { atlas: OMEGA_ATLAS.of('home') });
  const { systems, holes } = enterGalaxy(seed);
  return newStars(env.w, env.h, { systems, holes, atlas: OMEGA_ATLAS.of(\`g\${seed}\`) });
}

/** Into the galaxy under \`dot\`, at the far end of the PULL-BACK round the dot's sun. */
export function dive(state: OmegaState, dot: number, values: Values, env: EngineEnv): void {
  const cosmos = state.cosmos;
  const seed = galaxySeed(cosmos.u, cosmos.n, cosmos.cycle.matter, dot);
  if (state.seed >= 0 && state.seed !== seed) leaveGalaxy(state.seed);
  const galaxy = galaxyOf(seed, env);
  // The suns SYSTEMS shows (STARFIELDPLUS draws the first that many).
  const asked = typeof values.systems === 'number' ? values.systems : galaxy.systems.length;
  const shown = Math.max(1, Math.min(galaxy.systems.length, Math.round(asked)));
  goTo(galaxy, sunOf(cosmos.cycle.matter, dot, seed, shown), values);`);
swap('dive.ts', `  state.galaxy = galaxy;
  state.dot = dot;
  state.rung = 'in';`, `  state.galaxy = galaxy;
  state.dot = dot;
  state.seed = seed;
  state.rung = 'in';`);
swap('dive.ts', `  else if (state.rung === 'out') {
    state.rung = 'cosmos';
    state.galaxy = null;
  }`, `  else if (state.rung === 'out') {
    state.rung = 'cosmos';
    state.galaxy = null;
    // Kept, no longer pinned: the keep may let it go when it needs the room.
    leaveGalaxy(state.seed);
  }`);
swap('dive.ts', `galaxy: null, rung: 'cosmos', fade: 0, dot: -1, odd: false, under: null }),`, `galaxy: null, rung: 'cosmos', fade: 0, dot: -1, seed: -1, odd: false, under: null }),`);
console.log('ok');
