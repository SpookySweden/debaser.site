// The rivers check shown red: each plant breaks one promise in a copy of rivers.ts (the real file is never touched) and
// Temp/check-terrain-rivers.cjs, pointed at the copy with RIVERS_SRC, must fail on it. Unplanted it must be green (run first).
// A plant is { name, edits: [[from, to], ...] }; every `from` must be in rivers.ts exactly once.
// Run: node Temp/terrain/mutate-rivers.cjs   (through heavy-step: about 10 s a run, 24 runs)
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
setTimeout(() => process.exit(3), 25 * 60_000).unref();

const REAL = path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops', 'starfieldplus', 'terrain', 'rivers.ts');
const CHECK = path.join(__dirname, '..', 'check-terrain-rivers.cjs');
const source = fs.readFileSync(REAL, 'utf8');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rivers-plant-'));
// The plant is passed as RIVERS_SRC: the check reads that text in place of rivers.ts and loads everything else (planet.ts,
// biome.ts...) from the real terrain folder.
const PLANT = path.join(dir, 'rivers.ts');

const FILL = 'net.filled[to] = g > lc ? g : lc;';
const SCALE = "Math.min(WET_MOST, Math.max(w.kind === 'ice' ? WET_ICE : 0, (mean / WET_MEAN) * (mean / WET_MEAN)))";
const RAIN = 'export const rainOf = (wet: number): number => 3 * wet * wet;';
const FADE = 'const seen = Math.max(head * smooth(fp, 2 * fp, width), thin);';
const PLANTS = [
  { name: 'no priority flood (pits stay: a cell fills only to its own ground)', edits: [[FILL, 'net.filled[to] = g;']] },
  { name: 'flow not accumulated downstream', edits: [['if (d >= 0) net.flow[d] += net.flow[c];', 'if (d >= 0) net.flow[d] += 0;']] },
  { name: 'flow goes uphill (the flood takes the highest cell first)', edits: [['return fa < fb || (fa === fb && net.seq[a] < net.seq[b]);', 'return fa > fb || (fa === fb && net.seq[a] < net.seq[b]);']] },
  { name: 'a face edge read from the wrong neighbour (clamped to its own face)', edits: [['const to = cellOf(n, FA[0], ni, nj);', 'void ni;\n        void nj;\n        const to = cellOf(n, face, Math.min(n - 1, Math.max(0, i + DIRS[d * 2])), Math.min(n - 1, Math.max(0, j + DIRS[d * 2 + 1])));']] },
  { name: 'rain ignored (every cell rains the same, no world scale)', edits: [[RAIN, 'export const rainOf = (wet: number): number => (wet >= 0 ? 0.3 : 0.3);'], [SCALE, '1']] },
  { name: "a world's own mean wetness ignored (a desert rains like a temperate world)", edits: [[SCALE, '1']] },
  { name: 'width fixed (does not grow with flow)', edits: [['const width = RIVER_WIDTH * Math.sqrt(f);', 'const width = RIVER_WIDTH * 20;']] },
  { name: 'a lake not flat (its filled level drifts with the order)', edits: [[FILL, 'net.filled[to] = g > lc ? g : lc + 1e-4 * (net.seqN % 5);']] },
  { name: "riverAt's lake level drifts across the lake", edits: [['out.level = best >= 0 ? net.filled[best] : 0;', 'out.level = best >= 0 ? net.filled[best] + 0.01 * au : 0;']] },
  { name: 'every land cell a lake (a lake with no rim)', edits: [['net.filled[c] - h > LAKE_DEPTH ? 1 : 0', 'net.filled[c] - h > -1 ? 1 : 0']] },
  { name: 'no meander (grid-straight channels)', edits: [['export const MEANDER_BEND = 0.12;', 'export const MEANDER_BEND = 0;']] },
  { name: 'no fade by footprint (thin rivers show from orbit)', edits: [[FADE, 'const seen = Math.max(head, thin);']] },
  { name: 'the fade by footprint is a hard step (rivers pop coming down)', edits: [[FADE, 'const seen = Math.max(head * (width > 1.5 * fp ? 1 : 0), thin);']] },
  { name: 'no thin lines close in (the tributaries hidden)', edits: [['const thin = low * smooth(LINE_HALF, LINE_SHOW, f);', 'const thin = 0;']] },
  { name: 'the thin lines a hard step (they pop in coming down)', edits: [['const low = 1 - smooth(LINE_FP * 0.5, LINE_FP, fp);', 'const low = fp < LINE_FP ? 1 : 0;']] },
  { name: 'the thin lines seen from orbit (no footprint limit)', edits: [['const low = 1 - smooth(LINE_FP * 0.5, LINE_FP, fp);', 'const low = 1;']] },
  { name: 'meander octaves pop in (no fade by footprint)', edits: [['const fade = Math.min(1, Math.max(0, 2 * (1 - fp / lambda)));', 'const fade = fp < lambda ? 1 : 0;']] },
  { name: 'Math.random in the rain', edits: [[RAIN, 'export const rainOf = (wet: number): number => 3 * wet * wet * (0.9 + 0.2 * Math.random());']] },
  { name: 'the world is written to (an input mutated)', edits: [['  const active = KINDS_WITH_RIVERS.includes(w.kind);', '  (w as { water: number }).water = w.water;\n  const active = KINDS_WITH_RIVERS.includes(w.kind);']] },
  { name: 'rivers on airless, volcanic and metal worlds too', edits: [["const KINDS_WITH_RIVERS = ['temperate', 'ocean', 'ice', 'desert'];", "const KINDS_WITH_RIVERS = ['temperate', 'ocean', 'ice', 'desert', 'airless', 'volcanic', 'metal'];"]] },
  { name: 'a slice that runs out loses the queue (the sliced bake differs)', edits: [['if ((count & 255) === 0 && now() >= stop) return false;', 'if ((count & 255) === 0 && now() >= stop) {\n        net.heapN = 0;\n        return false;\n      }']] },
  { name: 'a river runs over a lake', edits: [['const dry = 1 - out.lake;', 'const dry = 1;']] },
  { name: 'valleys not carved', edits: [['const cv = depth * (1 - smooth(0, vhw, dist))', 'const cv = 0 * depth * (1 - smooth(0, vhw, dist))']] },
  { name: 'valleys not capped', edits: [['Math.min(CARVE_MAX, CARVE_K * Math.sqrt(f))', '(CARVE_K * 20 * Math.sqrt(f))']] },
  { name: 'roots wrongly high (every cell under 0.5 drains as sea)', edits: [['few ? net.height[c] <= limit : net.height[c] < 0', 'few ? net.height[c] <= limit : net.height[c] < 0.5']] },
  { name: 'riverAt allocates an array per call', edits: [['  out.river = 0;\n  out.flow = 0;', '  (net as unknown as { spare: unknown }).spare = new Float64Array(16);\n  out.river = 0;\n  out.flow = 0;']] },
];

function runCheck(src) {
  return spawnSync(process.execPath, [CHECK], { encoding: 'utf8', env: { ...process.env, RIVERS_SRC: src }, maxBuffer: 1 << 26 });
}

let bad = 0;
try {
  const base = runCheck(REAL);
  console.log(`${base.status === 0 ? 'green' : 'RED  '}  unplanted: ${(base.stdout + base.stderr).trim().split('\n').pop()}`);
  if (base.status !== 0) bad += 1;
  for (const p of PLANTS) {
    let text = source;
    let missing = false;
    for (const [from, to] of p.edits) {
      if (text.split(from).length !== 2) {
        console.log(`MISSING ${p.name}: text not exactly once in rivers.ts: ${from.slice(0, 60)}`);
        missing = true;
        break;
      }
      text = text.split(from).join(to);
    }
    if (missing) {
      bad += 1;
      continue;
    }
    fs.writeFileSync(PLANT, text);
    const run = runCheck(PLANT);
    const why = /(?:AssertionError|Error)[^:]*: ([^\n]*)/.exec(run.stderr)?.[1] ?? run.stderr.split('\n').find((l) => l.trim()) ?? '';
    if (run.status === 0) bad += 1;
    console.log(`${run.status === 0 ? 'STILL GREEN' : 'red'}  ${p.name}: ${why.slice(0, 160)}`);
  }
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log(bad === 0 ? `mutate-rivers: unplanted green, all ${PLANTS.length} plants turned the check red` : `mutate-rivers: ${bad} problem(s)`);
process.exit(bad === 0 ? 0 : 1);
