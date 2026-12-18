const fs = require('fs');
const f = 'app/lib/backdrops/cyclical/tide.ts';
let s = fs.readFileSync(f, 'utf8');
const crlf = s.includes('\r\n');
s = s.replace(/\r\n/g, '\n');
const rep = (a, b) => { if (s.split(a).length !== 2) throw new Error('not once: ' + a.slice(0, 60)); s = s.replace(a, () => b); };
rep(" * `length` (an event's length) is in that time. Moments `f` run 0 to 1 over the event.\n", " * `length` (an event's length) is in that time. Moments `f` run 0 to 1 over the event.\n * Both `fold` and `mean` (the path's own mean disc radius) are REQUIRED arguments of the make: there is no default for either (GALAXY-LIFE 20.8).\n");
rep(" * `b.radius` 0 is a tearing (B is a hole: heavy point B, no disc); `b.mass` 0 is a lone disc; `stars` false gives a disc no test\n * stars. `length` is the event's length in the discs' own time; `fold` the moment the make stops (the end of the last pass's stage,\n * `swingPath(...).moments.fold`; 1 makes the whole event). It asks `path` for no moment past `fold`.\n */",
    " * `b.radius` 0 is a tearing (B is a hole: heavy point B, no disc); `b.mass` 0 is a lone disc; `stars` false gives a disc no test\n * stars. `length` is the event's length in the discs' own time; `fold` the moment the make stops (the end of the last pass's stage,\n * `swingPath(...).moments.fold`; 1 makes the whole event); `mean` the mean disc radius the PATH was built with (`swingPath(...).mean`:\n * the key plan's measure of \"apart\", never worked out from these discs, so a hole has no say). Both are required, with no default.\n * It asks `path` for no moment past `fold`.\n */");
rep("  riders: readonly TideRider[] = [],\n  fold: number = 1,\n): Generator<number, Tide, void> {\n  const meanR = ((a.radius || b.radius) + (b.radius || a.radius)) / 2; // a hole (radius 0) takes its partner's, as the softening does\n",
    "  riders: readonly TideRider[],\n  fold: number,\n  mean: number,\n): Generator<number, Tide, void> {\n");
rep("planKeys(sepOf, fold, meanR)", "planKeys(sepOf, fold, mean)");
rep("export function runTide(a: TideDisc, b: TideDisc, path: TidePath, length: number, riders: readonly TideRider[] = [], fold: number = 1): Tide {\n  const it = makeTide(a, b, path, length, 1e9, riders, fold);",
    "export function runTide(a: TideDisc, b: TideDisc, path: TidePath, length: number, riders: readonly TideRider[], fold: number, mean: number): Tide {\n  const it = makeTide(a, b, path, length, 1e9, riders, fold, mean);");
rep("  /** The moments the path was built on,", "  /** The mean disc radius the path was built with, (a.radius + b.radius) / 2: hand it to the make beside `fold`. */\n  mean: number;\n  /** The moments the path was built on,");
rep("  return { path, length: T, moments:", "  return { path, length: T, mean, moments:");
rep("`a` the last tick (a multiple of 4) the hearts are still more than `nearApart` mean radii\n * apart,", "`a` the last tick (a multiple of 4) the hearts are still more than `nearApart` mean radii\n * apart (the path's own mean; looked for only on the way in: the walk stops at the first tick that is not apart),");
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log('ok');
