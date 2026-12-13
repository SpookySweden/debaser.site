// GL1: the place line into the galaxy's readings (dive.ts) and the cosmos hover (sim.ts).
const fs = require('fs');
const edit = (f, pairs) => {
  let s = fs.readFileSync(f, 'utf8');
  const nl = s.includes('\r\n') ? '\r\n' : '\n';
  s = s.replace(/\r\n/g, '\n');
  for (const [a, b] of pairs) {
    if (s.split(a).length !== 2) throw new Error(`${f}: not once: ${a.slice(0, 80)}`);
    s = s.replace(a, b);
  }
  fs.writeFileSync(f, s.replace(/\n/g, nl));
};
const D = 'app/lib/backdrops/cyclical/';
edit(D + 'dive.ts', [
  ["import { quietReadings } from './quiet';\n", "import { quietReadings } from './quiet';\nimport { surroundingsOf, surroundingsReadings } from './surroundings';\n"],
  ["    if (state.seed === HOME_SEED) out.push(...homeReadings(structure.kind, shown, scaleOf(state) === 3 ? galaxy.visit : null));\n  }\n",
   "    if (state.seed === HOME_SEED) out.push(...homeReadings(structure.kind, shown, scaleOf(state) === 3 ? galaxy.visit : null));\n  }\n" +
   "  // GALAXY-LIFE GL1: where this galaxy stands on the web now (`surroundings.ts`, by its patch: the same at every DETAIL).\n" +
   "  if (state.dot >= 0) {\n    const cosmos = state.cosmos;\n    const q = cosmos.cycle.matter;\n" +
   "    out.push(...surroundingsReadings(surroundingsOf(cosmos.cycle, shareNow(cosmos, values), patchIndexOf(q.qx[state.dot], q.qy[state.dot])), UNIVERSE_LY));\n  }\n"],
]);
edit(D + 'sim.ts', [
  ["  const place = PLACE_WORDS[PLACE_IDS[places.place[patch]]];\n  const home = galaxySeed(state.u, state.n, q, dot) === HOME_SEED;\n",
   "  // GALAXY-LIFE GL1: the place with its crowd now (`IN A KNOT OF 31`), and a third line for the nearest galaxy and the pull.\n" +
   "  const here = surroundingsOf(cycle, state.rails.f, patch);\n" +
   "  const place = placeWords(here.gone ? 3 : PLACE_IDS.indexOf(here.place), here.count) ?? PLACE_WORDS[PLACE_IDS[places.place[patch]]];\n" +
   "  const near = nearWords(here.nearest.length > 0 ? here.nearest[0].distance * UNIVERSE_LY : null, here.pull?.strength ?? null, here.pull === null ? null : PULL_FROM.indexOf(here.pull.from));\n" +
   "  const home = galaxySeed(state.u, state.n, q, dot) === HOME_SEED;\n"],
  ["  return `${home ? 'HOME · ' : ''}GALAXY · ${kind} · ${place}${stage} · ${heartLine(state, dot, home)}\\n${second}`;",
   "  return `${home ? 'HOME · ' : ''}GALAXY · ${kind} · ${place}${stage} · ${heartLine(state, dot, home)}\\n${second}${near === null ? '' : `\\n${near}`}`;"],
]);
console.log('ok');
