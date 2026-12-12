/**
 * OMEGA GRAND part 4's one hook-up in cyclical/sim.ts (CYCLICAL's to make): `apply(source)` returns sim.ts with it in. The check
 * uses it to test the hooked engine; if sim.ts already imports './deepfield' it is returned as it is.
 */
const IMPORT = "import { COMPANIONS, DEEP, drawAllCompanions, drawDeepField, readWeb, webOf } from './deepfield';\n";

const PLACED = 'const placed = newLifted();';
const PLACED_NEW = 'const placed = newLifted();\n/** The galaxies placed again, far past the edges, for their companions (GRAND part 4). */\nconst farPlaced = newLifted();';

const BEFORE = '  drawMatter(state, pixels, w, h, view, main && state.root.heated ? state.root.heat : null, -1, seen);\n';
const BLOCK = `  // OMEGA GRAND part 4: the far galaxies behind the web and each galaxy's companions (\`deepfield.ts\`), under the galaxies.
  if (view.z > DEEP.from) {
    const web = webOf(cycle);
    const brightest = (i: number) => state.matterLut[Math.round(rails.potential[i] * (POTENTIAL_STEPS - 1)) * BRIGHT_STEPS + BRIGHT_STEPS - 1];
    readWeb(web, \`\${Math.floor(rails.f * 200)}/\${state.matterLut[0]}\`, { n: cycle.matter.n, x: rails.matterX, y: rails.matterY, gone: rails.matterIn, colour: brightest });
    drawDeepField(pixels, w, h, view, web, state.ground);
    // (A galaxy stands nearer or farther than the view: its companions follow its own zoom.)
    if (view.z > COMPANIONS.from / 2) {
      const traits = traitsOf(cycle);
      placeDots(farPlaced, cycle, rails, liftView(w, h, { x: view.cx, y: view.cy, z: view.z, lift: view.lift }, seen), COMPANIONS.margin);
      drawAllCompanions(pixels, w, h, farPlaced, (i, zoom) => smudgeRadius(zoom, traits[i]) * longOf(zoom), brightest, state.ground);
    }
  }
`;

function apply(source) {
  const text = source.replace(/\r\n/g, '\n');
  if (text.includes("from './deepfield'")) return text;
  const once = (s, a, b) => {
    if (s.split(a).length !== 2) throw new Error('the hook-up does not fit sim.ts: ' + a.trim().slice(0, 70));
    return s.replace(a, () => b);
  };
  let out = IMPORT + text;
  out = once(out, PLACED, PLACED_NEW);
  out = once(out, BEFORE, BLOCK + BEFORE);
  return out;
}
module.exports = { apply };
