// Push 2b: AUTO's ladder becomes the governor (governor.ts, PORTABLE: GOVERNOR), which climbs back after a quiet spell (D9 b).
const fs = require('node:fs');
const file = 'app/lib/backdrops/cyclical/sim.ts';
let s = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const swap = (from, to) => {
  if (!s.includes(from)) throw new Error('not found: ' + from.slice(0, 70));
  if (s.indexOf(from) !== s.lastIndexOf(from)) throw new Error('twice: ' + from.slice(0, 70));
  s = s.replace(from, to);
};
const firstImport = s.indexOf('import ');
const governorImport = "import { feed, newGovernor, reset, rungOf } from './governor';\n";
s = s.slice(0, firstImport) + governorImport + s.slice(firstImport);
swap(`/**
 * AUTO's ladder (SPEC-starfield-2, "Fallback ladder"): DETAIL AUTO watches its own frame for the first \`window\` ms and then the
 * same again every \`every\` ms; a median over \`over\` ms drops it one step (HIGH, MEDIUM, LOW) and it never climbs back while the
 * page is open (\`level\` lives with the thread, so a new grid keeps it). The 4-pixel grid after LOW is the page's to set and is
 * not done here. \`on\`: the checks turn it off where they pin pictures.
 */`, `/**
 * AUTO's ladder (SPEC-starfield-2, "Fallback ladder"; SPEC-starfield-3 D9 (b), push 2b): DETAIL AUTO watches its own frame in
 * windows of \`window\` ms, back to back (\`governor.ts\`, PORTABLE: GOVERNOR). A window whose median frame is over \`over\` ms
 * drops it one step (HIGH, MEDIUM, LOW); \`every\` ms of calm windows (a median at most 0.6 of \`over\`) climbs it back one, and
 * a climb that fails at once doubles the quiet it waits for next time, so it never flaps. \`level\` lives with the thread, so
 * a new grid keeps it. The 4-pixel grid after LOW is the page's to set and is not done here. \`on\`: the checks turn it off
 * where they pin pictures.
 */`);
swap(`const LADDER: readonly Detail[] = ['high', 'medium', 'low'];
/** The ladder's watch, kept with its level (a sky started again at a new grid does not watch its first five seconds again). */
const WATCH = { samples: [] as number[], from: -1 };
/** AUTO back at HIGH with its first window to come (the checks, between their runs). */
export function resetAuto(): void {
  AUTO.level = 0;
  WATCH.samples = [];
  WATCH.from = -1;
}`, `const LADDER: readonly Detail[] = ['high', 'medium', 'low'];
/** The ladder's watch, kept with its level (a sky started again at a new grid goes on watching where it was). */
const GOVERNOR = newGovernor({ rungs: LADDER.length, budgetMs: AUTO.over, window: AUTO.window, least: AUTO.least, quietMs: AUTO.every });
/** AUTO back at HIGH with its first window to come (the checks, between their runs). */
export function resetAuto(): void {
  reset(GOVERNOR);
  AUTO.level = rungOf(GOVERNOR);
}`);
swap(`/**
 * AUTO's ladder (\`AUTO\`): this frame's time (from its first step to the end of its picture) goes into the window while one is
 * open; when it closes, a median over the bound drops DETAIL one step, and the next window opens a minute later.
 */`, `/**
 * AUTO's ladder (\`AUTO\`): this frame's time (from its first step to the end of its picture) is fed to the governor, which says
 * when DETAIL steps down or back up.
 */`);
swap(`  if (!AUTO.on || values === undefined || values.detail !== 'auto' || from < 0 || AUTO.level >= LADDER.length - 1) return;`, `  if (!AUTO.on || values === undefined || values.detail !== 'auto' || from < 0) return;`);
swap(`  // background's cost, so not counted (else one visit could leave the calm sky stepped down for good).
  if (root.sandbox.on || gliding(root.sandbox.clock, CYCLICAL_CLOCK.now())) return;
  const t = CYCLICAL_CLOCK.perf();
  if (WATCH.from < 0) WATCH.from = t;
  if (t < WATCH.from) return;
  if (t - WATCH.from <= AUTO.window) {
    WATCH.samples.push(t - from);
    return;
  }
  const samples = WATCH.samples.sort((a, b) => a - b);
  if (samples.length >= AUTO.least && samples[samples.length >> 1] > AUTO.over) AUTO.level += 1;
  WATCH.samples = [];
  WATCH.from = t + AUTO.every;
}`, `  // background's cost, so not counted (and the gap they leave starts the governor's window afresh: \`JUMP_MS\`).
  if (root.sandbox.on || gliding(root.sandbox.clock, CYCLICAL_CLOCK.now())) return;
  const t = CYCLICAL_CLOCK.perf();
  const moved = feed(GOVERNOR, t - from, t);
  if (moved !== null) AUTO.level = moved;
}`);
fs.writeFileSync(file, s);
console.log('ok');
