// Push 3b: the stage veil wired into dive.ts (veil.ts): marked due at the dive and each time the stage is read again (the
// cosmos brought to now first), painted by the next frame in its own inks, mixed over the galaxy's picture after STARFIELDPLUS
// draws it, faded out by SYSTEM scale.
const fs = require('node:fs');
const path = require('node:path');
const file = path.join(__dirname, '..', '..', 'app/lib/backdrops/cyclical/dive.ts');
const raw = fs.readFileSync(file, 'utf8');
const crlf = raw.includes('\r\n');
let s = raw.replace(/\r\n/g, '\n');
const swap = (from, to) => {
  const parts = s.split(from);
  if (parts.length !== 2) throw new Error(`expected 1 of: ${from.slice(0, 90)} (found ${parts.length - 1})`);
  s = parts.join(to);
};

swap("import { cyclicalEngine, dotUnder, minutesOf, momentOf, ZOOM, type CyclicalState } from './sim';\n", "import { cyclicalEngine, dotUnder, minutesOf, momentOf, ZOOM, type CyclicalState } from './sim';\nimport { BAYER, mixVeil, veilFade, veilOf } from './veil';\n");

swap(
  ` *   a galaxy nothing is ever frozen, POINT B included; only the cosmos's web stands still there.
 */`,
  ` *   a galaxy nothing is ever frozen, POINT B included; only the cosmos's web stands still there.
 * - Push 3b (the stages too faint at the landing distance, coordinator-1206): the layer widened (young brighter than the
 *   reader's own, spent ash in SKY colours), and for an unlit or swallowed dot the STAGE VEIL (\`veil.ts\`): the cosmos's own
 *   picture round the dot (its web; the hole that took it) mixed over the galaxy's, fading out as you roll in to a system.
 */`,
);

swap(
  `  /** The galaxy's phase (push 3); null before a dive, and for a galaxy put in by hand (the checks): then the knobs as they are. */
  phase?: GalaxyPhase | null;
};`,
  `  /** The galaxy's phase (push 3); null before a dive, and for a galaxy put in by hand (the checks): then the knobs as they are. */
  phase?: GalaxyPhase | null;
  /** The stage veil's picture (push 3b, \`veil.ts\`): the cosmos as it stands round the dot; null when the stage has no veil. */
  veil?: Uint32Array | null;
  /** The veil is to be painted again by the next frame (in that frame's inks). */
  veilDue?: boolean;
};`,
);

swap(
  `/** The dot's stage read again; the galaxy aged again (R3) when its age has moved far enough or its stage changed. */
function rephase(state: OmegaState, values: Values): void {`,
  `/** The stage of the galaxy in view, when it has a veil (unlit, swallowed) and is not home; null otherwise. */
function veiled(state: OmegaState): string | null {
  const phase = state.phase;
  if (phase === null || phase === undefined || state.seed === HOME_SEED) return null;
  return veilOf(phase.place.stage) > 0 ? phase.place.stage : null;
}

/** The veil's picture painted: the cosmos drawn as it stands (its camera where the dive left it, on the dot); none if no veil. */
function paintVeil(state: OmegaState, values: Values, palette: Palette, env: EngineEnv): void {
  if (veiled(state) === null) {
    state.veil = null;
    return;
  }
  const size = env.w * env.h;
  if (state.veil === null || state.veil === undefined || state.veil.length !== size) state.veil = new Uint32Array(size);
  state.veil.fill(0);
  cyclicalEngine.render(state.cosmos, values, state.veil, palette, env);
}

/**
 * How much of the veil is in the picture now (0 to 1): the stage's share, faded by the zoom (whole at the PULL-BACK's far end
 * and in the open sky, none from SYSTEM scale in: \`veilFade\`), none at home, on a planet, or for a stage with no veil.
 */
export function veilShare(state: OmegaState, values: Values): number {
  const stage = veiled(state);
  const galaxy = state.galaxy;
  if (stage === null || galaxy === null || state.rung === 'cosmos') return 0;
  const visit = galaxy.visit;
  if (visit !== null && visit.planet >= 0) return 0;
  const fade = visit === null ? 1 : veilFade(visit.zoom, zoomMost(galaxy, visit, galaxyValues(state, values)), SYSTEM_TO);
  return veilOf(stage) * fade;
}

/** The dot's stage read again; the galaxy aged again (R3) when its age has moved far enough or its stage changed. */
function rephase(state: OmegaState, values: Values, env: EngineEnv): void {`,
);

swap(
  `  if (moved || phase.place.stage !== before) {
    phase.age = age;
    ageStars(galaxy, age);
  }
}`,
  `  if (moved || phase.place.stage !== before) {
    phase.age = age;
    ageStars(galaxy, age);
  }
  // The veil's cosmos brought to now (it is not stepped while out of sight) and painted again by the next frame.
  if (veiled(state) !== null) cyclicalEngine.step(state.cosmos, values, env);
  state.veilDue = true;
}`,
);

swap(
  `/** The 4x4 ordered dither's thresholds (0 to 15), for the hand-over's mix. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

`,
  '',
);

swap(
  `  state.rung = 'in';
  state.fade = 0;
  // Motion off:`,
  `  state.rung = 'in';
  state.fade = 0;
  state.veil = null;
  state.veilDue = true;
  // Motion off:`,
);

swap("        rephase(state, values);\n", "        rephase(state, values, env);\n");

swap(
  `  if (state.rung === 'galaxy') {
    starfieldplusEngine.render(galaxy, galaxyValues(state, values), pixels, palette, env);
    return;
  }`,
  `  if (state.veilDue === true) {
    state.veilDue = false;
    paintVeil(state, values, palette, env);
  }
  if (state.rung === 'galaxy') {
    starfieldplusEngine.render(galaxy, galaxyValues(state, values), pixels, palette, env);
    if (state.veil !== null && state.veil !== undefined) mixVeil(pixels, state.veil, veilShare(state, values), env.w);
    return;
  }`,
);

swap(
  `  starfieldplusEngine.render(galaxy, galaxyValues(state, values), pixels, palette, env);
  // Row by row,`,
  `  starfieldplusEngine.render(galaxy, galaxyValues(state, values), pixels, palette, env);
  if (state.veil !== null && state.veil !== undefined) mixVeil(pixels, state.veil, veilShare(state, values), env.w);
  // Row by row,`,
);

fs.writeFileSync(file, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log('edit-3b-2: ok');
