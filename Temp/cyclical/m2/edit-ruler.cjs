// M2 THE RULER: readout.ts (where a width sits down the ruler, its ticks and bands), dive.ts ('ruler-ly' at every rung),
// CyclicalReadout.tsx (the dotted strip down the right edge with its marker), globals.css.
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..', '..', '..');
const edit = (rel, pairs) => {
  const f = path.join(root, rel);
  let s = fs.readFileSync(f, 'utf8');
  const nl = s.includes('\r\n') ? '\r\n' : '\n';
  s = s.replace(/\r\n/g, '\n');
  for (const [a, b] of pairs) {
    if (s.split(a).length !== 2) throw new Error(`anchor in ${rel}: ${a.slice(0, 70)}`);
    s = s.replace(a, b);
  }
  fs.writeFileSync(f, s.replace(/\n/g, nl));
  console.log('ok', rel);
};
edit('app/lib/backdrops/cyclical/readout.ts', [
  ['/** The line for the scale in view, or null when a reading it needs has not come. */', `/**
 * SCALE-STRETCH M2, THE RULER (§8): a dotted strip down one edge, a tick per factor of ten from 120,000 LY at the top to 300 M at
 * the bottom, the family names beside it and a marker where the view's width is ('ruler-ly', dive.ts). Above the top the marker
 * stays at the top (the cosmos is wider than any galaxy).
 */
export const LY_M = 9.4607e15;
export const RULER = { topLy: 120_000, bottomM: 300 };
const RULER_TOP = Math.log10(RULER.topLy * LY_M);
const RULER_BOTTOM = Math.log10(RULER.bottomM);
/** The families, widest first, each from its least width in metres (GROUND to the bottom). */
export const RULER_BANDS: readonly { name: string; fromM: number }[] = [
  { name: 'GALAXY', fromM: 1e19 },
  { name: 'BETWEEN SUNS', fromM: 1e15 },
  { name: 'SYSTEM', fromM: 1e10 },
  { name: 'WORLD AND MOONS', fromM: 1e8 },
  { name: 'WORLD', fromM: 1e5 },
  { name: 'GROUND', fromM: 0 },
];

/** Where a width in metres sits down the ruler: 0 at the top (120,000 LY), 1 at the bottom (300 M), held to the ruler. */
export function rulerAt(m: number): number {
  if (!(m > 0)) return 1;
  return Math.max(0, Math.min(1, (RULER_TOP - Math.log10(m)) / (RULER_TOP - RULER_BOTTOM)));
}

/** The ticks: one at each power of ten of metres on the ruler, and its two ends. */
export const RULER_TICKS: readonly number[] = (() => {
  const out = [0];
  for (let e = Math.floor(RULER_TOP); e >= Math.ceil(RULER_BOTTOM); e -= 1) out.push(rulerAt(10 ** e));
  out.push(1);
  return out;
})();

/** Where each family's name goes: the middle of its stretch of the ruler. */
export const RULER_NAMES: readonly { name: string; at: number }[] = RULER_BANDS.map((band, i) => {
  const top = i === 0 ? 0 : rulerAt(RULER_BANDS[i - 1].fromM);
  const bottom = band.fromM > 0 ? rulerAt(band.fromM) : 1;
  return { name: band.name, at: (top + bottom) / 2 };
});

/** The family a width in metres belongs to. */
export function rulerBand(m: number): string {
  return (RULER_BANDS.find((band) => m >= band.fromM) ?? RULER_BANDS[RULER_BANDS.length - 1]).name;
}

/** The marker from the readings: where it sits and in which family, or null until 'ruler-ly' comes. */
export function rulerMark(meters: readonly { id: string; value: number }[]): { at: number; band: string; m: number } | null {
  const ly = meters.find((meter) => meter.id === 'ruler-ly')?.value;
  if (ly === undefined || !Number.isFinite(ly) || !(ly > 0)) return null;
  const m = ly * LY_M;
  return { at: rulerAt(m), band: rulerBand(m), m };
}

/** The line for the scale in view, or null when a reading it needs has not come. */`],
]);
edit('app/lib/backdrops/cyclical/dive.ts', [
  ["    if (state.galaxy === null || state.rung !== 'galaxy') return [...cosmos, scaleReading(state), ...paceReadings()];", "    if (state.galaxy === null || state.rung !== 'galaxy') return [...cosmos, scaleReading(state), rulerReading(state, values), ...paceReadings()];"],
  ["    return [...(starfieldplusEngine.meters?.(state.galaxy, galaxyValues(state, values), env) ?? []), ...bars, ...galaxyReadings(state, values), ...paceReadings()];", "    return [...(starfieldplusEngine.meters?.(state.galaxy, galaxyValues(state, values), env) ?? []), ...bars, ...galaxyReadings(state, values), rulerReading(state, values), ...paceReadings()];"],
  ['/** The `scale` reading (push 3;', `/**
 * SCALE-STRETCH M2, THE RULER: how wide the view is in light-years at every rung, from THE one number (\`depthOf\`: the web's
 * zoom, 1 the whole cosmos). Inside a system it still goes by the galaxy's own units until G0's rulers (SCALE-STRETCH §17).
 */
function rulerReading(state: OmegaState, values: Values): Reading {
  return { id: 'ruler-ly', label: 'RULER', value: UNIVERSE_LY / Math.max(1e-9, depthOf(state, values)), most: UNIVERSE_LY, quiet: true };
}

/** The \`scale\` reading (push 3;`],
]);
// UNIVERSE_LY joins dive.ts's import from './sim'.
{
  const f = path.join(root, 'app/lib/backdrops/cyclical/dive.ts');
  let s = fs.readFileSync(f, 'utf8');
  const line = s.split(/\r?\n/).find((l) => l.startsWith('import {') && l.endsWith("} from './sim';"));
  if (line === undefined) throw new Error('no sim import');
  if (!/\bUNIVERSE_LY\b/.test(line)) s = s.replace(line, line.replace("} from './sim';", ", UNIVERSE_LY } from './sim';"));
  fs.writeFileSync(f, s);
  console.log('ok dive.ts import');
}
edit('app/components/backdrops/CyclicalReadout.tsx', [
  ["import { galaxyLines, readoutAt, whereLine } from '../../lib/backdrops/cyclical/readout';", "import { galaxyLines, readoutAt, RULER_NAMES, RULER_TICKS, rulerMark, whereLine } from '../../lib/backdrops/cyclical/readout';"],
  ["  const where = whereLine(meters);\n", "  const where = whereLine(meters);\n  // SCALE-STRETCH M2: the ruler down the right edge, and where the view's width is on it.\n  const mark = rulerMark(meters);\n"],
  ["      {lines.panes.slice(1).map((line, j) => (", `      {mark === null ? null : (
        <div className="cyclical-ruler z-sky-label max-sm:hidden" aria-hidden="true" data-cyclical-ruler="" data-ruler-band={mark.band}>
          {RULER_TICKS.map((at, k) => (
            <span key={k} className="cyclical-ruler-tick" style={{ '--at': at } as CSSProperties} />
          ))}
          {RULER_NAMES.map((name) => (
            <span key={name.name} className={\`cyclical-ruler-name text-label \${name.name === mark.band ? 'cyclical-ruler-here' : ''}\`} style={{ '--at': name.at } as CSSProperties}>
              {name.name}
            </span>
          ))}
          <span className="cyclical-ruler-mark" data-ruler-at={mark.at.toFixed(4)} style={{ '--at': mark.at } as CSSProperties} />
        </div>
      )}
      {lines.panes.slice(1).map((line, j) => (`],
]);
edit('app/globals.css', [
  ['.cyclical-readout-pane {\n', `/* SCALE-STRETCH M2, THE RULER: a dotted strip down the right edge, a tick per factor of ten from 120,000 LY to 300 M, the
   families named beside it, and a marker where the view's width is. Never takes a click. */
.cyclical-ruler {
  position: fixed;
  right: calc(var(--spacing) * 3);
  top: calc(var(--spacing) * 16);
  bottom: calc(var(--bottom-bar, 3.5rem) + var(--spacing) * 28);
  width: calc(var(--spacing) * 36);
  border-right: var(--border-width-line) dotted var(--color-ink-bar);
  pointer-events: none;
  user-select: none;
}

.cyclical-ruler-tick {
  position: absolute;
  right: 0;
  top: calc(var(--at) * 100%);
  width: calc(var(--spacing) * 2);
  border-top: var(--border-width-line) dotted var(--color-ink-bar);
}

.cyclical-ruler-name {
  position: absolute;
  right: calc(var(--spacing) * 4);
  top: calc(var(--at) * 100%);
  transform: translateY(-50%);
  white-space: nowrap;
  color: var(--color-ink-bar);
  opacity: 0.55;
}

.cyclical-ruler-here {
  opacity: 1;
}

.cyclical-ruler-mark {
  position: absolute;
  right: 0;
  top: calc(var(--at) * 100%);
  width: calc(var(--spacing) * 3);
  border-top: var(--border-width-thick) solid var(--color-ink-bar);
  transform: translateY(-50%);
}

.cyclical-readout-pane {
`],
]);
