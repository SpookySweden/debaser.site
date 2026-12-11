// The scenes check shown red: each plant breaks one promise in a copy of scenes.ts (the real file is never touched) and
// Temp/check-cyclical-scenes.cjs, pointed at the copy with SCENES_SRC, must fail on it. Unplanted it must be green (run first).
// Run: node Temp/cyclical/mutate-scenes.cjs
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
setTimeout(() => process.exit(3), 10 * 60_000).unref();

const REAL = path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops', 'cyclical', 'scenes.ts');
const CHECK = path.join(__dirname, '..', 'check-cyclical-scenes.cjs');
const source = fs.readFileSync(REAL, 'utf8').replace(/\r\n/g, '\n');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'scenes-plant-'));
const PLANT = path.join(dir, 'scenes.ts');

const PLANTS = [
  { name: 'negative zero is written as plain 0', from: '(_key, value: unknown) => (typeof value === \'number\' && Object.is(value, -0) ? { $n: MINUS_ZERO } : value),', to: '(_key, value: unknown) => value,' },
  { name: 'names are not upper-cased', from: '    .toUpperCase()\n', to: '' },
  { name: 'names may be 32 long', from: 'export const NAME_MAX = 24;', to: 'export const NAME_MAX = 32;' },
  { name: 'a wrong version is accepted', from: 's.v !== SCENE_VERSION', to: 'false' },
  { name: 'a text from another background is accepted', from: 'raw.k !== SCENE_TAG', to: 'false' },
  { name: 'the body cap is off by one', from: 's.bodies.length > MAX_BODIES', to: 's.bodies.length >= MAX_BODIES' },
  { name: 'a __proto__ knob reaches the prototype', from: "      if (key === '__proto__') continue;\n", to: '' },
  { name: 'the default database is STARFIELDPLUS\'s', from: "export const DEFAULT_DB = 'debaser-cyclical-scenes';", to: "export const DEFAULT_DB = 'debaser-starfieldplus';" },
  { name: 'the default database is the atlas\'s (debaser-cyclical)', from: "export const DEFAULT_DB = 'debaser-cyclical-scenes';", to: "export const DEFAULT_DB = 'debaser-cyclical';" },
  { name: 'the row room is 3401', from: 'export const SCENE_ROW_ROOM = 3400;', to: 'export const SCENE_ROW_ROOM = 3401;' },
  { name: 'fitsRow is strict (exactly the room does not fit)', from: 'return sceneBytes(s) <= SCENE_ROW_ROOM;', to: 'return sceneBytes(s) < SCENE_ROW_ROOM;' },
  { name: 'replacing a scene in a full store is refused', from: '!keys.includes(clean.name) && keys.length >= MAX_SCENES', to: 'keys.length >= MAX_SCENES' },
  { name: 'save keeps the name as typed (no replace by cleaned name)', from: 'backend.put(clean.name, text)', to: 'backend.put((scene as Scene).name, text)' },
  { name: 'cleaning a scene writes into the input', from: '    const name = cleanName(s.name);\n', to: '    const name = cleanName(s.name);\n    (s as { name: unknown }).name = name;\n' },
  { name: 'encode uses Math.random', from: '  const c = cleanScene(s);\n  if (c === null)', to: '  const c = Math.random() > 2 ? null : cleanScene(s);\n  if (c === null)' },
  { name: 'save reads the clock', from: 'const clean = cleanScene(scene);', to: 'const clean = cleanScene({ ...scene, savedAt: Date.now() });' },
  { name: 'text over the IndexedDB cap is accepted by decode', from: "typeof text !== 'string' || text.length > MAX_TEXT", to: "typeof text !== 'string'" },
  { name: 'a scene with a non-number galaxy is accepted', from: '    if (s.galaxy !== null && !isNum(s.galaxy)) return null;\n', to: '' },
  { name: 'the list is oldest first', from: 'b.savedAt - a.savedAt ||', to: 'a.savedAt - b.savedAt ||' },
  { name: 'removing nothing reports success', from: '        if ((await backend.get(key)) === undefined) return false;\n', to: '' },
  { name: 'list shows a text kept under another name', from: 'if (s !== null && s.name === key) out.push', to: 'if (s !== null) out.push' },
  { name: 'non-finite numbers are let through as knobs', from: "return Number.isFinite(x) ? x : undefined;", to: 'return x;' },
  { name: 'the sky is left out of the text', from: ', sky: body.sky }', to: ' }' },
  { name: 'a sky that is not plain data is let through', from: '    if (sky === undefined) return null;\n', to: '' },
  { name: 'a body loses its tone and heat', from: ", 'tone', 'heat'] as const", to: '] as const' },
  { name: 'the store may hold unlimited scenes', from: 'export const MAX_SCENES = 50;', to: 'export const MAX_SCENES = 5000;' },
];

function runCheck(src) {
  return spawnSync(process.execPath, [CHECK], { encoding: 'utf8', env: { ...process.env, SCENES_SRC: src } });
}

let bad = 0;
try {
  const base = runCheck(REAL);
  console.log(`${base.status === 0 ? 'green' : 'RED  '}  unplanted: ${(base.stdout + base.stderr).split('\n').find((l) => l.trim()) ?? ''}`);
  if (base.status !== 0) bad += 1;
  for (const p of PLANTS) {
    if (!source.includes(p.from)) {
      console.log(`MISSING ${p.name}: text not in scenes.ts`);
      bad += 1;
      continue;
    }
    fs.writeFileSync(PLANT, source.replace(p.from, () => p.to));
    const run = runCheck(PLANT);
    const why = /AssertionError[^:]*: ([^\n]*)/.exec(run.stderr)?.[1] ?? run.stderr.split('\n').find((l) => l.trim()) ?? '';
    if (run.status === 0) bad += 1;
    console.log(`${run.status === 0 ? 'STILL GREEN' : 'red'}  ${p.name}: ${why.slice(0, 150)}`);
  }
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log(bad === 0 ? `mutate-scenes: unplanted green, all ${PLANTS.length} plants turned the check red` : `mutate-scenes: ${bad} problem(s)`);
process.exit(bad === 0 ? 0 : 1);
