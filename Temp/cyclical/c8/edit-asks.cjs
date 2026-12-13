// STARFIELD's C8 asks (2026-12-12): an unlit galaxy keeps its own `systems` (every clump shows); a heart pulls as much as it is grown (`heart`).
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
edit('app/lib/backdrops/cyclical/phase-layer.ts', [
  ['    values[KEY_SYSTEMS] = RANGES.systems.min;\n', '    // `systems` stays the galaxy\'s own: STARFIELD\'s C8 blueprint draws a dim clump where each sun will be, so every one shows.\n'],
]);
edit('app/lib/backdrops/cyclical/hearts.ts', [
  ['export function keepHearts(galaxy: StarState): void {', '/** `heart` (0 to 1, the phase layer\'s KEY_HEART; 1 when there is none) scales the pull: none before the heart is born. */\nexport function keepHearts(galaxy: StarState, heart = 1): void {\n  const grown = Number.isFinite(heart) ? Math.min(1, Math.max(0, heart)) : 1;'],
  ['    if (was === undefined || was.x !== hole.x || was.y !== hole.y || was.z !== hole.z || was.r !== hole.r) hearts[n] = { x: hole.x, y: hole.y, z: hole.z, m: heartMass(hole.r), r: hole.r };', '    const m = heartMass(hole.r) * grown;\n    if (was === undefined || was.x !== hole.x || was.y !== hole.y || was.z !== hole.z || was.r !== hole.r || was.m !== m) hearts[n] = { x: hole.x, y: hole.y, z: hole.z, m, r: hole.r };'],
]);
edit('app/lib/backdrops/cyclical/dive.ts', [
  ['  keepHearts(stand.galaxy);\n', '  keepHearts(stand.galaxy, heartOf(standLaid));\n'],
  ['    keepHearts(galaxy);\n', '    keepHearts(galaxy, heartOf(gv));\n'],
  ['/**\n * A galaxy\'s camera set where it is drawn', '/** The phase layer\'s KEY_HEART in these values (1 when the galaxy has no phase: HOME, or neutral). */\nconst heartOf = (values: Record<string, unknown>): number => (typeof values.heart === \'number\' ? values.heart : 1);\n\n/**\n * A galaxy\'s camera set where it is drawn'],
]);
