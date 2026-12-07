// Push 3: SCALES and the galaxy's readout words live in readout.ts (pure, the page's); dive.ts imports them.
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.join(__dirname, '..', '..');
const edit = (rel, fn) => {
  const file = path.join(ROOT, rel);
  const raw = fs.readFileSync(file, 'utf8');
  const crlf = raw.includes('\r\n');
  const out = fn(raw.replace(/\r\n/g, '\n'));
  fs.writeFileSync(file, crlf ? out.replace(/\n/g, '\r\n') : out);
};
const once = (s, from, to) => {
  const parts = s.split(from);
  if (parts.length !== 2) throw new Error(`expected 1 of: ${from.slice(0, 80)} (found ${parts.length - 1})`);
  return parts.join(to);
};

edit('app/lib/backdrops/cyclical/dive.ts', (s) => {
  s = once(s, "/** The scales the readout names after the phase (push 3), as the `scale` reading's value. */\nexport const SCALES = ['COSMOS', 'GALAXY', 'SYSTEM', 'PLANET'] as const;\n\n", '');
  s = once(s, "import { phaseLayer } from './phase-layer';\n", "import { phaseLayer } from './phase-layer';\nimport { SCALES } from './readout';\n");
  return s;
});

edit('app/lib/backdrops/cyclical/readout.ts', (s) => {
  s = once(s, "import { CYCLE_EPOCH, CYCLE_MINUTES, STILL_FROM, cycleAt, phaseAt } from './cycle';\n", "import { CYCLE_EPOCH, CYCLE_MINUTES, STILL_FROM, cycleAt, phaseAt } from './cycle';\nimport { STAGES, wordsOf } from './fate';\n");
  return `${s.trimEnd()}

/** The scales the readout names after the phase (push 3), as OMEGA's quiet \`scale\` reading's value (dive.ts \`scaleOf\`). */
export const SCALES = ['COSMOS', 'GALAXY', 'SYSTEM', 'PLANET'] as const;

/**
 * What OMEGA's quiet readings (dive.ts, push 3) add to the readout: the scale in view, named after the phase in the title; inside
 * a galaxy that is not home, the dot's own stage in words (\`THIS GALAXY · BURNING · 2.1 BILLION YEARS IN\`: why it looks as it
 * does, which is not the shared phase); and the galaxy's time rate for the time scale's line (null: the cosmos's).
 */
export function galaxyLines(meters: readonly { id: string; value: number }[]): { scale: string | null; galaxy: string | null; rate: number | null } {
  const of = (id: string) => meters.find((meter) => meter.id === id)?.value;
  const scale = of('scale');
  const stage = of('galaxy-stage');
  const rate = of('galaxy-rate');
  const named = stage === undefined ? undefined : STAGES[stage];
  return {
    scale: scale === undefined ? null : (SCALES[scale] ?? null),
    galaxy: named === undefined ? null : \`THIS GALAXY · \${wordsOf({ stage: named, age: of('galaxy-age') ?? 0, years: of('galaxy-years') ?? 0 })}\`,
    rate: rate === undefined ? null : rate,
  };
}
`;
});

edit('app/components/backdrops/CyclicalReadout.tsx', (s) => {
  s = once(s, "import { readoutAt } from '../../lib/backdrops/cyclical/readout';", "import { galaxyLines, readoutAt } from '../../lib/backdrops/cyclical/readout';");
  s = once(
    s,
    "  const lines = readoutAt(now, minutes, meters.some((meter) => meter.id === 'entropy') ? meters : null, panes, values.spread === 'step');\n",
    "  const lines = readoutAt(now, minutes, meters.some((meter) => meter.id === 'entropy') ? meters : null, panes, values.spread === 'step');\n  // Push 3: the scale in view after the phase; inside a galaxy its own stage, and its own time rate on the scale's line.\n  const inside = galaxyLines(meters);\n",
  );
  s = once(s, '        <div>{lines.title}</div>\n', "        <div data-cyclical-title=\"\">{inside.scale === null ? lines.title : `${lines.title} · ${inside.scale}`}</div>\n");
  s = once(s, '        <div data-cyclical-clock="">{lines.status}</div>\n', '        <div data-cyclical-clock="">{lines.status}</div>\n        {inside.galaxy === null ? null : <div data-cyclical-galaxy="">{inside.galaxy}</div>}\n');
  s = once(
    s,
    '          {scaleWords(easedRate(cosmosRate(sandbox.clock, real, minutes), NO_EASE(Infinity)))}\n',
    '          {scaleWords(inside.rate ?? easedRate(cosmosRate(sandbox.clock, real, minutes), NO_EASE(Infinity)))}\n',
  );
  return s;
});
console.log('edit-3-3: ok');
