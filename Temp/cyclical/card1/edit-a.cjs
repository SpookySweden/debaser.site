const fs = require('fs');
const f = 'Temp/cyclical/card1/sandbox.ts';
let s = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
const rep = (a, b) => { if (s.split(a).length !== 2) throw new Error(a); s = s.replace(a, b); };
rep("  return { own: true, anchorReal: real, anchorSim: sim, speed: known ?? 1, paused: speed === 0, watch: null, glide: null };",
    "  return { own: true, anchorReal: real, anchorSim: sim, speed: known ?? 1, paused: speed === 0, watch: null, glide: null, pace: 0, world: 0, length: 0 };");
rep("  return { own: true, anchorReal: real, anchorSim: start, speed: length / WATCH_MS, paused: false, watch: { to: start + length * (1 + SPREAD_TO) }, glide: null };",
    "  return { own: true, anchorReal: real, anchorSim: start, speed: length / WATCH_MS, paused: false, watch: { to: start + length * (1 + SPREAD_TO) }, glide: null, pace: 0, world: 0, length };");
rep(`/** The cosmos's rate at real time \`real\`, in sim seconds a real second: the cycle's years over its real length, times the speed. */
export function cosmosRate(clock: SimClock, real: number, minutes: number): number {
  return`, `/** The cosmos's rate at real time \`real\`, in sim seconds a real second: the cycle's years over its real length, times the speed (a pace clock: its pace). */
export function cosmosRate(clock: SimClock, real: number, minutes: number): number {
  if (clock.own && clock.pace > 0) return clock.paused ? 0 : clock.pace;
  return`);
rep(`/** What a press does in SANDBOX`, `/** Card 1: world time a real second in words (\`1 HOUR/S\`, \`3.2 DAYS/S\`, \`0.4 YEAR/S\`, \`2.5 MYR/S\`). */
export function paceWords(pace: number): string {
  if (!(pace > 0)) return 'STILL';
  const units: readonly [number, string, string][] = [
    [1e6 * YEAR_S, 'MYR/S', 'MYR/S'],
    [YEAR_S, 'YEAR/S', 'YEARS/S'],
    [WEEK_S, 'WEEK/S', 'WEEKS/S'],
    [DAY_S, 'DAY/S', 'DAYS/S'],
    [HOUR_S, 'HOUR/S', 'HOURS/S'],
    [60, 'MINUTE/S', 'MINUTES/S'],
  ];
  const [size, one, many] = units.find(([each]) => pace >= each * 0.9995) ?? units[units.length - 1];
  const n = pace / size;
  const shown = n >= 100 ? Math.round(n).toLocaleString('en-US') : n >= 10 ? n.toFixed(0) : n.toFixed(1).replace(/\\.0$/, '');
  return \`\${shown} \${shown === '1' ? one : many}\`;
}

/** What a press does in SANDBOX`);
rep(`      glide: c.glide !== null && typeof c.glide === 'object' ? { fromSim: n(c.glide.fromSim, 0), startReal: n(c.glide.startReal, 0) } : null,
    };`, `      glide: c.glide !== null && typeof c.glide === 'object' ? { fromSim: n(c.glide.fromSim, 0), startReal: n(c.glide.startReal, 0) } : null,
      pace: Math.max(0, Math.min(PACES[PACES.length - 1].pace, n(c.pace, 0))),
      world: Math.max(0, n(c.world, 0)),
      length: Math.max(0, n(c.length, 0)),
    };`);
fs.writeFileSync(f, s.replace(/\n/g, '\r\n'));
console.log('ok');
